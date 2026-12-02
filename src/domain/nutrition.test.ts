import { describe, expect, it } from 'vitest';
import { hasCoreMacros, macrosFor, sumMacros } from './nutrition';

const arroz = { k: 128, p: 2.5, f: 0.2, c: 28.1, fi: 1.6, na: 1 };

describe('macros por quantidade', () => {
  it('escala linear em gramas', () => {
    const m = macrosFor(arroz, 175);
    expect(m.kcal).toBeCloseTo(224, 5);
    expect(m.proteinG).toBeCloseTo(4.375, 5);
    expect(m.carbG).toBeCloseTo(49.175, 5);
  });
  it('zero gramas → tudo zero', () => {
    expect(macrosFor(arroz, 0).kcal).toBe(0);
  });
  it('nutriente sem dado vira 0 e é sinalizado, nunca chutado', () => {
    const m = macrosFor({ ...arroz, p: null }, 100);
    expect(m.proteinG).toBe(0);
    expect(m.missing).toContain('proteína');
  });
  it('soma de itens preserva sinalizações únicas', () => {
    const a = macrosFor({ ...arroz, p: null }, 100);
    const b = macrosFor({ ...arroz, p: null }, 50);
    const s = sumMacros([a, b]);
    expect(s.kcal).toBeCloseTo(192, 5);
    expect(s.missing).toEqual(['proteína']);
  });
  it('hasCoreMacros', () => {
    expect(hasCoreMacros(arroz)).toBe(true);
    expect(hasCoreMacros({ ...arroz, c: null })).toBe(false);
  });
});

import { macroKcalMismatch } from './nutrition';

describe('conferência do rótulo', () => {
  it('rótulo coerente → null', () => {
    expect(macroKcalMismatch({ k: 130, p: 2.5, c: 28, f: 0.2 })).toBeNull();
  });
  it('kcal muito diferentes dos macros → devolve as kcal calculadas', () => {
    expect(macroKcalMismatch({ k: 500, p: 10, c: 10, f: 1 })).toBeCloseTo(89, 5);
  });
  it('tudo zero (ex.: água) → null', () => {
    expect(macroKcalMismatch({ k: 0, p: 0, c: 0, f: 0 })).toBeNull();
  });
});
