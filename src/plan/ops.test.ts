import { describe, expect, it } from 'vitest';
import type { PlanItem } from '../db/schemas';
import { addItem, addMeal, addOption, balanceOptions, createEmptyPlan, planFromDraft, fitToKcal, moveInList, moveItem, moveOption, removeMeal, removeOption, renameOption, updateMeal } from './ops';
import { dayTotalFor } from './totals';

const meals = [
  { id: 'cafe', name: 'Café', time: '07:00' },
  { id: 'almoco', name: 'Almoço', time: '12:00' },
];
const item = (id: string, grams: number | null, k: number, free = false): PlanItem => ({
  id, name: id, matchedName: id, key: `taco:${id.length}`, per100g: { k, p: 10, f: 2, c: 20, fi: null, na: null }, grams, unit: 'g', qty: '1 un', free, alert: null, subs: null,
});

describe('construtor de plano', () => {
  it('cria plano em branco: uma opção vazia por refeição, total zero', () => {
    const p = createEmptyPlan('  ', meals);
    expect(p.name).toBe('Meu plano');
    expect(p.meals).toHaveLength(2);
    expect(p.meals.every((m) => m.options.length === 1 && m.options[0].items.length === 0)).toBe(true);
    expect(dayTotalFor(p).kcal).toBe(0);
  });
  it('adiciona refeição mantendo a ordem por horário; renomear/mudar horário reordena', () => {
    let p = createEmptyPlan('P', meals);
    p = addMeal(p, 'Lanche', '10:00');
    expect(p.meals.map((m) => m.name)).toEqual(['Café', 'Lanche', 'Almoço']);
    p = updateMeal(p, p.meals[1].id, { time: '23:00', name: 'Ceia' });
    expect(p.meals.map((m) => m.name)).toEqual(['Café', 'Almoço', 'Ceia']);
  });
  it('nunca remove a última refeição nem a última opção', () => {
    let p = createEmptyPlan('P', [meals[0]]);
    expect(removeMeal(p, 'cafe').meals).toHaveLength(1);
    const only = p.meals[0].options[0].id;
    expect(removeOption(p, 'cafe', only).meals[0].options).toHaveLength(1);
    p = addMeal(p, 'X', '09:00');
    expect(removeMeal(p, 'cafe').meals).toHaveLength(1);
  });
  it('duplicar opção copia os itens com ids novos e deixa o original intacto', () => {
    let p = createEmptyPlan('P', meals);
    const o1 = p.meals[0].options[0].id;
    p = addItem(p, 'cafe', o1, item('a', 100, 100));
    const r = addOption(p, 'cafe', o1);
    const m = r.plan.meals[0];
    expect(m.options).toHaveLength(2);
    expect(m.options[1].label).toBe('Opção 2');
    expect(m.options[1].items[0].id).not.toBe(m.options[0].items[0].id);
    expect(m.options[1].items[0].grams).toBe(100);
    expect(r.optionId).toBe(m.options[1].id);
  });
  it('remover a opção padrão passa o padrão para a primeira restante', () => {
    let p = createEmptyPlan('P', meals);
    const r = addOption(p, 'cafe');
    p = r.plan;
    p = { ...p, meals: p.meals.map((m) => (m.id === 'cafe' ? { ...m, defaultOptionId: r.optionId } : m)) };
    p = removeOption(p, 'cafe', r.optionId);
    expect(p.meals[0].defaultOptionId).toBe(p.meals[0].options[0].id);
  });
  it('renomear opção ignora nome vazio', () => {
    const p = createEmptyPlan('P', meals);
    const id = p.meals[0].options[0].id;
    expect(renameOption(p, 'cafe', id, '  ').meals[0].options[0].label).toBe('Opção 1');
    expect(renameOption(p, 'cafe', id, 'Pão e ovo').meals[0].options[0].label).toBe('Pão e ovo');
  });
});

describe('ajustar quantidades à meta', () => {
  function planWith(a: number, b: number): ReturnType<typeof createEmptyPlan> {
    let p = createEmptyPlan('P', meals);
    p = addItem(p, 'cafe', p.meals[0].options[0].id, item('a', a, 100));
    p = addItem(p, 'almoco', p.meals[1].options[0].id, item('b', b, 200));
    p = addItem(p, 'almoco', p.meals[1].options[0].id, item('livre', null, 0, true));
    return p;
  }
  it('escala para a meta com arredondamento de 5 g', () => {
    const p = planWith(100, 150); // 100 + 300 = 400 kcal
    const r = fitToKcal(p, 500);
    expect(r.factor).toBeCloseTo(1.25, 5);
    expect(r.after).toBeGreaterThan(480);
    expect(r.after).toBeLessThan(520);
    expect(r.plan.meals[0].options[0].items[0].grams! % 5).toBe(0);
    expect(r.plan.meals[1].options[0].items[1].grams).toBeNull(); // "à vontade" não muda
  });
  it('não altera o plano original', () => {
    const p = planWith(100, 150);
    fitToKcal(p, 800);
    expect(p.meals[0].options[0].items[0].grams).toBe(100);
  });
  it('plano vazio ou meta inválida → sem mudança, sem divisão por zero', () => {
    const empty = createEmptyPlan('P', meals);
    expect(fitToKcal(empty, 2000).factor).toBe(1);
    expect(fitToKcal(planWith(100, 150), 0).factor).toBe(1);
  });
  it('só escala a opção padrão de cada refeição', () => {
    let p = planWith(100, 150);
    const r = addOption(p, 'cafe', p.meals[0].options[0].id);
    p = r.plan; // opção 2 (não padrão) = cópia de 100 g
    const fit = fitToKcal(p, 800);
    expect(fit.plan.meals[0].options[1].items[0].grams).toBe(100);
    expect(fit.plan.meals[0].options[0].items[0].grams).not.toBe(100);
  });
});

describe('reordenar', () => {
  it('moveInList respeita as pontas e não muta', () => {
    const a = [1, 2, 3];
    expect(moveInList(a, 0, 1)).toEqual([2, 1, 3]);
    expect(moveInList(a, 2, -1)).toEqual([1, 3, 2]);
    expect(moveInList(a, 0, -1)).toBe(a);
    expect(moveInList(a, 2, 1)).toBe(a);
    expect(moveInList(a, 5, 1)).toBe(a);
    expect(moveInList(a, 0, 9)).toEqual([2, 3, 1]);
    expect(a).toEqual([1, 2, 3]);
  });
  it('moveItem troca a ordem sem mexer nos totais', () => {
    let p = createEmptyPlan('x', [{ id: 'm1', name: 'Almoço', time: '12:00' }]);
    const mealId = p.meals[0].id;
    const optId = p.meals[0].options[0].id;
    for (const id of ['a', 'b', 'c']) {
      p = addItem(p, mealId, optId, { id, name: id, grams: 100, unit: 'g', qty: null, free: false, alert: null, per100g: { k: 100, p: 5, f: 1, c: 10, fi: 0, na: 0 } } as unknown as PlanItem);
    }
    const before = dayTotalFor(p).kcal;
    const q = moveItem(p, mealId, optId, 'c', -2);
    expect(q.meals[0].options[0].items.map((i) => i.id)).toEqual(['c', 'a', 'b']);
    expect(dayTotalFor(q).kcal).toBe(before);
    expect(moveItem(p, mealId, optId, 'zzz', 1).meals[0].options[0].items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });
  it('moveOption mantém a opção padrão por id', () => {
    let p = createEmptyPlan('x', [{ id: 'm1', name: 'Almoço', time: '12:00' }]);
    const mealId = p.meals[0].id;
    const first = p.meals[0].options[0].id;
    const r = addOption(p, mealId);
    p = r.plan;
    const q = moveOption(p, mealId, r.optionId, -1);
    expect(q.meals[0].options[0].id).toBe(r.optionId);
    expect(q.meals[0].defaultOptionId).toBe(first);
  });
});

describe('plano montado do rascunho', () => {
  const it1 = (grams: number, k = 100): PlanItem => ({ id: 'x', name: 'Alimento', matchedName: null, key: 'taco:1', per100g: { k, p: 10, f: 2, c: 10, fi: null, na: null }, grams, unit: 'g', qty: null, free: false, alert: null, subs: null });
  it('ordena por horário, a primeira opção é a padrão e todos os ids são novos', () => {
    const p = planFromDraft(' Dieta ', [
      { name: 'Jantar', time: '20:00', options: [{ label: 'A', items: [it1(100)] }] },
      { name: 'Café', time: '07:00', options: [{ label: 'A', items: [it1(100)] }, { label: '', items: [it1(50)] }] },
    ]);
    expect(p.name).toBe('Dieta');
    expect(p.meals.map((m) => m.name)).toEqual(['Café', 'Jantar']);
    expect(p.meals[0].defaultOptionId).toBe(p.meals[0].options[0].id);
    expect(p.meals[0].options[1].label).toBe('Opção 2');
    expect(p.meals[0].options[0].items[0].id).not.toBe('x');
    expect(new Set(p.meals.flatMap((m) => m.options.map((o) => o.id))).size).toBe(3);
  });
  it('balanceOptions iguala as kcal das alternativas à opção padrão', () => {
    const p = planFromDraft('d', [{ name: 'Café', time: '07:00', options: [{ label: 'A', items: [it1(200)] }, { label: 'B', items: [it1(100)] }] }]);
    const r = balanceOptions(p);
    const [a, b] = r.plan.meals[0].options;
    expect(a.items[0].grams).toBe(200);
    expect(b.items[0].grams).toBe(200);
    expect(r.factors).toHaveLength(1);
    expect(r.factors[0].factor).toBeCloseTo(2);
  });
});
