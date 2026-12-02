import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildBackup, parseBackup, restoreBackup } from '../db/backup';
import { db } from '../db/db';
import { cookBatch, setMarmitaStatus, setSlotSource } from '../db/prepRepo';
import { eatMeal, uneatMeal } from '../db/planRepo';
import { SCHEMA_VERSION, type Plan } from '../db/schemas';
import { setSetting } from '../db/settings';
import { datesFrom, shoppingDemand, slotKey, slotSource, splitSlots, uncoveredSlots, type ItemResolver } from './plan';
import { resolveYield } from './yields';

const f = (k: number, p: number, fat: number, c: number) => ({ k, p, f: fat, c, fi: null, na: null });
const mk = (id: string, name: string, grams: number | null, free = false) => ({
  id, name, matchedName: name, key: free ? null : `taco:${id}`, per100g: free ? null : f(100, 5, 1, 20), grams, unit: 'g' as const, qty: null, free, alert: null, subs: null,
});
const plan: Plan = {
  name: 'P', prescribedOn: null, createdAt: '2026-12-01T00:00:00Z',
  meals: [
    { id: 'cafe', name: 'Café', time: '07:00', note: null, defaultOptionId: 'c1', rules: [], options: [{ id: 'c1', label: 'Op 1', pdf: null, items: [mk('pao', 'Pão francês', 50)] }] },
    { id: 'almoco', name: 'Almoço', time: '12:00', note: null, defaultOptionId: 'a1', rules: [], options: [{ id: 'a1', label: 'Única', pdf: null, items: [mk('arroz', 'Arroz, tipo 1, cozido', 175), mk('frango', 'Frango, peito, cozido', 150), mk('alface', 'Alface', null, true)] }] },
    { id: 'jantar', name: 'Jantar', time: '17:00', note: null, defaultOptionId: 'j1', rules: [], options: [{ id: 'j1', label: 'Op 1', pdf: null, items: [mk('arroz', 'Arroz, tipo 1, cozido', 200), mk('frango', 'Frango, peito, cozido', 170)] }, { id: 'j2', label: 'Op 2', pdf: null, items: [mk('x', 'Outro', 100)] }] },
  ],
};
const eligible = [{ mealId: 'almoco', optionId: 'a1' }, { mealId: 'jantar', optionId: 'j1' }];
const resolve: ItemResolver = (i) => ({ yield: resolveYield(i.matchedName ?? i.name), aisle: 'Mercearia' });

describe('semana e demanda', () => {
  it('sem escolha salva, refeição elegível é marmita; escolha do usuário vence', () => {
    expect(slotSource({}, '2026-12-03', 'almoco')).toBe('marmita');
    expect(slotSource({ [slotKey('2026-12-03', 'almoco')]: 'fora' }, '2026-12-03', 'almoco')).toBe('fora');
  });
  it('separa marmita, fresco e fora por dia', () => {
    const dates = datesFrom('2026-12-02', 3);
    const s = splitSlots(dates, eligible, { [slotKey('2026-12-03', 'almoco')]: 'fora', [slotKey('2026-12-04', 'jantar')]: 'fresco' });
    expect(s.marmita).toHaveLength(4);
    expect(s.fora).toHaveLength(1);
    expect(s.fresco).toEqual([{ date: '2026-12-04', mealId: 'jantar', optionId: 'j1' }]);
  });
  it('marmita já pronta no estoque não entra de novo no que falta cozinhar', () => {
    const slots = splitSlots(datesFrom('2026-12-02', 2), eligible, {}).marmita;
    const left = uncoveredSlots(slots, [{ mealId: 'almoco', forDate: '2026-12-02', status: 'pronta' }, { mealId: 'jantar', forDate: '2026-12-02', status: 'consumida' }]);
    expect(left).toHaveLength(3);
  });
  it('compras: arroz do almoço e do jantar somam; cru = cozido ÷ rendimento; fresco entra todos os dias', () => {
    const r = shoppingDemand({ plan, start: '2026-12-02', days: 2, eligible, sources: {}, stock: [], resolve, wastePct: 0 });
    const arroz = r.demand.find((d) => d.key === 'taco:arroz')!;
    expect(arroz.servedG).toBe((175 + 200) * 2);
    expect(arroz.rawG).toBe(300); // 750 g cozidos ÷ 2,5
    expect(r.demand.find((d) => d.key === 'taco:pao')!.servedG).toBe(100); // café fresco: 50 g × 2 dias
    expect(r.demand.find((d) => d.name === 'Outro')).toBeUndefined(); // opção 2 do jantar não é a padrão
    expect(r.marmitaSlots).toHaveLength(4);
  });
  it('estoque cobre parte do período: compra só o que falta', () => {
    const full = shoppingDemand({ plan, start: '2026-12-02', days: 2, eligible, sources: {}, stock: [], resolve, wastePct: 0 });
    const part = shoppingDemand({ plan, start: '2026-12-02', days: 2, eligible, sources: {}, stock: [{ mealId: 'almoco', forDate: '2026-12-02', status: 'pronta' }], resolve, wastePct: 0 });
    expect(part.demand.find((d) => d.key === 'taco:arroz')!.servedG).toBe(full.demand.find((d) => d.key === 'taco:arroz')!.servedG - 175);
  });
  it('"fora" não entra nas compras; "à vontade" nunca entra', () => {
    const all = Object.fromEntries(datesFrom('2026-12-02', 2).flatMap((d) => eligible.map((e) => [slotKey(d, e.mealId), 'fora' as const])));
    const r = shoppingDemand({ plan, start: '2026-12-02', days: 2, eligible, sources: all, stock: [], resolve, wastePct: 0 });
    expect(r.demand.find((d) => d.key === 'taco:arroz')).toBeUndefined();
    expect(r.demand.find((d) => d.name === 'Alface')).toBeUndefined();
  });
  it('0 dias → demanda vazia', () => {
    expect(shoppingDemand({ plan, start: '2026-12-02', days: 0, eligible, sources: {}, stock: [], resolve, wastePct: 0 }).demand).toEqual([]);
  });
});

beforeEach(async () => {
  for (const t of db.tables) await t.clear();
});

describe('cozinhar e estoque', () => {
  const slots = [{ date: '2026-12-03', mealId: 'almoco', optionId: 'a1' }, { date: '2026-12-08', mealId: 'almoco', optionId: 'a1' }];
  it('"Cozinhei" cria marmitas com validade e congela os itens; passa de 4 dias vai ao freezer', async () => {
    const r = await cookBatch(plan, '2026-12-02', slots);
    expect(r.created).toHaveLength(2);
    const [a, b] = await db.marmitas.toArray();
    expect([a.storage, b.storage]).toEqual(['geladeira', 'freezer']);
    expect(a.expiresAt).toBe('2026-12-06');
    expect(b.expiresAt).toBe('2027-03-02');
    expect(a.items.map((i) => i.itemId)).toEqual(['arroz', 'frango']); // sem "à vontade"
    expect(a.items[0].grams).toBe(175);
  });
  it('sem freezer, a que passa do limite é pulada com aviso', async () => {
    const r = await cookBatch(plan, '2026-12-02', slots, { fridgeDays: 4, freezerDays: 90, hasFreezer: false });
    expect(r.created).toHaveLength(1);
    expect(r.skipped[0].reason).toMatch(/freezer/);
  });
  it('mudar a fonte do slot persiste', async () => {
    await setSlotSource('2026-12-03', 'almoco', 'fora');
    expect((await db.weekSlots.get('2026-12-03|almoco'))!.source).toBe('fora');
  });
  it('status: consumir e devolver', async () => {
    const r = await cookBatch(plan, '2026-12-02', [slots[0]]);
    await setMarmitaStatus(r.created[0], 'consumida');
    expect((await db.marmitas.get(r.created[0]))!.status).toBe('consumida');
  });
});

describe('"Comi" consome a marmita (FIFO) e desfazer devolve', () => {
  it('consome a que vence primeiro e devolve ao desfazer', async () => {
    await setSetting('marmitaSlots', eligible);
    const a = (await cookBatch(plan, '2026-12-02', [{ date: '2026-12-05', mealId: 'almoco', optionId: 'a1' }])).created[0];
    const b = (await cookBatch(plan, '2026-12-01', [{ date: '2026-12-02', mealId: 'almoco', optionId: 'a1' }])).created[0]; // vence antes (cozida antes)
    await eatMeal('2026-12-02', plan.meals[1]);
    expect((await db.marmitas.get(b))!.status).toBe('consumida');
    expect((await db.marmitas.get(a))!.status).toBe('pronta');
    expect((await db.dayMeals.get('2026-12-02|almoco'))!.marmitaId).toBe(b);
    await uneatMeal('2026-12-02', plan.meals[1]);
    expect((await db.marmitas.get(b))!.status).toBe('pronta');
  });
  it('refeição que não é marmita não mexe no estoque; sem estoque o Comi funciona igual', async () => {
    await setSetting('marmitaSlots', eligible);
    await eatMeal('2026-12-02', plan.meals[0]); // café, não elegível
    await eatMeal('2026-12-02', plan.meals[1]); // elegível, estoque vazio
    expect(await db.diary.count()).toBeGreaterThan(0);
    expect((await db.dayMeals.get('2026-12-02|almoco'))!.marmitaId).toBeNull();
  });
});

describe('backup v4', () => {
  it('guarda semana, estoque, preços e rendimentos; v3 antigo continua restaurando', async () => {
    await setSlotSource('2026-12-03', 'almoco', 'fresco');
    await cookBatch(plan, '2026-12-02', [{ date: '2026-12-03', mealId: 'almoco', optionId: 'a1' }]);
    await db.yieldFactors.put({ key: 'taco:arroz', factor: 2.48, origin: 'calibrated' });
    await db.priceBook.put({ key: 'taco:arroz', name: 'Arroz', pricePerKg: 6, packG: 5000 });
    const b = await buildBackup();
    expect(b.schemaVersion).toBe(SCHEMA_VERSION);
    const parsed = parseBackup(JSON.stringify(b));
    if (!parsed.ok) throw new Error(parsed.error);
    for (const t of db.tables) await t.clear();
    await restoreBackup(parsed.file);
    expect(await db.marmitas.count()).toBe(1);
    expect((await db.yieldFactors.get('taco:arroz'))!.factor).toBe(2.48);
    expect((await db.priceBook.get('taco:arroz'))!.packG).toBe(5000);
    expect(parseBackup(JSON.stringify({ app: 'macros-app', schemaVersion: 3, exportedAt: 'x', tables: {} })).ok).toBe(true);
  });
});
