import type { Macros } from './nutrition';

export interface DaySummary {
  date: string;
  /** null = dia sem nenhum registro. */
  totals: Macros | null;
}

export interface WeekSummary {
  loggedDays: number;
  /** % dos dias registrados com kcal entre 90% e 110% da meta (null sem dias). */
  kcalAdherencePct: number | null;
  /** % dos dias registrados com proteína >= 90% da meta (null sem dias). */
  proteinAdherencePct: number | null;
  avg: { kcal: number; proteinG: number; carbG: number; fatG: number } | null;
}

export const KCAL_TOLERANCE = 0.1;
export const PROTEIN_MIN_RATIO = 0.9;

/** Resumo semanal: só entram dias com registro, para um dia esquecido não "derrubar" a média. */
export function weeklySummary(days: DaySummary[], target: { kcal: number; proteinG: number }): WeekSummary {
  const logged = days.filter((d): d is { date: string; totals: Macros } => d.totals != null && d.totals.kcal > 0);
  if (!logged.length) return { loggedDays: 0, kcalAdherencePct: null, proteinAdherencePct: null, avg: null };
  const kcalOk = logged.filter((d) => Math.abs(d.totals.kcal - target.kcal) <= target.kcal * KCAL_TOLERANCE).length;
  const protOk = logged.filter((d) => d.totals.proteinG >= target.proteinG * PROTEIN_MIN_RATIO).length;
  const n = logged.length;
  const mean = (f: (m: Macros) => number) => logged.reduce((s, d) => s + f(d.totals), 0) / n;
  return {
    loggedDays: n,
    kcalAdherencePct: (kcalOk / n) * 100,
    proteinAdherencePct: (protOk / n) * 100,
    avg: { kcal: mean((m) => m.kcal), proteinG: mean((m) => m.proteinG), carbG: mean((m) => m.carbG), fatG: mean((m) => m.fatG) },
  };
}
