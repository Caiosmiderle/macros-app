import { addDays, daysBetween, type ISODate } from './dates';

export interface WeightPoint {
  date: ISODate;
  weightKg: number;
}

export interface TrendPoint extends WeightPoint {
  /** Média móvel (janela em dias corridos, terminando na data). */
  avg: number;
  /** Quantidade de pesagens usadas na média. */
  n: number;
}

/** Média móvel de peso por dias corridos, com janela que termina em cada pesagem. */
export function movingAverage(points: WeightPoint[], windowDays = 7): TrendPoint[] {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((p) => {
    const from = addDays(p.date, -(windowDays - 1));
    const inWin = sorted.filter((q) => q.date >= from && q.date <= p.date);
    const avg = inWin.reduce((s, q) => s + q.weightKg, 0) / inWin.length;
    return { ...p, avg, n: inWin.length };
  });
}

/** Inclinação por mínimos quadrados, em unidades de y por dia. */
export function slopePerDay(points: { date: ISODate; value: number }[]): number | null {
  if (points.length < 2) return null;
  const x0 = points[0].date;
  const xs = points.map((p) => daysBetween(x0, p.date));
  const ys = points.map((p) => p.value);
  const n = points.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? null : num / den;
}
