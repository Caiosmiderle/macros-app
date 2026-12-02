import { describe, expect, it } from 'vitest';
import { assessPace, calorieTarget, compareDiet, macroTargets } from './macros';

describe('meta calórica por ritmo', () => {
  it('0,6%/sem em 80 kg ≈ 528 kcal/dia de déficit', () => {
    const r = calorieTarget({ tdee: 2500, weightKg: 80, weeklyPacePct: 0.6 });
    expect(r.weeklyKg).toBeCloseTo(0.48, 3);
    expect(r.deficit).toBeCloseTo(528, 1);
    expect(r.target).toBeCloseTo(2500 - 528, 1);
  });
  it('ritmo zero = manutenção', () => {
    const r = calorieTarget({ tdee: 2500, weightKg: 80, weeklyPacePct: 0 });
    expect(r.target).toBe(2500);
  });
});

describe('macros', () => {
  it('proteína g/kg, gordura piso, carbo = resto', () => {
    const m = macroTargets({ kcal: 2000, weightKg: 80, proteinPerKg: 2, fatFloorPerKg: 0.8 });
    expect(m.proteinG).toBeCloseTo(160, 5);
    expect(m.fatG).toBeCloseTo(64, 5);
    expect(m.carbG).toBeCloseTo((2000 - 640 - 576) / 4, 5);
    expect(m.overBudget).toBe(false);
    expect(m.proteinKcal + m.fatKcal + m.carbKcal).toBeCloseTo(2000, 5);
  });
  it('borda: meta menor que proteína + piso de gordura → carbo 0 e overBudget', () => {
    const m = macroTargets({ kcal: 1200, weightKg: 80, proteinPerKg: 2, fatFloorPerKg: 0.8 });
    expect(m.carbG).toBe(0);
    expect(m.overBudget).toBe(true);
  });
});

describe('classificação de ritmo', () => {
  it('faixas', () => {
    expect(assessPace(0.4).level).toBe('conservative');
    expect(assessPace(0.5).level).toBe('conservative');
    expect(assessPace(0.6).level).toBe('moderate');
    expect(assessPace(0.75).level).toBe('moderate');
    expect(assessPace(0.9).level).toBe('aggressive');
    expect(assessPace(1.2).level).toBe('too-aggressive');
  });
});

describe('dieta vs gasto', () => {
  it('1800 kcal contra gasto de 2500 é déficit (~0,8% por semana)', () => {
    const c = compareDiet({ dietKcal: 1800, tdee: 2500, weightKg: 80 });
    expect(c.status).toBe('deficit');
    expect(c.diff).toBeCloseTo(-700, 5);
    expect(c.weeklyKg).toBeCloseTo(-0.636, 2);
    expect(c.weeklyPct).toBeCloseTo(-0.795, 2);
  });
  it('dentro de ±5% é manutenção', () => {
    expect(compareDiet({ dietKcal: 2400, tdee: 2500, weightKg: 80 }).status).toBe('maintenance');
    expect(compareDiet({ dietKcal: 2600, tdee: 2500, weightKg: 80 }).status).toBe('maintenance');
  });
  it('acima de +5% é superávit', () => {
    expect(compareDiet({ dietKcal: 2700, tdee: 2500, weightKg: 80 }).status).toBe('surplus');
  });
});
