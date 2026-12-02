import { addDays, daysBetween, type ISODate } from './dates';
import { KCAL_PER_KG, DEFAULT_TRAINING_DISCOUNT } from './energy';
import { movingAverage, slopePerDay, type WeightPoint } from './trend';

export interface DayLog {
  date: ISODate;
  /** kcal ingeridas no dia (null se não registrado). */
  kcal: number | null;
  /** O dia foi registrado por completo (só esses entram na média de ingestão). */
  complete: boolean;
}

export interface RealExpenditureOptions {
  endDate: ISODate;
  windowDays?: number; // padrão 14
  minCompleteDays?: number; // padrão 12 de 14
  minWeighIns?: number; // padrão 5
}

export type RealExpenditureResult =
  | {
      ok: true;
      realTdee: number;
      avgIntake: number;
      completeDays: number;
      windowDays: number;
      /** variação da tendência de peso em kg/semana (negativa = perda). */
      trendKgPerWeek: number;
      trendStartKg: number;
      trendEndKg: number;
    }
  | { ok: false; reason: string };

/**
 * Gasto real por balanço de energia:
 *   gasto = média de kcal ingeridas − (variação da tendência de peso × 7700 kcal/kg)
 * A tendência é a inclinação (mínimos quadrados) da média móvel de 7 dias do peso
 * dentro da janela, nunca o peso de um dia. Dados insuficientes não geram número.
 */
export function estimateRealExpenditure(
  logs: DayLog[],
  weights: WeightPoint[],
  opts: RealExpenditureOptions,
): RealExpenditureResult {
  const windowDays = opts.windowDays ?? 14;
  const minComplete = opts.minCompleteDays ?? 12;
  const minWeighIns = opts.minWeighIns ?? 5;
  const start = addDays(opts.endDate, -(windowDays - 1));

  const inWindow = logs.filter((l) => l.date >= start && l.date <= opts.endDate);
  const complete = inWindow.filter((l) => l.complete && l.kcal != null);
  if (complete.length < minComplete) {
    return {
      ok: false,
      reason: `Só ${complete.length} de ${windowDays} dias com diário completo (mínimo ${minComplete}). Registre mais dias antes de estimar o gasto real.`,
    };
  }

  const weighInsInWindow = weights.filter((w) => w.date >= start && w.date <= opts.endDate);
  if (weighInsInWindow.length < minWeighIns) {
    return {
      ok: false,
      reason: `Só ${weighInsInWindow.length} pesagens na janela de ${windowDays} dias (mínimo ${minWeighIns}).`,
    };
  }

  // Pontos de "aquecimento" (janela de 7 dias ainda parcial, logo após a 1ª pesagem)
  // distorcem a inclinação, então só entram médias com a janela totalmente observada.
  const firstWeighIn = [...weights].sort((a, b) => a.date.localeCompare(b.date))[0].date;
  const fullWindowFrom = addDays(firstWeighIn, 6);
  const smoothed = movingAverage(weights, 7).filter(
    (p) => p.date >= start && p.date <= opts.endDate && p.date >= fullWindowFrom && p.n >= 2,
  );
  if (smoothed.length < minWeighIns - 1) {
    return {
      ok: false,
      reason: 'Pesagens insuficientes para uma tendência estável: é preciso cobrir pelo menos ~14 dias, bem distribuídos.',
    };
  }
  const span = daysBetween(smoothed[0].date, smoothed[smoothed.length - 1].date);
  if (span < 7) {
    return { ok: false, reason: 'As pesagens cobrem menos de 7 dias: tendência ainda instável.' };
  }

  const slope = slopePerDay(smoothed.map((p) => ({ date: p.date, value: p.avg })));
  if (slope == null) return { ok: false, reason: 'Não foi possível calcular a tendência de peso.' };

  const avgIntake = complete.reduce((s, l) => s + (l.kcal as number), 0) / complete.length;
  const realTdee = avgIntake - slope * KCAL_PER_KG;

  return {
    ok: true,
    realTdee,
    avgIntake,
    completeDays: complete.length,
    windowDays,
    trendKgPerWeek: slope * 7,
    trendStartKg: smoothed[0].avg,
    trendEndKg: smoothed[smoothed.length - 1].avg,
  };
}

/** Fator base de rotina que faria o gasto teórico igualar o gasto real estimado. */
export function suggestBaseFactor(p: {
  realTdee: number;
  bmr: number;
  avgNetTrainingPerDay: number;
  trainingDiscount?: number;
}): number {
  const discount = p.trainingDiscount ?? DEFAULT_TRAINING_DISCOUNT;
  return (p.realTdee - p.avgNetTrainingPerDay * discount) / p.bmr;
}
