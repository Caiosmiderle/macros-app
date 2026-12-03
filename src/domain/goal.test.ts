import { describe, expect, it } from 'vitest';
import type { Profile } from '../db/schemas';
import { addDays } from './dates';
import { pickBasal } from './energy';
import { goalOf, signedPace } from './goal';
import { assessPace } from './macros';
import { computeProfile } from './profileCalc';
import { trendAdvice } from './trendAdvice';

const base: Profile = {
  id: 'me', sex: 'M', age: 30, heightCm: 180, weightKg: 80, baseFactor: 1.2, trainingDiscount: 0.75,
  trainingWindowDays: 28, weeklyPacePct: 0.3, proteinPerKg: 2, fatFloorPerKg: 0.8, currentDietKcal: null,
  updatedAt: '2026-12-02T00:00:00.000Z',
};
const today = '2026-12-02';
const calc = (p: Partial<Profile>) => computeProfile({ profile: { ...base, ...p }, bodyComps: [], workouts: [], today });

describe('objetivo: perder, manter, ganhar', () => {
  it('perfil antigo (sem objetivo) é de perda; sinal do ritmo', () => {
    expect(goalOf({})).toBe('cut');
    expect(signedPace('cut', 0.6)).toBe(0.6);
    expect(signedPace('bulk', 0.3)).toBe(-0.3);
    expect(signedPace('maintain', 0.6)).toBe(0);
  });
  it('ganho: meta = gasto + superávit (7700 kcal/kg), mesmo valor em módulo que o déficit equivalente', () => {
    const cut = calc({ goal: 'cut' });
    const bulk = calc({ goal: 'bulk' });
    const tdee = cut.expenditure.total;
    expect(cut.pace.target).toBeLessThan(tdee);
    expect(bulk.pace.target).toBeGreaterThan(tdee);
    expect(bulk.pace.target - tdee).toBeCloseTo((80 * 0.3 * 7700) / 100 / 7, 6);
    expect(bulk.pace.weeklyKg).toBeCloseTo(-0.24, 6);
    expect(bulk.warnings.join(' ')).not.toMatch(/abaixo do seu basal/);
  });
  it('manter: meta = gasto, independente do ritmo guardado', () => {
    const r = calc({ goal: 'maintain', weeklyPacePct: 0.9 });
    expect(r.pace.target).toBeCloseTo(r.expenditure.total, 6);
    expect(r.paceAssessment.label).toBe('Manutenção');
  });
  it('faixas de ganho e avisos próprios (sem aviso de perda de massa magra)', () => {
    expect(assessPace(0.2, 'bulk').level).toBe('conservative');
    expect(assessPace(0.35, 'bulk').level).toBe('moderate');
    expect(assessPace(0.5, 'bulk').level).toBe('aggressive');
    expect(assessPace(0.8, 'bulk').level).toBe('too-aggressive');
    const w = calc({ goal: 'bulk', weeklyPacePct: 0.8 }).warnings.join(' ');
    expect(w).toMatch(/vira gordura/);
    expect(w).not.toMatch(/massa magra/);
  });
  it('mais carboidrato no ganho (proteína e gordura continuam pelo g/kg)', () => {
    const cut = calc({ goal: 'cut', weeklyPacePct: 0.6 });
    const bulk = calc({ goal: 'bulk' });
    expect(bulk.macros.proteinG).toBe(cut.macros.proteinG);
    expect(bulk.macros.carbG).toBeGreaterThan(cut.macros.carbG);
  });
});

const series = (perWeek: number, days = 24) => Array.from({ length: days }, (_, i) => ({ date: addDays(today, -(days - 1) + i), weightKg: 80 + (perWeek / 7) * i }));

describe('tendência no ganho de massa', () => {
  const adv = (perWeek: number) => trendAdvice({ weights: series(perWeek), weeklyPacePct: -0.3, weightKg: 80, today });
  it('dentro do planejado (0,24 kg/sem): no alvo', () => {
    const r = adv(0.24);
    expect(r.level).toBe('on-track');
    expect(r.suggestKcalDelta).toBeNull();
    expect(r.plannedKgPerWeek).toBeCloseTo(-0.24, 6);
  });
  it('ganhando rápido demais: sugere reduzir kcal', () => {
    const r = adv(0.7);
    expect(r.level).toBe('fast');
    expect(r.suggestKcalDelta!).toBeLessThan(0);
  });
  it('ganhando devagar: sugere subir kcal', () => {
    const r = adv(0.05);
    expect(r.level).toBe('slow');
    expect(r.suggestKcalDelta!).toBeGreaterThan(0);
  });
  it('peso caindo no bulk: avisa e sugere subir', () => {
    const r = adv(-0.3);
    expect(r.level).toBe('losing');
    expect(r.suggestKcalDelta!).toBeGreaterThan(0);
  });
});

describe('medição atípica', () => {
  const input = { sex: 'M' as const, weightKg: 86, heightCm: 180, age: 30 };
  it('é ignorada no basal: sem outra medição, cai no Mifflin; com uma normal anterior, usa a normal', () => {
    const atyp = { date: '2026-12-02', weightKg: 86.65, bodyFatPct: 23.2, atypical: true };
    expect(pickBasal(input, [atyp], today).method).toBe('mifflin-st-jeor');
    const normal = { date: '2026-11-20', weightKg: 85, bodyFatPct: 23 };
    const r = pickBasal(input, [atyp, normal], today);
    expect(r.method).toBe('katch-mcardle');
    expect(r.leanMassKg).toBeCloseTo(85 * 0.77, 6);
  });
});
