import { KCAL_PER_KG } from './energy';
import type { Goal } from './goal';

export interface PaceResult {
  /** kcal/dia de déficit (positivo = déficit; negativo = superávit no ganho de massa). */
  deficit: number;
  /** meta de kcal/dia = gasto − déficit (= gasto + superávit no ganho). */
  target: number;
  /** perda semanal esperada em kg (negativa = ganho). */
  weeklyKg: number;
}

/** Converte ritmo (% do peso por semana) em déficit diário e meta calórica. */
export function calorieTarget(p: { tdee: number; weightKg: number; weeklyPacePct: number }): PaceResult {
  const weeklyKg = (p.weightKg * p.weeklyPacePct) / 100;
  const deficit = (weeklyKg * KCAL_PER_KG) / 7;
  return { deficit, target: p.tdee - deficit, weeklyKg };
}

export interface MacroTargets {
  proteinG: number;
  fatG: number;
  carbG: number;
  proteinKcal: number;
  fatKcal: number;
  carbKcal: number;
  /** true se proteína + gordura-piso já passam da meta calórica (carbo zerado). */
  overBudget: boolean;
}

/** Proteína em g/kg, gordura com piso em g/kg, carboidrato = resto. */
export function macroTargets(p: {
  kcal: number;
  weightKg: number;
  proteinPerKg: number;
  fatFloorPerKg: number;
}): MacroTargets {
  const proteinG = p.proteinPerKg * p.weightKg;
  const fatG = p.fatFloorPerKg * p.weightKg;
  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  const rest = p.kcal - proteinKcal - fatKcal;
  const overBudget = rest < 0;
  const carbKcal = Math.max(0, rest);
  return {
    proteinG,
    fatG,
    carbG: carbKcal / 4,
    proteinKcal,
    fatKcal,
    carbKcal,
    overBudget,
  };
}

export type PaceLevel = 'conservative' | 'moderate' | 'aggressive' | 'too-aggressive';

export interface PaceAssessment {
  level: PaceLevel;
  label: string;
}

/** Faixas de ritmo semanal em % do peso corporal. */
export const PACE_BANDS = {
  conservative: { min: 0.25, max: 0.5 },
  moderate: { min: 0.5, max: 0.75 },
  aggressive: { min: 0.75, max: 1 },
} as const;

/** Ganho: acima de ~0,5% do peso por semana a maior parte vira gordura. */
export const BULK_BANDS = { lean: 0.25, moderate: 0.4, aggressive: 0.5 } as const;

export function assessPace(weeklyPacePct: number, goal: Goal = 'cut'): PaceAssessment {
  if (goal === 'maintain') return { level: 'conservative', label: 'Manutenção' };
  if (goal === 'bulk') {
    if (weeklyPacePct <= 0) return { level: 'conservative', label: 'Sem ganho planejado' };
    if (weeklyPacePct <= BULK_BANDS.lean) return { level: 'conservative', label: 'Conservador (lean bulk)' };
    if (weeklyPacePct <= BULK_BANDS.moderate) return { level: 'moderate', label: 'Moderado' };
    if (weeklyPacePct <= BULK_BANDS.aggressive) return { level: 'aggressive', label: 'Agressivo' };
    return { level: 'too-aggressive', label: 'Agressivo demais' };
  }
  if (weeklyPacePct <= 0) return { level: 'conservative', label: 'Sem perda planejada' };
  if (weeklyPacePct <= PACE_BANDS.conservative.max) return { level: 'conservative', label: 'Conservador' };
  if (weeklyPacePct <= PACE_BANDS.moderate.max) return { level: 'moderate', label: 'Moderado' };
  if (weeklyPacePct <= PACE_BANDS.aggressive.max) return { level: 'aggressive', label: 'Agressivo' };
  return { level: 'too-aggressive', label: 'Agressivo demais' };
}

export type DietStatus = 'deficit' | 'maintenance' | 'surplus';

export interface DietComparison {
  /** dieta − gasto (kcal/dia); negativo = déficit. */
  diff: number;
  status: DietStatus;
  /** variação semanal esperada em kg (negativa = perda). */
  weeklyKg: number;
  /** variação semanal esperada em % do peso. */
  weeklyPct: number;
}

/** Compara o total da dieta com o gasto total. Manutenção = dentro de ±5% do gasto. */
export function compareDiet(p: { dietKcal: number; tdee: number; weightKg: number }): DietComparison {
  const diff = p.dietKcal - p.tdee;
  const band = p.tdee * 0.05;
  const status: DietStatus = Math.abs(diff) <= band ? 'maintenance' : diff < 0 ? 'deficit' : 'surplus';
  const weeklyKg = (diff * 7) / KCAL_PER_KG;
  return { diff, status, weeklyKg, weeklyPct: (weeklyKg / p.weightKg) * 100 };
}
