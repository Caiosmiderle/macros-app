import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { estimateRealExpenditure, suggestBaseFactor } from './realExpenditure';

const END = '2026-12-14';
const days = (n: number, kcal: number, complete = true) =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(END, -(n - 1 - i)), kcal, complete }));
const weights = (n: number, start: number, perDay: number, every = 1) =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(END, -(n - 1 - i)), weightKg: start + perDay * i }))
    .filter((_, i) => i % every === 0);

describe('gasto real estimado', () => {
  it('peso estável → gasto = ingestão média', () => {
    const r = estimateRealExpenditure(days(14, 2500), weights(14, 80, 0), { endDate: END });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.realTdee).toBeCloseTo(2500, 3);
  });
  it('perda de 0,5 kg/semana com 2000 kcal → gasto ≈ 2550', () => {
    const r = estimateRealExpenditure(days(14, 2000), weights(14, 80, -0.5 / 7), { endDate: END });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.realTdee).toBeCloseTo(2550, 0);
      expect(r.trendKgPerWeek).toBeCloseTo(-0.5, 3);
    }
  });
  it('ganho de peso reduz o gasto estimado', () => {
    const r = estimateRealExpenditure(days(14, 3000), weights(14, 80, 0.5 / 7), { endDate: END });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.realTdee).toBeCloseTo(2450, 0);
  });
  it('ruído diário do peso não derruba a tendência', () => {
    const noisy = weights(14, 80, -0.5 / 7).map((w, i) => ({ ...w, weightKg: w.weightKg + (i % 2 ? 0.6 : -0.6) }));
    const r = estimateRealExpenditure(days(14, 2000), noisy, { endDate: END });
    expect(r.ok).toBe(true);
    if (r.ok) expect(Math.abs(r.realTdee - 2550)).toBeLessThan(400);
  });
  it('dias incompletos → insuficiente, com aviso (não calcula)', () => {
    const logs = [...days(8, 2200), ...days(14, 2200, false).slice(0, 6)].slice(0, 14);
    const r = estimateRealExpenditure(
      logs.map((l, i) => ({ ...l, date: addDays(END, -(13 - i)), complete: i < 8 })),
      weights(14, 80, 0),
      { endDate: END },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/diário completo/);
  });
  it('poucas pesagens → insuficiente', () => {
    const r = estimateRealExpenditure(days(14, 2200), weights(14, 80, 0, 5), { endDate: END });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/pesagens/);
  });
  it('janela curta demais (menos de 14 dias de diário) → insuficiente', () => {
    const r = estimateRealExpenditure(days(10, 2200), weights(14, 80, 0), { endDate: END });
    expect(r.ok).toBe(false);
  });
  it('pesagens concentradas em poucos dias → insuficiente', () => {
    const w = Array.from({ length: 6 }, (_, i) => ({ date: addDays(END, -i), weightKg: 80 }));
    const r = estimateRealExpenditure(days(14, 2200), w, { endDate: END });
    expect(r.ok).toBe(false);
  });
});

describe('fator base sugerido', () => {
  it('inverte o gasto teórico', () => {
    const f = suggestBaseFactor({ realTdee: 2400, bmr: 1780, avgNetTrainingPerDay: 250 });
    expect(f).toBeCloseTo((2400 - 250 * 0.75) / 1780, 6);
    expect(f).toBeCloseTo(1.243, 3);
  });
});
