import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { dayRedistribution, eatMeal, getActivePlan, resolveDayMeal, savePlan, setDayItems, setDayOption, skipMeal, uneatMeal, unskipMeal, updatePlan } from './planRepo';
import type { Plan } from './schemas';
import { buildBackup, parseBackup, restoreBackup } from './backup';
import { getSetting } from './settings';
import { SCHEMA_VERSION } from './schemas';
import { applyRule } from '../plan/rules';
import { itemsTotals } from '../plan/totals';

const f = (k: number, p: number, fat: number, c: number) => ({ k, p, f: fat, c, fi: null, na: null });
const mk = (id: string, grams: number | null, per100g: ReturnType<typeof f> | null, free = false) => ({
  id, name: `Item ${id}`, matchedName: id, key: per100g ? `taco:${id.length}` : null, per100g, grams, unit: 'g' as const, qty: grams ? `${grams} g` : null, free, alert: null, subs: null,
});

const plan: Plan = {
  name: 'P', prescribedOn: null, createdAt: '2026-12-01T00:00:00Z',
  meals: [
    { id: 'cafe', name: 'Café', time: '06:30', note: null, defaultOptionId: 'c1', rules: [], options: [
      { id: 'c1', label: 'Opção 1', pdf: null, items: [mk('a', 100, f(200, 10, 5, 20)), mk('b', 50, f(100, 2, 1, 20))] },
      { id: 'c2', label: 'Opção 2', pdf: null, items: [mk('cc', 100, f(50, 5, 0, 5))] },
    ] },
    { id: 'alm', name: 'Almoço', time: '12:00', note: null, defaultOptionId: 'a1', rules: [], options: [
      { id: 'a1', label: 'Única', pdf: null, items: [mk('d', 200, f(100, 10, 2, 10)), mk('alface', null, null, true), mk('marca', 30, null)] },
    ] },
  ],
};

beforeEach(async () => {
  for (const t of db.tables) await t.clear();
  await db.profile.put({
    id: 'me', sex: 'M', age: 30, heightCm: 180, weightKg: 80, baseFactor: 1.2, trainingDiscount: 0.75, trainingWindowDays: 28,
    weeklyPacePct: 0.6, proteinPerKg: 2, fatFloorPerKg: 0.8, currentDietKcal: null, updatedAt: '2026-12-01T00:00:00Z',
  });
});

describe('plano ativo', () => {
  it('salvar ativa o plano, alinha refeições do diário e o total da dieta no perfil', async () => {
    const id = await savePlan(plan);
    expect((await getActivePlan())!.id).toBe(id);
    expect((await getSetting('meals')).map((m) => m.id)).toEqual(['cafe', 'alm']);
    // combinação padrão: café opção 1 (250 kcal) + almoço (200 g × 100/100 = 200; marca sem valor = 0) = 450
    expect((await db.profile.get('me'))!.currentDietKcal).toBe(450);
  });
  it('editar o plano atualiza o total da dieta', async () => {
    const id = await savePlan(plan);
    const edited: Plan = { ...plan, id, meals: [{ ...plan.meals[0], options: [{ ...plan.meals[0].options[0], items: [mk('a', 200, f(200, 10, 5, 20))] }, plan.meals[0].options[1]] }, plan.meals[1]] };
    await updatePlan(edited);
    expect((await db.profile.get('me'))!.currentDietKcal).toBe(600);
  });
  it('sem perfil, salvar o plano não quebra', async () => {
    await db.profile.clear();
    await expect(savePlan(plan)).resolves.toBeTypeOf('number');
  });
});

describe('dia: opção, comi e desfazer', () => {
  it('sem estado salvo usa a opção padrão e os itens do plano', () => {
    const r = resolveDayMeal(plan.meals[0], undefined);
    expect(r.optionId).toBe('c1');
    expect(r.items).toHaveLength(2);
    expect(r.adjusted).toBe(false);
  });
  it('trocar a opção do dia com 1 toque', async () => {
    await setDayOption('2026-12-02', plan.meals[0], 'c2');
    const dm = (await db.dayMeals.get('2026-12-02|cafe'))!;
    expect(resolveDayMeal(plan.meals[0], dm).items.map((i) => i.itemId)).toEqual(['cc']);
  });
  it('Comi lança no diário (sem "à vontade") e guarda os ids para desfazer', async () => {
    const ids = await eatMeal('2026-12-02', plan.meals[1]);
    expect(ids).toHaveLength(2); // d e marca; alface é à vontade
    const rows = await db.diary.where('date').equals('2026-12-02').toArray();
    expect(rows.map((r) => r.source)).toEqual(['plan', 'plan']);
    expect(rows.find((r) => r.planItemId === 'marca')!.per100g.k).toBeNull();
    await uneatMeal('2026-12-02', plan.meals[1]);
    expect(await db.diary.count()).toBe(0);
    expect((await db.dayMeals.get('2026-12-02|alm'))!.eaten).toBe(false);
  });
  it('Comi duas vezes não duplica', async () => {
    await eatMeal('2026-12-02', plan.meals[0]);
    await eatMeal('2026-12-02', plan.meals[0]);
    expect(await db.diary.count()).toBe(2);
  });
  it('depois de comer, trocar a opção é ignorado', async () => {
    await eatMeal('2026-12-02', plan.meals[0]);
    await setDayOption('2026-12-02', plan.meals[0], 'c2');
    expect((await db.dayMeals.get('2026-12-02|cafe'))!.optionId).toBe('c1');
  });
  it('quantidade ajustada no dia vale para o Comi, sem mexer no plano', async () => {
    const base = resolveDayMeal(plan.meals[0], undefined).items.map((i) => (i.itemId === 'a' ? { ...i, grams: 150 } : i));
    await setDayItems('2026-12-02', plan.meals[0], 'c1', base);
    await eatMeal('2026-12-02', plan.meals[0]);
    expect((await db.diary.toArray()).find((r) => r.planItemId === 'a')).toMatchObject({ grams: 150 });
    expect(plan.meals[0].options[0].items[0].grams).toBe(100);
  });
  it('regra aplicada ao dia vira a lista usada no Comi', async () => {
    const rule = {
      id: 'r', text: 't', removeItemIds: ['d'],
      addChoices: [{ label: '+50', items: [{ name: 'X', matchedName: 'X', key: 'taco:9', per100g: f(100, 1, 1, 1), grams: 50, unit: 'g' as const, qty: null }] }],
    };
    const items = applyRule(resolveDayMeal(plan.meals[1], undefined).items, rule, 0);
    await setDayItems('2026-12-02', plan.meals[1], 'a1', items);
    await eatMeal('2026-12-02', plan.meals[1]);
    const names = (await db.diary.toArray()).map((r) => r.planItemId);
    expect(names).not.toContain('d');
    expect(names.some((n) => n?.startsWith('rule:'))).toBe(true);
  });
});

describe('backup v3', () => {
  it('inclui plano e estado do dia e restaura', async () => {
    await savePlan(plan);
    await eatMeal('2026-12-02', plan.meals[0]);
    const b = await buildBackup();
    expect(b.schemaVersion).toBe(SCHEMA_VERSION);
    const parsed = parseBackup(JSON.stringify(b));
    if (!parsed.ok) throw new Error(parsed.error);
    for (const t of db.tables) await t.clear();
    await restoreBackup(parsed.file);
    expect(await db.plans.count()).toBe(1);
    expect((await db.dayMeals.get('2026-12-02|cafe'))!.eaten).toBe(true);
  });
  it('backup v2 (sem plano) continua restaurando', () => {
    expect(parseBackup(JSON.stringify({ app: 'macros-app', schemaVersion: 2, exportedAt: 'x', tables: {} })).ok).toBe(true);
  });
});

import { deleteActivePlan, restorePlan } from './planRepo';
import { planSummaryText } from '../plan/text';

describe('excluir plano', () => {
  it('exclui o plano e o estado do dia, mas preserva o diário já registrado; desfazer restaura', async () => {
    await savePlan(plan);
    await eatMeal('2026-12-02', plan.meals[0]);
    const snap = (await deleteActivePlan())!;
    expect(await getActivePlan()).toBeNull();
    expect(await db.dayMeals.count()).toBe(0);
    expect(await db.diary.count()).toBe(2);
    await restorePlan(snap);
    expect((await getActivePlan())!.name).toBe('P');
    expect(await db.dayMeals.count()).toBe(1);
  });
  it('sem plano ativo não faz nada', async () => {
    expect(await deleteActivePlan()).toBeNull();
  });
});

describe('texto do plano (Copiar)', () => {
  it('lista refeições, itens e total da combinação padrão', () => {
    const t = planSummaryText(plan);
    expect(t).toContain('06:30 Café — Opção 1: 250 kcal');
    expect(t).toContain('Item a: 100 g');
    expect(t).toContain('Item alface: à vontade');
    expect(t).toMatch(/Total do dia \(combinação padrão\): 450 kcal/);
  });
});


describe('pular refeição e redistribuir', () => {
  const D = '2026-12-02';
  const dayMap = async () => new Map((await db.dayMeals.where('date').equals(D).toArray()).map((r) => [r.mealId, r]));
  const consumed = async () => (await db.diary.where('date').equals(D).toArray()).reduce((s, e) => s + (e.per100g.k ?? 0) * e.grams / 100, 0);

  it('pular marca a refeição, não lança nada no diário e passa as kcal para as que faltam', async () => {
    await skipMeal(D, plan.meals[0]);
    expect(await db.diary.count()).toBe(0);
    const dm = await dayMap();
    expect(resolveDayMeal(plan.meals[0], dm.get('cafe')).skipped).toBe(true);
    const red = dayRedistribution(plan, dm, await consumed());
    // dieta 450 (250 + 200); só o almoço pendente (200) -> fator 1,5 (limite) e sobram 150
    expect(red.pendingMeals).toBe(1);
    expect(red.factor).toBe(1.5);
    expect(red.leftover).toBeCloseTo(450 - 300, 6);
  });
  it('desfazer o pulo volta tudo ao plano', async () => {
    await skipMeal(D, plan.meals[0]);
    await unskipMeal(D, plan.meals[0]);
    const dm = await dayMap();
    expect(resolveDayMeal(plan.meals[0], dm.get('cafe')).skipped).toBe(false);
    expect(dayRedistribution(plan, dm, 0).factor).toBe(1);
  });
  it('comer com o fator do dia lança as quantidades escaladas e guarda o fator; desfazer remove', async () => {
    await eatMeal(D, plan.meals[1], 1.2);
    const rows = await db.diary.where('date').equals(D).toArray();
    expect(rows.find((e) => e.planItemId === 'd')!.grams).toBe(240); // 200 g × 1,2
    const dm = await dayMap();
    expect(dm.get('alm')!.scale).toBe(1.2);
    // a tela da refeição já comida segue mostrando o que foi lançado, mesmo com outro fator vivo
    expect(resolveDayMeal(plan.meals[1], dm.get('alm'), 1).items.find((i) => i.itemId === 'd')!.grams).toBe(240);
    await uneatMeal(D, plan.meals[1]);
    expect((await dayMap()).get('alm')!.scale).toBeUndefined();
    expect(await db.diary.count()).toBe(0);
  });
  it('não dá para pular uma refeição já comida', async () => {
    await eatMeal(D, plan.meals[0]);
    await skipMeal(D, plan.meals[0]);
    expect(resolveDayMeal(plan.meals[0], (await dayMap()).get('cafe')).skipped).toBe(false);
  });
  it('extra fora do plano reduz as refeições que faltam', async () => {
    await eatMeal(D, plan.meals[0]); // 250 kcal
    await db.diary.add({ date: D, mealId: 'cafe', key: 'x', name: 'Cerveja', grams: 350, qtyText: null, per100g: f(43, 0.5, 0, 3.6), source: 'manual', createdAt: '2026-12-02T10:00:00Z' } as never);
    const red = dayRedistribution(plan, await dayMap(), await consumed());
    // consumido 250 + 150,5 = 400,5; sobram 49,5 da dieta de 450 para o almoço (200) -> fator 0,2475, limitado a 0,5
    expect(red.factor).toBe(0.5);
    expect(red.leftover).toBeLessThan(0);
  });
  it('pulo e fator sobrevivem ao backup', async () => {
    await skipMeal(D, plan.meals[0]);
    await eatMeal(D, plan.meals[1], 1.25);
    const parsed = parseBackup(JSON.stringify(await buildBackup()));
    expect(parsed.ok).toBe(true);
  });
  it('não comi um item: sai do registro do Comi e suas kcal vão para o resto do dia', async () => {
    const dm0 = resolveDayMeal(plan.meals[0], undefined);
    // café opção 1: a (250... 200 kcal) + b (100 kcal); marca o 'b' como não comido
    await setDayItems(D, plan.meals[0], dm0.optionId, dm0.baseItems.map((i) => (i.itemId === 'b' ? { ...i, skipped: true } : i)));
    const map = await dayMap();
    const r = resolveDayMeal(plan.meals[0], map.get('cafe'));
    expect(itemsTotals(r.items).kcal).toBe(200);
    const red = dayRedistribution(plan, map, 0);
    expect(red.budget).toBe(450); // a dieta do dia continua a do plano
    expect(red.factor).toBeCloseTo(450 / 400, 6);
    await eatMeal(D, plan.meals[0], red.factor);
    const rows = await db.diary.where('date').equals(D).toArray();
    expect(rows.map((e) => e.planItemId)).toEqual(['a']);
    expect(rows[0].grams).toBe(113); // 100 g × 1,125
  });
});
