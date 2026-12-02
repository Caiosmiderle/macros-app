import { macrosFor, sumMacros, ZERO_MACROS, type Macros, type Per100g } from './nutrition';

export interface DiaryEntryLike {
  mealId: string;
  grams: number;
  per100g: Per100g;
}

export const entryMacros = (e: DiaryEntryLike): Macros => macrosFor(e.per100g, e.grams);

export function totalsByMeal(entries: DiaryEntryLike[]): Map<string, Macros> {
  const groups = new Map<string, Macros[]>();
  for (const e of entries) {
    const list = groups.get(e.mealId) ?? [];
    list.push(entryMacros(e));
    groups.set(e.mealId, list);
  }
  return new Map([...groups].map(([k, v]) => [k, sumMacros(v)]));
}

export function dayTotals(entries: DiaryEntryLike[]): Macros {
  return entries.length ? sumMacros(entries.map(entryMacros)) : { ...ZERO_MACROS, missing: [] };
}

export interface Remaining {
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
}

/** Restante = meta − consumido (negativo = passou da meta). */
export function remaining(
  target: { kcal: number; proteinG: number; carbG: number; fatG: number },
  eaten: Macros,
): Remaining {
  return {
    kcal: target.kcal - eaten.kcal,
    proteinG: target.proteinG - eaten.proteinG,
    carbG: target.carbG - eaten.carbG,
    fatG: target.fatG - eaten.fatG,
  };
}
