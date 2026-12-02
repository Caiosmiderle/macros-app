import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { movingAverage, slopePerDay } from './trend';

describe('datas', () => {
  it('addDays atravessa mês e ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('média móvel', () => {
  it('janela de 7 dias corridos', () => {
    const pts = [
      { date: '2026-12-01', weightKg: 80 },
      { date: '2026-12-02', weightKg: 79 },
      { date: '2026-12-10', weightKg: 78 },
    ];
    const r = movingAverage(pts, 7);
    expect(r[0].avg).toBe(80);
    expect(r[1].avg).toBe(79.5);
    expect(r[1].n).toBe(2);
    expect(r[2].avg).toBe(78); // 12/01 e 12/02 estão fora da janela de 12/10
  });
  it('ordena por data', () => {
    const r = movingAverage(
      [
        { date: '2026-12-02', weightKg: 79 },
        { date: '2026-12-01', weightKg: 80 },
      ],
      7,
    );
    expect(r.map((p) => p.date)).toEqual(['2026-12-01', '2026-12-02']);
  });
});

describe('inclinação', () => {
  it('reta perfeita', () => {
    const pts = Array.from({ length: 6 }, (_, i) => ({ date: addDays('2026-12-01', i), value: 80 - 0.1 * i }));
    expect(slopePerDay(pts)).toBeCloseTo(-0.1, 10);
  });
  it('menos de 2 pontos → null', () => {
    expect(slopePerDay([{ date: '2026-12-01', value: 1 }])).toBeNull();
  });
});
