import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { addEntry, addWater, lastPortion, recentFoods, removeEntry, restoreEntry, toggleFavorite, updateEntry } from './diaryRepo';
import { buildBackup, parseBackup, restoreBackup } from './backup';
import { SCHEMA_VERSION } from './schemas';
import { DEFAULT_MEALS, getSetting, setSetting, sortMeals } from './settings';
import { getFood, searchAllFoods } from '../data/foods';

const food = (key: string, name: string) => ({
  key, name, per100g: { k: 100, p: 10, f: 2, c: 12, fi: 1, na: 5 }, group: 'g', brand: null, measures: [], source: 'taco' as const,
});

beforeEach(async () => {
  for (const t of db.tables) await t.clear();
});

describe('diário', () => {
  it('adiciona com snapshot por 100 g e texto da medida', async () => {
    const id = await addEntry({ food: food('taco:3', 'Arroz'), date: '2026-12-02', mealId: 'almoco', grams: 175, measure: { m: { name: 'colher de sopa', grams: 25 }, qty: 7 } });
    const e = (await db.diary.get(id))!;
    expect(e.grams).toBe(175);
    expect(e.qtyText).toBe('7 × colher de sopa');
    expect(e.per100g.k).toBe(100);
    expect(e.source).toBe('manual');
  });

  it('edita a quantidade e remove com desfazer', async () => {
    const id = await addEntry({ food: food('taco:3', 'Arroz'), date: '2026-12-02', mealId: 'a', grams: 100 });
    await updateEntry(id, { grams: 150 });
    expect((await db.diary.get(id))!.grams).toBe(150);
    const removed = (await removeEntry(id))!;
    expect(await db.diary.count()).toBe(0);
    await restoreEntry(removed);
    expect((await db.diary.get(id))!.grams).toBe(150);
  });

  it('recentes: únicos, mais novo primeiro, com a última porção', async () => {
    await addEntry({ food: food('taco:1', 'A'), date: '2026-12-01', mealId: 'a', grams: 50 });
    await addEntry({ food: food('taco:2', 'B'), date: '2026-12-01', mealId: 'a', grams: 60 });
    await addEntry({ food: food('taco:1', 'A'), date: '2026-12-02', mealId: 'a', grams: 80 });
    const r = await recentFoods();
    expect(r.map((x) => x.key)).toEqual(['taco:1', 'taco:2']);
    expect(r[0].lastGrams).toBe(80);
    expect((await lastPortion('taco:2'))!.grams).toBe(60);
    expect(await lastPortion('taco:99')).toBeNull();
  });

  it('favoritos alternam; água soma e nunca fica negativa', async () => {
    expect(await toggleFavorite('taco:1', 'A')).toBe(true);
    expect(await toggleFavorite('taco:1', 'A')).toBe(false);
    expect(await addWater('2026-12-02', 300)).toBe(300);
    expect(await addWater('2026-12-02', 500)).toBe(800);
    expect(await addWater('2026-12-02', -2000)).toBe(0);
  });
});

describe('busca unificada e resolução', () => {
  it('encontra TACO com medidas caseiras', async () => {
    const r = await searchAllFoods('arroz tipo 1 cozido');
    expect(r[0].name).toBe('Arroz, tipo 1, cozido');
    expect(r[0].measures.find((m) => m.name === 'colher de sopa')?.grams).toBe(25);
  });
  it('cadastrados aparecem antes da TACO', async () => {
    const id = (await db.customFoods.add({ name: 'Arroz da casa', k: 120, p: 2, f: 1, c: 25, source: 'label', createdAt: '2026-12-01T00:00:00Z' })) as number;
    const r = await searchAllFoods('arroz');
    expect(r[0].key).toBe(`custom:${id}`);
    expect((await getFood(`custom:${id}`))!.per100g.k).toBe(120);
  });
  it('receita vira alimento com porção e receita inteira', async () => {
    const id = (await db.recipes.add({ name: 'Mix', servings: 2, items: [{ key: 'taco:1', name: 'A', grams: 100, per100g: { k: 100, p: 10, f: 1, c: 10, fi: 1, na: 1 } }, { key: 'taco:2', name: 'B', grams: 100, per100g: { k: 200, p: 20, f: 3, c: 20, fi: 1, na: 1 } }], createdAt: '2026-12-01T00:00:00Z' })) as number;
    const f = (await getFood(`recipe:${id}`))!;
    expect(f.per100g.k).toBe(150);
    expect(f.measures.map((m) => m.name)).toEqual(['porção', 'receita inteira']);
    expect(f.measures[0].grams).toBe(100);
  });
  it('chave inválida ou inexistente → null', async () => {
    expect(await getFood('xx')).toBeNull();
    expect(await getFood('custom:999')).toBeNull();
    expect(await getFood('taco:99999')).toBeNull();
  });
});

describe('refeições configuráveis', () => {
  it('padrão genérico, ordenado por horário, e valor corrompido volta ao padrão', async () => {
    expect(await getSetting('meals')).toEqual(sortMeals(DEFAULT_MEALS));
    await setSetting('meals', [{ id: 'b', name: 'B', time: '20:00' }, { id: 'a', name: 'A', time: '06:30' }]);
    expect((await getSetting('meals')).map((m) => m.id)).toEqual(['a', 'b']);
    await db.settings.put({ key: 'meals', value: [{ id: 'x', name: '', time: '99:99' }] });
    expect(await getSetting('meals')).toEqual(sortMeals(DEFAULT_MEALS));
  });
});

describe('backup v2', () => {
  it('inclui diário, água, favoritos e receitas e restaura', async () => {
    await addEntry({ food: food('taco:1', 'A'), date: '2026-12-02', mealId: 'a', grams: 50 });
    await addWater('2026-12-02', 500);
    await toggleFavorite('taco:1', 'A');
    const b = await buildBackup();
    expect(b.schemaVersion).toBe(SCHEMA_VERSION);
    const parsed = parseBackup(JSON.stringify(b));
    if (!parsed.ok) throw new Error(parsed.error);
    for (const t of db.tables) await t.clear();
    await restoreBackup(parsed.file);
    expect(await db.diary.count()).toBe(1);
    expect((await db.water.get('2026-12-02'))!.ml).toBe(500);
    expect(await db.favorites.count()).toBe(1);
  });
  it('backup antigo (v1, sem as tabelas novas) ainda restaura', () => {
    const v1 = { app: 'macros-app', schemaVersion: 1, exportedAt: 'x', tables: { weights: [{ date: '2026-12-01', weightKg: 80 }] } };
    expect(parseBackup(JSON.stringify(v1)).ok).toBe(true);
  });
});
