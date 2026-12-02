import { describe, expect, it } from 'vitest';
import { linePath, nearestIndex, niceTicks, paddedDomain, scaleLinear } from './chartMath';
import { addDays } from './dates';
import { trendAdvice } from './trendAdvice';

describe('escalas e marcas', () => {
  it('escala linear mapeia domínio para faixa (inclusive invertida para SVG)', () => {
    const y = scaleLinear([80, 90], [100, 0]);
    expect(y(80)).toBe(100);
    expect(y(90)).toBe(0);
    expect(y(85)).toBe(50);
  });
  it('domínio de um valor só não divide por zero', () => {
    expect(scaleLinear([5, 5], [0, 10])(5)).toBe(5);
  });
  it('marcas redondas cobrindo o intervalo', () => {
    expect(niceTicks(83.2, 86.9, 4)).toEqual([83, 84, 85, 86, 87]);
    expect(niceTicks(0, 2500, 5)).toEqual([0, 500, 1000, 1500, 2000, 2500]);
    expect(niceTicks(7, 7)).toEqual([7]);
    expect(niceTicks(NaN, 1)).toEqual([]);
  });
  it('linha quebra nas lacunas (dias sem pesagem) em vez de ligar por cima', () => {
    expect(linePath([{ x: 0, y: 1 }, { x: 1, y: 2 }, { x: 2, y: null }, { x: 3, y: 4 }, { x: 4, y: 5 }])).toBe('M0,1 L1,2 M3,4 L4,5');
    expect(linePath([{ x: 0, y: null }])).toBe('');
    expect(linePath([])).toBe('');
  });
  it('domínio com folga nunca colapsa', () => {
    const [lo, hi] = paddedDomain([85, 85, 85]);
    expect(hi - lo).toBeGreaterThan(1);
    expect(paddedDomain([])).toEqual([0, 1]);
  });
  it('ponto mais próximo para leitura por toque', () => {
    expect(nearestIndex([0, 10, 20], 14)).toBe(1);
    expect(nearestIndex([], 5)).toBe(-1);
  });
});

const T = '2026-12-14';
const series = (n: number, start: number, perDay: number, every = 1) =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(T, -(n - 1 - i)), weightKg: start + perDay * i })).filter((_, i) => i % every === 0);

describe('sugestão de ajuste pela tendência', () => {
  const base = { weeklyPacePct: 0.6, weightKg: 80, today: T };
  it('poucas pesagens → não opina', () => {
    const r = trendAdvice({ ...base, weights: series(14, 80, -0.05, 5) });
    expect(r.level).toBe('insufficient');
    expect(r.suggestKcalDelta).toBeNull();
  });
  it('tendência no alvo (0,48 kg/sem de 0,48 planejado) → mantém', () => {
    const r = trendAdvice({ ...base, weights: series(21, 82, -0.48 / 7) });
    expect(r.level).toBe('on-track');
    expect(r.suggestKcalDelta).toBeNull();
    expect(r.trendKgPerWeek!).toBeCloseTo(-0.48, 2);
  });
  it('perda muito abaixo do planejado → sugere reduzir kcal (≤ 250)', () => {
    const r = trendAdvice({ ...base, weights: series(21, 82, -0.1 / 7) });
    expect(r.level).toBe('slow');
    expect(r.suggestKcalDelta!).toBeLessThan(0);
    expect(r.suggestKcalDelta!).toBeGreaterThanOrEqual(-250);
    expect(r.message).toMatch(/2 semanas/);
  });
  it('perda rápida demais → alerta massa magra e sugere subir kcal', () => {
    const r = trendAdvice({ ...base, weights: series(21, 84, -1 / 7) });
    expect(r.level).toBe('fast');
    expect(r.suggestKcalDelta!).toBeGreaterThan(0);
    expect(r.message).toMatch(/massa magra/);
  });
  it('peso subindo → não manda cortar às cegas, manda conferir o diário', () => {
    const r = trendAdvice({ ...base, weights: series(21, 80, 0.2 / 7) });
    expect(r.level).toBe('gaining');
    expect(r.suggestKcalDelta).toBeNull();
    expect(r.message).toMatch(/diário/);
  });
  it('peso de um dia fora do padrão não derruba a leitura', () => {
    const w = series(21, 82, -0.48 / 7).map((p, i) => (i === 10 ? { ...p, weightKg: p.weightKg + 2 } : p));
    expect(trendAdvice({ ...base, weights: w }).level).toBe('on-track');
  });
  it('manter o peso (ritmo 0): estável é o esperado', () => {
    expect(trendAdvice({ ...base, weeklyPacePct: 0, weights: series(21, 80, 0) }).level).toBe('maintaining');
  });
});
