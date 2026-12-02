import { describe, expect, it } from 'vitest';
import { adherenceLevel, heatRows, macroShare, weekdayOf } from './consistency';

describe('macroShare', () => {
  it('soma sempre 100 e usa 4/4/9', () => {
    const s = macroShare({ proteinG: 150, carbG: 200, fatG: 60 })!;
    expect(s.kcal).toBe(600 + 800 + 540);
    expect(s.proteinPct + s.carbPct + s.fatPct).toBe(100);
    expect(s.proteinPct).toBe(31);
    expect(s.carbPct).toBe(41);
    expect(s.fatPct).toBe(28);
  });
  it('três terços iguais ainda somam 100', () => {
    const s = macroShare({ proteinG: 90, carbG: 90, fatG: 40 })!;
    expect(s.proteinPct + s.carbPct + s.fatPct).toBe(100);
  });
  it('sem dados → null; negativos viram 0', () => {
    expect(macroShare({ proteinG: 0, carbG: 0, fatG: 0 })).toBeNull();
    expect(macroShare({ proteinG: -5, carbG: 0, fatG: 10 })!.fatPct).toBe(100);
  });
});

describe('adherenceLevel', () => {
  it('classifica pela faixa de ±10%', () => {
    expect(adherenceLevel(null, 2000)).toBe(0);
    expect(adherenceLevel(2000, 2000)).toBe(2);
    expect(adherenceLevel(2200, 2000)).toBe(2);
    expect(adherenceLevel(2201, 2000)).toBe(1);
    expect(adherenceLevel(1799, 2000)).toBe(1);
  });
  it('sem meta, qualquer registro conta como registrado', () => {
    expect(adherenceLevel(1500, null)).toBe(1);
    expect(adherenceLevel(1500, 0)).toBe(1);
  });
});

describe('heatRows', () => {
  it('2 de dezembro de 2026 é quarta-feira (3)', () => {
    expect(weekdayOf('2026-12-02')).toBe(3);
    expect(weekdayOf('2026-12-06')).toBe(0);
  });
  it('alinha a primeira linha pelo dia da semana e completa a última', () => {
    const cells = ['2026-12-02', '2026-12-03', '2026-12-04'].map((date, i) => ({ date, level: 1 as const, day: 2 + i }));
    const rows = heatRows(cells);
    expect(rows).toHaveLength(1);
    expect(rows[0].map((c) => c?.day ?? null)).toEqual([null, null, null, 2, 3, 4, null]);
  });
  it('lista vazia → sem linhas; 8 dias a partir do domingo → 2 linhas', () => {
    expect(heatRows([])).toEqual([]);
    const cells = Array.from({ length: 8 }, (_, i) => ({ date: `2026-12-${String(6 + i).padStart(2, '0')}`, level: 0 as const, day: 6 + i }));
    expect(heatRows(cells)).toHaveLength(2);
  });
});
