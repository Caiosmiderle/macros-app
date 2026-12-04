import { describe, expect, it } from 'vitest';
import type { DayItem } from '../db/schemas';
import { redistribute, scaleDayItems, unscaleDayItems } from './redistribute';

const item = (id: string, grams: number | null, free = false): DayItem => ({
  itemId: id, name: `Item ${id}`, key: `k:${id}`, per100g: { k: 100, p: 10, f: 2, c: 10, fi: null, na: null }, grams, unit: 'g', qty: grams ? `${grams} g` : null, free,
});

describe('redistribute', () => {
  const meals = (s: ('eaten' | 'skipped' | 'pending')[]) => s.map((status, i) => ({ baseKcal: [500, 700, 300, 500][i], status }));

  it('sem nada feito o fator é 1', () => {
    const r = redistribute(meals(['pending', 'pending', 'pending', 'pending']), 0);
    expect(r.factor).toBe(1);
    expect(r.budget).toBe(2000);
    expect(r.leftover).toBe(0);
  });
  it('comeu como o plano: fator continua 1', () => {
    expect(redistribute(meals(['eaten', 'pending', 'pending', 'pending']), 500).factor).toBe(1);
  });
  it('pulou o café: as kcal vão para as outras, proporcionalmente', () => {
    const r = redistribute(meals(['skipped', 'pending', 'pending', 'pending']), 0);
    expect(r.factor).toBeCloseTo(2000 / 1500, 6);
    expect(r.pendingMeals).toBe(3);
    expect(r.skippedMeals).toBe(1);
    expect(r.leftover).toBeCloseTo(0, 6);
    // o total do dia (comido + pendentes escaladas) continua na dieta
    expect(r.factor * r.pendingKcal + r.consumed).toBeCloseTo(r.budget, 6);
  });
  it('extra comido (ex.: cerveja) reduz as refeições que faltam', () => {
    const r = redistribute(meals(['eaten', 'pending', 'pending', 'pending']), 500 + 200);
    expect(r.factor).toBeCloseTo(1300 / 1500, 6);
    expect(r.leftover).toBeCloseTo(0, 6);
  });
  it('fator estável ao comer a refeição já redistribuída', () => {
    const before = redistribute(meals(['skipped', 'pending', 'pending', 'pending']), 0);
    const after = redistribute(meals(['skipped', 'eaten', 'pending', 'pending']), before.factor * 700);
    expect(after.factor).toBeCloseTo(before.factor, 6);
  });
  it('limita em 1,5 e informa o que sobrou', () => {
    const r = redistribute([{ baseKcal: 1500, status: 'skipped' }, { baseKcal: 500, status: 'pending' }], 0);
    expect(r.factor).toBe(1.5);
    expect(r.leftover).toBeCloseTo(2000 - 750, 6);
  });
  it('limita em 0,5 quando já passou muito da dieta', () => {
    const r = redistribute([{ baseKcal: 500, status: 'eaten' }, { baseKcal: 500, status: 'pending' }], 1800);
    expect(r.factor).toBe(0.5);
    expect(r.leftover).toBeLessThan(0);
  });
  it('sem refeições pendentes não há o que redistribuir', () => {
    const r = redistribute(meals(['skipped', 'eaten', 'eaten', 'eaten']), 1500);
    expect(r.factor).toBe(1);
    expect(r.pendingMeals).toBe(0);
  });
});

describe('scaleDayItems / unscaleDayItems', () => {
  const base = [item('a', 100), item('b', 33), item('free', null, true)];
  it('fator 1 devolve os mesmos itens', () => {
    expect(scaleDayItems(base, 1)).toBe(base);
  });
  it('escala em gramas inteiras, zera o texto de medida e não mexe no "à vontade"', () => {
    const s = scaleDayItems(base, 1.333);
    expect(s.map((i) => i.grams)).toEqual([133, 44, null]);
    expect(s[0].qty).toBeNull();
    expect(s[2].free).toBe(true);
  });
  it('desfaz: itens que não foram mexidos voltam idênticos à base', () => {
    const shown = scaleDayItems(base, 1.333);
    expect(unscaleDayItems(shown, base, 1.333)).toEqual(base);
  });
  it('o item alterado na tela fica fixo no valor digitado e os outros voltam à base', () => {
    const shown = scaleDayItems(base, 1.5).map((i) => (i.itemId === 'a' ? { ...i, grams: 180 } : i));
    const back = unscaleDayItems(shown, base, 1.5);
    expect(back[0]).toMatchObject({ grams: 180, fixed: true });
    expect(back[1]).toEqual(base[1]);
    // a tela segue mostrando 180 g mesmo se o fator mudar
    expect(scaleDayItems(back, 1.2)[0].grams).toBe(180);
  });
});

describe('itens "não comi" e quantidades fixas', () => {
  it('item fora do dia entra na dieta mas não nas pendentes: o resto sobe para compensar', () => {
    // almoço 700 kcal no plano, 100 kcal deles são do item que não foi comido
    const r = redistribute([{ baseKcal: 700, status: 'pending', scalableKcal: 600 }, { baseKcal: 300, status: 'pending' }], 0);
    expect(r.budget).toBe(1000);
    expect(r.factor).toBeCloseTo(1000 / 900, 6);
  });
  it('quantidade fixada à mão sai da conta e o resto absorve a diferença', () => {
    const r = redistribute([{ baseKcal: 700, status: 'pending', scalableKcal: 500, fixedKcal: 200 }, { baseKcal: 300, status: 'pending' }], 0);
    expect(r.factor).toBeCloseTo((1000 - 200) / 800, 6);
    expect(r.leftover).toBeCloseTo(0, 6);
  });
  it('scaleDayItems não mexe em item fixo nem em "não comi"', () => {
    const items = [item('a', 100), { ...item('b', 100), fixed: true }, { ...item('c', 100), skipped: true }];
    expect(scaleDayItems(items, 1.5).map((i) => i.grams)).toEqual([150, 100, 100]);
  });
  it('marcar "não comi" e voltar mantém o item idêntico à base', () => {
    const base = [item('a', 100), item('b', 40)];
    const shown = scaleDayItems(base, 1.25);
    const off = unscaleDayItems(shown.map((i) => (i.itemId === 'b' ? { ...i, skipped: true } : i)), base, 1.25);
    expect(off[1]).toEqual({ ...base[1], skipped: true });
    expect(off[0]).toEqual(base[0]);
    const back = unscaleDayItems(scaleDayItems(off, 1.25).map((i) => (i.itemId === 'b' ? { ...i, skipped: false } : i)), off, 1.25);
    expect(back[1]).toEqual({ ...base[1], skipped: false });
  });
  it('quantidade digitada vira fixa e continua a mesma quando o fator muda', () => {
    const base = [item('a', 100)];
    const edited = unscaleDayItems([{ ...scaleDayItems(base, 1.2)[0], grams: 90 }], base, 1.2);
    expect(edited[0]).toMatchObject({ grams: 90, fixed: true });
    expect(scaleDayItems(edited, 1.4)[0].grams).toBe(90);
  });
});
