import { describe, expect, it } from 'vitest';
import { dayTotals, remaining, totalsByMeal } from './diary';
import { fiberTarget, waterTarget } from './targets';
import { weeklySummary } from './weekly';
import { recipeServingMacros, recipeTotals } from './recipe';
import { makeFoodKey, parseFoodKey } from './foodKey';
import { gramsFromMeasure, measureText } from './measures';
import type { Macros } from './nutrition';

const rice = { k: 130, p: 2.5, f: 0.2, c: 28, fi: 1.6, na: 1 };
const chicken = { k: 160, p: 30, f: 3.5, c: 0, fi: 0, na: 60 };
const e = (mealId: string, grams: number, per100g = rice) => ({ mealId, grams, per100g });

describe('totais do diário', () => {
  it('soma por refeição e por dia', () => {
    const entries = [e('a', 100), e('a', 200), e('b', 100, chicken)];
    const byMeal = totalsByMeal(entries);
    expect(byMeal.get('a')!.kcal).toBeCloseTo(390, 5);
    expect(byMeal.get('b')!.proteinG).toBeCloseTo(30, 5);
    expect(dayTotals(entries).kcal).toBeCloseTo(550, 5);
  });
  it('dia vazio → zero', () => {
    expect(dayTotals([]).kcal).toBe(0);
    expect(totalsByMeal([]).size).toBe(0);
  });
  it('restante negativo quando passa da meta', () => {
    const t = dayTotals([e('a', 1000)]);
    const r = remaining({ kcal: 1000, proteinG: 100, carbG: 100, fatG: 50 }, t);
    expect(r.kcal).toBeCloseTo(-300, 5);
    expect(r.carbG).toBeCloseTo(-180, 5);
  });
  it('quantidade zero não altera o total', () => {
    expect(dayTotals([e('a', 0)]).kcal).toBe(0);
  });
});

describe('metas de fibra e água', () => {
  it('14 g por 1000 kcal com piso de 20 g', () => {
    expect(fiberTarget(2000)).toBe(28);
    expect(fiberTarget(1000)).toBe(20);
  });
  it('35 ml/kg arredondado a 50 ml', () => {
    expect(waterTarget(80)).toBe(2800);
    expect(waterTarget(86)).toBe(3000);
  });
});

describe('resumo semanal', () => {
  const m = (kcal: number, proteinG: number): Macros => ({ kcal, proteinG, carbG: 200, fatG: 60, fiberG: 20, sodiumMg: 0, missing: [] });
  const target = { kcal: 2000, proteinG: 160 };
  it('ignora dias sem registro (não derruba a média)', () => {
    const w = weeklySummary(
      [
        { date: '2026-12-01', totals: m(2000, 160) },
        { date: '2026-12-02', totals: null },
        { date: '2026-12-03', totals: m(1500, 100) },
      ],
      target,
    );
    expect(w.loggedDays).toBe(2);
    expect(w.kcalAdherencePct).toBe(50);
    expect(w.proteinAdherencePct).toBe(50);
    expect(w.avg!.kcal).toBe(1750);
  });
  it('bordas: ±10% de kcal e 90% de proteína contam', () => {
    const w = weeklySummary([{ date: 'x', totals: m(2200, 144) }, { date: 'y', totals: m(1800, 143) }, { date: 'z', totals: m(2201, 160) }], target);
    expect(w.kcalAdherencePct).toBeCloseTo((2 / 3) * 100, 5);
    expect(w.proteinAdherencePct).toBeCloseTo((2 / 3) * 100, 5);
  });
  it('semana sem registros → null, sem NaN', () => {
    const w = weeklySummary([{ date: 'x', totals: null }], target);
    expect(w).toEqual({ loggedDays: 0, kcalAdherencePct: null, proteinAdherencePct: null, avg: null });
  });
});

describe('receita', () => {
  it('normaliza por 100 g e calcula a porção', () => {
    const t = recipeTotals([{ grams: 200, per100g: rice }, { grams: 100, per100g: chicken }], 2);
    expect(t.totalGrams).toBe(300);
    expect(t.gramsPerServing).toBe(150);
    expect(t.per100g.k).toBeCloseTo((260 + 160) / 3, 5);
    const serving = recipeServingMacros([{ grams: 200, per100g: rice }, { grams: 100, per100g: chicken }], 2);
    expect(serving.kcal).toBeCloseTo(210, 5);
    expect(serving.proteinG).toBeCloseTo((5 + 30) / 2, 5);
  });
  it('ingrediente sem dado deixa o nutriente null, nunca chuta', () => {
    const t = recipeTotals([{ grams: 100, per100g: { ...rice, p: null } }, { grams: 100, per100g: chicken }], 1);
    expect(t.per100g.p).toBeNull();
    expect(t.per100g.k).not.toBeNull();
  });
  it('receita vazia → sem dados e sem divisão por zero', () => {
    const t = recipeTotals([], 0);
    expect(t.per100g.k).toBeNull();
    expect(Number.isFinite(t.gramsPerServing)).toBe(true);
  });
});

describe('chave de alimento e medidas', () => {
  it('ida e volta', () => {
    expect(parseFoodKey(makeFoodKey('taco', 3))).toEqual({ source: 'taco', id: 3 });
    expect(parseFoodKey('lixo')).toBeNull();
    expect(parseFoodKey('taco:abc')).toBeNull();
  });
  it('medida caseira → gramas', () => {
    const m = { name: 'colher de sopa', grams: 25 };
    expect(gramsFromMeasure(m, 7)).toBe(175);
    expect(gramsFromMeasure(m, 0.5)).toBe(12.5);
    expect(measureText(m, 1.5)).toBe('1,5 × colher de sopa');
  });
});
