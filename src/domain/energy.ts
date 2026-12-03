import { daysBetween, type ISODate } from './dates';

/** ~7700 kcal por kg de massa corporal (conversão usada em todo o app). */
export const KCAL_PER_KG = 7700;
/** Katch-McArdle só entra com medição de % de gordura de no máximo 30 dias. */
export const BODY_COMP_MAX_AGE_DAYS = 30;
/** Desconto padrão pela imprecisão de pulseira. */
export const DEFAULT_TRAINING_DISCOUNT = 0.75;

export type Sex = 'M' | 'F';

export interface BodyInputs {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
}

/** Mifflin-St Jeor (kcal/dia). */
export function mifflinStJeor({ sex, weightKg, heightCm, age }: BodyInputs): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'M' ? 5 : -161);
}

/** Katch-McArdle (kcal/dia) a partir da massa magra em kg. */
export function katchMcArdle(leanMassKg: number): number {
  return 370 + 21.6 * leanMassKg;
}

export interface BodyCompPoint {
  date: ISODate;
  weightKg: number;
  bodyFatPct: number | null;
  atypical?: boolean;
}

export interface BasalResult {
  method: 'katch-mcardle' | 'mifflin-st-jeor';
  bmr: number;
  /** Mensagem pt-BR de aviso quando o método não é o ideal. */
  warning: string | null;
  leanMassKg: number | null;
  bodyFatPct: number | null;
  /** Idade em dias da medição considerada (ou null). */
  measurementAgeDays: number | null;
}

/**
 * Escolhe o basal: Katch-McArdle se existir medição de % de gordura com menos de
 * 30 dias; senão Mifflin-St Jeor com o peso atual e aviso.
 */
export function pickBasal(input: BodyInputs, bodyComps: BodyCompPoint[], today: ISODate): BasalResult {
  const usable = bodyComps
    .filter((m) => !m.atypical && m.bodyFatPct != null && m.bodyFatPct > 0 && m.bodyFatPct < 70)
    .map((m) => ({ m, age: daysBetween(m.date, today) }))
    .filter((x) => x.age >= 0)
    .sort((a, b) => a.age - b.age);

  const recent = usable.find((x) => x.age < BODY_COMP_MAX_AGE_DAYS);
  if (recent) {
    const lean = recent.m.weightKg * (1 - (recent.m.bodyFatPct as number) / 100);
    return {
      method: 'katch-mcardle',
      bmr: katchMcArdle(lean),
      warning: null,
      leanMassKg: lean,
      bodyFatPct: recent.m.bodyFatPct,
      measurementAgeDays: recent.age,
    };
  }
  return {
    method: 'mifflin-st-jeor',
    bmr: mifflinStJeor(input),
    warning: 'Sem composição corporal recente (menos de 30 dias): usando Mifflin-St Jeor com o peso atual.',
    leanMassKg: null,
    bodyFatPct: null,
    measurementAgeDays: usable[0]?.age ?? null,
  };
}

export interface WorkoutLike {
  date: ISODate;
  durationMin: number;
  /** kcal da pulseira (inclui o basal do período). */
  kcalBand: number | null;
  distanceKm: number | null;
}

/**
 * Gasto líquido de um treino (kcal acima do basal).
 * - Com kcal da pulseira: kcal − basal por minuto × duração.
 * - Sem kcal e com distância (corrida/esteira): ~1 kcal/kg/km (já é custo líquido).
 * - Sem nenhum dos dois: null (será preenchido pela média).
 */
export function workoutNetKcal(w: WorkoutLike, weightKg: number, bmr: number): number | null {
  if (w.kcalBand != null) {
    return Math.max(0, w.kcalBand - (bmr / 1440) * w.durationMin);
  }
  if (w.distanceKm != null && w.distanceKm > 0) {
    return weightKg * w.distanceKm * 1.0;
  }
  return null;
}

export interface TrainingAverage {
  avgPerDay: number;
  sessionsInWindow: number;
  /** Sessões com número estimável (pulseira ou distância). */
  sessionsWithData: number;
  /** Sessões sem número, preenchidas com a média das demais. */
  sessionsFilled: number;
  meanNetPerSession: number;
  windowDays: number;
  warning: string | null;
}

/** Média diária de gasto líquido de treino na janela de `windowDays` dias terminando em `today`. */
export function avgDailyNetTraining(
  workouts: WorkoutLike[],
  opts: { today: ISODate; windowDays: number; weightKg: number; bmr: number },
): TrainingAverage {
  const { today, windowDays, weightKg, bmr } = opts;
  const inWindow = workouts.filter((w) => {
    const age = daysBetween(w.date, today);
    return age >= 0 && age < windowDays;
  });
  const nets = inWindow.map((w) => workoutNetKcal(w, weightKg, bmr));
  const known = nets.filter((n): n is number => n != null);
  const mean = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 0;
  const filled = nets.length - known.length;
  const total = known.reduce((a, b) => a + b, 0) + filled * mean;

  let warning: string | null = null;
  if (inWindow.length === 0) warning = 'Nenhum treino registrado na janela: gasto de treino considerado zero.';
  else if (known.length === 0) warning = 'Nenhum treino com kcal ou distância: gasto de treino considerado zero.';
  else if (filled > 0) warning = `${filled} treino(s) sem kcal assumidos como a média dos demais.`;

  return {
    avgPerDay: total / windowDays,
    sessionsInWindow: inWindow.length,
    sessionsWithData: known.length,
    sessionsFilled: filled,
    meanNetPerSession: mean,
    windowDays,
    warning,
  };
}

export interface TotalExpenditure {
  routine: number;
  training: number;
  total: number;
}

/** Gasto total = basal × fator base de rotina + média de treino líquido × desconto. */
export function totalExpenditure(p: {
  bmr: number;
  baseFactor: number;
  avgNetTrainingPerDay: number;
  trainingDiscount?: number;
}): TotalExpenditure {
  const discount = p.trainingDiscount ?? DEFAULT_TRAINING_DISCOUNT;
  const routine = p.bmr * p.baseFactor;
  const training = p.avgNetTrainingPerDay * discount;
  return { routine, training, total: routine + training };
}
