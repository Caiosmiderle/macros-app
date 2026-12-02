import { describe, expect, it } from 'vitest';
import type { Profile } from '../db/schemas';
import { computeProfile } from './profileCalc';

const profile: Profile = {
  id: 'me', sex: 'M', age: 30, heightCm: 180, weightKg: 80, baseFactor: 1.2, trainingDiscount: 0.75,
  trainingWindowDays: 28, weeklyPacePct: 0.6, proteinPerKg: 2, fatFloorPerKg: 0.8, currentDietKcal: 1800,
  updatedAt: '2026-12-02T00:00:00.000Z',
};
const today = '2026-12-02';

describe('cálculo do perfil', () => {
  it('sem treinos nem medição: basal Mifflin 1780, gasto = basal × fator, com avisos', () => {
    const r = computeProfile({ profile, bodyComps: [], workouts: [], today });
    expect(r.basal.bmr).toBeCloseTo(1780, 2);
    expect(r.expenditure.total).toBeCloseTo(1780 * 1.2, 2);
    expect(r.warnings.join(' ')).toMatch(/composição corporal recente/);
    expect(r.warnings.join(' ')).toMatch(/Nenhum treino/);
  });

  it('dieta de 1800 kcal contra o gasto vira déficit', () => {
    const w = Array.from({ length: 24 }, (_, i) => ({
      date: `2026-11-${String(5 + i).padStart(2, '0')}`, durationMin: 48, kcalBand: 332, distanceKm: null,
    }));
    const r = computeProfile({ profile, bodyComps: [], workouts: w, today });
    expect(r.diet?.status).toBe('deficit');
    expect(r.expenditure.total).toBeGreaterThan(2250);
    expect(r.expenditure.total).toBeLessThan(2400);
  });

  it('medição antiga (mais de 30 dias) NÃO altera o basal', () => {
    const a = computeProfile({ profile, bodyComps: [], workouts: [], today });
    const b = computeProfile({
      profile,
      bodyComps: [{ date: '2026-06-01', weightKg: 80, bodyFatPct: 21 }],
      workouts: [],
      today,
    });
    expect(b.basal.bmr).toBe(a.basal.bmr);
    expect(b.basal.method).toBe('mifflin-st-jeor');
  });

  it('ritmo agressivo e meta abaixo do basal geram alertas', () => {
    const r = computeProfile({ profile: { ...profile, weeklyPacePct: 1.4, currentDietKcal: null }, bodyComps: [], workouts: [], today });
    expect(r.paceAssessment.level).toBe('too-aggressive');
    expect(r.diet).toBeNull();
    expect(r.warnings.join(' ')).toMatch(/1% do peso/);
    expect(r.warnings.join(' ')).toMatch(/abaixo do seu basal/);
  });
});
