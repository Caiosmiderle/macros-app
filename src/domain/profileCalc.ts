import type { BodyComp, Profile, Workout } from '../db/schemas';
import type { ISODate } from './dates';
import {
  avgDailyNetTraining,
  pickBasal,
  totalExpenditure,
  type BasalResult,
  type TotalExpenditure,
  type TrainingAverage,
} from './energy';
import {
  assessPace,
  calorieTarget,
  compareDiet,
  macroTargets,
  type DietComparison,
  type MacroTargets,
  type PaceAssessment,
  type PaceResult,
} from './macros';

export interface ProfileCalc {
  basal: BasalResult;
  training: TrainingAverage;
  expenditure: TotalExpenditure;
  pace: PaceResult;
  paceAssessment: PaceAssessment;
  macros: MacroTargets;
  /** Comparação com a dieta atual (null se não informada). */
  diet: DietComparison | null;
  warnings: string[];
}

/** Todo o cálculo do perfil, determinístico e sem efeitos colaterais. */
export function computeProfile(input: {
  profile: Profile;
  bodyComps: Pick<BodyComp, 'date' | 'weightKg' | 'bodyFatPct'>[];
  workouts: Pick<Workout, 'date' | 'durationMin' | 'kcalBand' | 'distanceKm'>[];
  today: ISODate;
}): ProfileCalc {
  const { profile: p, today } = input;
  const basal = pickBasal(
    { sex: p.sex, weightKg: p.weightKg, heightCm: p.heightCm, age: p.age },
    input.bodyComps,
    today,
  );
  const training = avgDailyNetTraining(input.workouts, {
    today,
    windowDays: p.trainingWindowDays,
    weightKg: p.weightKg,
    bmr: basal.bmr,
  });
  const expenditure = totalExpenditure({
    bmr: basal.bmr,
    baseFactor: p.baseFactor,
    avgNetTrainingPerDay: training.avgPerDay,
    trainingDiscount: p.trainingDiscount,
  });
  const pace = calorieTarget({ tdee: expenditure.total, weightKg: p.weightKg, weeklyPacePct: p.weeklyPacePct });
  const paceAssessment = assessPace(p.weeklyPacePct);
  const macros = macroTargets({
    kcal: pace.target,
    weightKg: p.weightKg,
    proteinPerKg: p.proteinPerKg,
    fatFloorPerKg: p.fatFloorPerKg,
  });
  const diet =
    p.currentDietKcal != null && p.currentDietKcal > 0
      ? compareDiet({ dietKcal: p.currentDietKcal, tdee: expenditure.total, weightKg: p.weightKg })
      : null;

  const warnings: string[] = [];
  if (basal.warning) warnings.push(basal.warning);
  if (training.warning) warnings.push(training.warning);
  if (paceAssessment.level === 'too-aggressive') {
    warnings.push('Ritmo acima de 1% do peso por semana: risco alto de perder massa magra. Considere reduzir.');
  } else if (paceAssessment.level === 'aggressive') {
    warnings.push('Ritmo agressivo (acima de 0,75% por semana): só vale por períodos curtos e com treino de força.');
  }
  if (pace.target < basal.bmr) {
    warnings.push('A meta calórica ficou abaixo do seu basal. Revise o ritmo ou o fator base.');
  }
  if (macros.overBudget) {
    warnings.push('Proteína e gordura mínimas já passam da meta calórica: o carboidrato ficou zerado.');
  }
  return { basal, training, expenditure, pace, paceAssessment, macros, diet, warnings };
}
