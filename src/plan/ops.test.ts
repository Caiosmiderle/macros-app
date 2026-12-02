import { describe, expect, it } from 'vitest';
import type { PlanItem } from '../db/schemas';
import { addItem, addMeal, addOption, createEmptyPlan, fitToKcal, removeMeal, removeOption, renameOption, updateMeal } from './ops';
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
