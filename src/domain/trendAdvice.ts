import { addDays, daysBetween, type ISODate } from './dates';
import { KCAL_PER_KG } from './energy';
import { movingAverage, slopePerDay, type WeightPoint } from './trend';

export type TrendLevel = 'insufficient' | 'on-track' | 'slow' | 'fast' | 'gaining' | 'maintaining' | 'losing';

export interface TrendAdvice {
  level: TrendLevel;
  /** Variação da tendência em kg/semana (negativa = perda); null se faltam dados. */
  trendKgPerWeek: number | null;
  /** Variação planejada em kg/semana na convenção de perda (positivo = perda; negativo = ganho planejado). */
  plannedKgPerWeek: number;
  /** Ajuste sugerido na meta calórica (kcal/dia; negativo = reduzir). null quando não se sugere mudar. */
  suggestKcalDelta: number | null;
  message: string;
}

const f = (n: number, d = 2) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);

/**
 * Sugestão de ajuste de meta pela TENDÊNCIA (média móvel de 7 dias), nunca pelo peso de um dia.
 * Precisa de pesagens suficientes e espalhadas; senão avisa em vez de opinar.
 * `weeklyPacePct` na convenção de perda: positivo = perder, negativo = ganhar (ganho de massa), 0 = manter.
 */
export function trendAdvice(p: { weights: WeightPoint[]; weeklyPacePct: number; weightKg: number; today: ISODate; windowDays?: number }): TrendAdvice {
  const window = p.windowDays ?? 21;
  const planned = (p.weightKg * p.weeklyPacePct) / 100;
  const start = addDays(p.today, -(window - 1));
  const inWin = p.weights.filter((w) => w.date >= start && w.date <= p.today);
  const first = [...p.weights].sort((a, b) => a.date.localeCompare(b.date))[0]?.date;
  const insufficient = (msg: string): TrendAdvice => ({ level: 'insufficient', trendKgPerWeek: null, plannedKgPerWeek: planned, suggestKcalDelta: null, message: msg });
  if (inWin.length < 4) return insufficient(`Poucas pesagens nas últimas ${window} dias (${inWin.length}). Pese 3 a 4 vezes por semana, sempre nas mesmas condições, para eu ler a tendência.`);

  const full = first ? addDays(first, 6) : start;
  const smoothed = movingAverage(p.weights, 7).filter((m) => m.date >= start && m.date <= p.today && m.date >= full && m.n >= 2);
  if (smoothed.length < 3 || daysBetween(smoothed[0].date, smoothed[smoothed.length - 1].date) < 7) {
    return insufficient('As pesagens ainda cobrem pouco tempo para uma tendência estável. Continue registrando por mais alguns dias.');
  }
  const slope = slopePerDay(smoothed.map((m) => ({ date: m.date, value: m.avg })));
  if (slope == null) return insufficient('Não foi possível calcular a tendência de peso.');
  const trend = slope * 7;
  const loss = -trend;

  if (planned < 0) {
    const gainPlanned = -planned;
    const gain = trend;
    const mk = (level: TrendLevel, suggestKcalDelta: number | null, message: string): TrendAdvice => ({ level, trendKgPerWeek: trend, plannedKgPerWeek: planned, suggestKcalDelta, message });
    if (gain < -0.1) {
      const up = Math.min(300, Math.max(100, Math.round(((gainPlanned - gain) * KCAL_PER_KG) / 7 / 50) * 50));
      return mk('losing', up, `O peso está caindo (${f(gain)} kg/sem) durante o ganho de massa. Confira se o diário está completo; se a queda se mantiver por 2 semanas, suba ~${up} kcal/dia.`);
    }
    if (gain > gainPlanned * 1.5 || (gain / p.weightKg) * 100 > 0.5) {
      const down = Math.min(300, Math.max(50, Math.round(((gain - gainPlanned) * KCAL_PER_KG) / 7 / 50) * 50));
      return mk('fast', -down, `Você está ganhando ${f(gain)} kg/sem, mais rápido que o planejado (${f(gainPlanned)}). Acima de ~0,5% do peso por semana a maior parte tende a ser gordura: considere reduzir ~${down} kcal/dia.`);
    }
    if (gain < gainPlanned * 0.5) {
      const up = Math.min(250, Math.max(50, Math.round(((gainPlanned - gain) * KCAL_PER_KG) / 7 / 50) * 50));
      return mk('slow', up, `O ganho está em ${f(gain)} kg/sem, abaixo do planejado (${f(gainPlanned)}). Se o diário está completo e isso se mantiver por 2 semanas, suba ~${up} kcal/dia.`);
    }
    return mk('on-track', null, `Dentro do esperado: ${f(gain)} kg/sem de ganho para um planejado de ${f(gainPlanned)}. Mantenha.`);
  }
  if (planned === 0) {
    if (Math.abs(trend) <= 0.15) return { level: 'maintaining', trendKgPerWeek: trend, plannedKgPerWeek: planned, suggestKcalDelta: null, message: `Peso estável (${f(trend)} kg/sem), como planejado.` };
    return { level: trend > 0 ? 'gaining' : 'fast', trendKgPerWeek: trend, plannedKgPerWeek: planned, suggestKcalDelta: null, message: `A tendência é de ${f(trend)} kg/sem, diferente de manter o peso.` };
  }
  if (trend > 0.1) {
    return { level: 'gaining', trendKgPerWeek: trend, plannedKgPerWeek: planned, suggestKcalDelta: null, message: `O peso está subindo (+${f(trend)} kg/sem). Antes de cortar calorias, confira se o diário está completo e se o fator base de rotina não está alto demais.` };
  }
  if (loss > planned * 1.5 || (loss / p.weightKg) * 100 > 1) {
    const up = Math.min(300, Math.round(((loss - planned) * KCAL_PER_KG) / 7 / 50) * 50);
    return { level: 'fast', trendKgPerWeek: trend, plannedKgPerWeek: planned, suggestKcalDelta: up > 0 ? up : null, message: `Você está perdendo ${f(loss)} kg/sem, mais rápido que o planejado (${f(planned)}). Ritmo alto aumenta o risco de perder massa magra: considere subir ~${up} kcal/dia.` };
  }
  if (loss < planned * 0.5) {
    const down = Math.min(250, Math.max(50, Math.round(((planned - loss) * KCAL_PER_KG) / 7 / 50) * 50));
    return { level: 'slow', trendKgPerWeek: trend, plannedKgPerWeek: planned, suggestKcalDelta: -down, message: `A tendência é de ${f(loss)} kg/sem de perda, abaixo do planejado (${f(planned)}). Se o diário está completo e isso se mantiver por 2 semanas, reduza ~${down} kcal/dia ou aumente o gasto.` };
  }
  return { level: 'on-track', trendKgPerWeek: trend, plannedKgPerWeek: planned, suggestKcalDelta: null, message: `Dentro do esperado: ${f(loss)} kg/sem de perda para um planejado de ${f(planned)}. Mantenha.` };
}
