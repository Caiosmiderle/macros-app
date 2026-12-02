import { describe, expect, it } from 'vitest';
import {
  avgDailyNetTraining,
  katchMcArdle,
  mifflinStJeor,
  pickBasal,
  totalExpenditure,
  workoutNetKcal,
} from './energy';

const body = { sex: 'M', weightKg: 80, heightCm: 180, age: 30 } as const;

describe('basal', () => {
  it('Mifflin-St Jeor masculino', () => {
    expect(mifflinStJeor(body)).toBeCloseTo(1780, 2);
  });
  it('Mifflin-St Jeor feminino usa -161', () => {
    expect(mifflinStJeor({ sex: 'F', weightKg: 60, heightCm: 165, age: 30 })).toBeCloseTo(
      10 * 60 + 6.25 * 165 - 150 - 161,
      5,
    );
  });
  it('Katch-McArdle', () => {
    expect(katchMcArdle(65)).toBeCloseTo(370 + 21.6 * 65, 5);
  });
  it('sem medição recente cai para Mifflin com aviso', () => {
    const r = pickBasal(body, [], '2026-12-02');
    expect(r.method).toBe('mifflin-st-jeor');
    expect(r.warning).toMatch(/sem composição corporal recente/i);
  });
  it('medição de 100 dias é ignorada (desatualizada)', () => {
    const r = pickBasal(body, [{ date: '2026-06-01', weightKg: 80, bodyFatPct: 21 }], '2026-12-02');
    expect(r.method).toBe('mifflin-st-jeor');
    expect(r.measurementAgeDays).toBe(184);
  });
  it('medição com 29 dias entra; com 30 dias não', () => {
    const m = { date: '2026-11-03', weightKg: 80, bodyFatPct: 20 };
    expect(pickBasal(body, [m], '2026-12-02').method).toBe('katch-mcardle'); // 29 dias
    expect(pickBasal(body, [m], '2026-12-03').method).toBe('mifflin-st-jeor'); // 30 dias
  });
  it('Katch usa a massa magra da própria medição', () => {
    const r = pickBasal(body, [{ date: '2026-12-01', weightKg: 80, bodyFatPct: 25 }], '2026-12-02');
    expect(r.leanMassKg).toBeCloseTo(60, 5);
    expect(r.bmr).toBeCloseTo(370 + 21.6 * 60, 5);
  });
  it('ignora medição sem % de gordura ou com data futura', () => {
    const r = pickBasal(
      body,
      [
        { date: '2026-12-01', weightKg: 80, bodyFatPct: null },
        { date: '2026-12-10', weightKg: 80, bodyFatPct: 20 },
      ],
      '2026-12-02',
    );
    expect(r.method).toBe('mifflin-st-jeor');
  });
});

describe('treino', () => {
  const bmr = 1780;
  it('líquido = kcal da pulseira − basal/min × duração', () => {
    const net = workoutNetKcal({ date: '2026-12-01', durationMin: 48, kcalBand: 300, distanceKm: null }, 80, bmr);
    expect(net).toBeCloseTo(300 - (1780 / 1440) * 48, 3);
  });
  it('nunca negativo', () => {
    expect(workoutNetKcal({ date: '2026-12-01', durationMin: 120, kcalBand: 50, distanceKm: null }, 80, bmr)).toBe(0);
  });
  it('cardio sem kcal: ~1 kcal/kg/km', () => {
    expect(workoutNetKcal({ date: '2026-11-11', durationMin: 44, kcalBand: null, distanceKm: 6 }, 80, bmr)).toBeCloseTo(
      80 * 6,
      5,
    );
  });
  it('sem kcal nem distância: null', () => {
    expect(workoutNetKcal({ date: '2026-11-11', durationMin: 30, kcalBand: null, distanceKm: null }, 80, bmr)).toBeNull();
  });

  const mk = (date: string, kcal: number | null, min = 60, km: number | null = null) => ({
    date,
    durationMin: min,
    kcalBand: kcal,
    distanceKm: km,
  });

  it('média diária na janela, preenchendo sessões sem número com a média', () => {
    const w = [mk('2026-12-01', 400), mk('2026-11-30', 400), mk('2026-11-29', null)];
    const r = avgDailyNetTraining(w, { today: '2026-12-02', windowDays: 10, weightKg: 80, bmr: 1440 });
    // basal/min = 1 → líquido = 400 − 60 = 340 em cada sessão com kcal; a sem kcal usa a média (340)
    expect(r.meanNetPerSession).toBeCloseTo(340, 5);
    expect(r.sessionsFilled).toBe(1);
    expect(r.avgPerDay).toBeCloseTo((340 * 3) / 10, 5);
    expect(r.warning).toMatch(/sem kcal/);
  });
  it('treinos fora da janela não contam', () => {
    const w = [mk('2026-12-01', 400), mk('2026-10-01', 9999)];
    const r = avgDailyNetTraining(w, { today: '2026-12-02', windowDays: 28, weightKg: 80, bmr: 1440 });
    expect(r.sessionsInWindow).toBe(1);
  });
  it('janela vazia → zero com aviso, sem dividir por zero', () => {
    const r = avgDailyNetTraining([], { today: '2026-12-02', windowDays: 28, weightKg: 80, bmr: 1440 });
    expect(r.avgPerDay).toBe(0);
    expect(r.warning).not.toBeNull();
  });
  it('todos sem número → zero com aviso', () => {
    const r = avgDailyNetTraining([mk('2026-12-01', null)], { today: '2026-12-02', windowDays: 28, weightKg: 80, bmr: 1440 });
    expect(r.avgPerDay).toBe(0);
    expect(r.warning).toMatch(/nenhum treino com kcal/i);
  });
});

describe('gasto total', () => {
  it('basal × fator + treino × 0,75', () => {
    const t = totalExpenditure({ bmr: 1780, baseFactor: 1.2, avgNetTrainingPerDay: 250 });
    expect(t.routine).toBeCloseTo(2136, 1);
    expect(t.training).toBeCloseTo(187.5, 2);
    expect(t.total).toBeCloseTo(2323.5, 1);
  });
  it('fator 1,3 desloca o gasto só pela rotina', () => {
    const t = totalExpenditure({ bmr: 1780, baseFactor: 1.3, avgNetTrainingPerDay: 250 });
    expect(t.total).toBeCloseTo(1780 * 1.3 + 187.5, 1);
  });
  it('desconto configurável', () => {
    const t = totalExpenditure({ bmr: 2000, baseFactor: 1, avgNetTrainingPerDay: 400, trainingDiscount: 0.5 });
    expect(t.total).toBe(2200);
  });
});
