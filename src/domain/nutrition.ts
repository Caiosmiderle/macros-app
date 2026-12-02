export interface Per100g {
  /** kcal por 100 g; null = sem dado. */
  k: number | null;
  p: number | null;
  f: number | null;
  c: number | null;
  fi: number | null;
  na: number | null;
}

export interface Macros {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbG: number;
  fiberG: number;
  sodiumMg: number;
  /** Nutrientes sem dado na base (tratados como 0 na soma, mas sinalizados). */
  missing: string[];
}

export const ZERO_MACROS: Macros = { kcal: 0, proteinG: 0, fatG: 0, carbG: 0, fiberG: 0, sodiumMg: 0, missing: [] };

/** Macros de uma quantidade em gramas (ou ml, tratado como g) a partir de valores por 100 g. */
export function macrosFor(food: Per100g, grams: number): Macros {
  const r = grams / 100;
  const missing: string[] = [];
  // Macro nulo na base costuma ser "zero não informado" (azeite: sem proteína nem carboidrato). Se as kcal
  // conhecidas já são explicadas pelos macros que existem (4P+4C+9G, ±10% ou 5 kcal), o nulo não é lacuna.
  const explained =
    food.k != null &&
    Math.abs(food.k - (4 * (food.p ?? 0) + 4 * (food.c ?? 0) + 9 * (food.f ?? 0))) <= Math.max(5, 0.1 * food.k);
  const val = (v: number | null, name: string) => {
    if (v == null) {
      if (!(explained && name !== 'kcal')) missing.push(name);
      return 0;
    }
    return v * r;
  };
  return {
    kcal: val(food.k, 'kcal'),
    proteinG: val(food.p, 'proteína'),
    fatG: val(food.f, 'gordura'),
    carbG: val(food.c, 'carboidrato'),
    fiberG: food.fi == null ? 0 : food.fi * r,
    sodiumMg: food.na == null ? 0 : food.na * r,
    missing,
  };
}

export function sumMacros(list: Macros[]): Macros {
  const out: Macros = { ...ZERO_MACROS, missing: [] };
  for (const m of list) {
    out.kcal += m.kcal;
    out.proteinG += m.proteinG;
    out.fatG += m.fatG;
    out.carbG += m.carbG;
    out.fiberG += m.fiberG;
    out.sodiumMg += m.sodiumMg;
    for (const x of m.missing) if (!out.missing.includes(x)) out.missing.push(x);
  }
  return out;
}

export function hasCoreMacros(food: Per100g): boolean {
  return food.k != null && food.p != null && food.f != null && food.c != null;
}

/**
 * Confere se as kcal do rótulo batem com os macros (4·P + 4·C + 9·G, ±20%).
 * Devolve null se bate (ou se faltam dados); senão, as kcal calculadas.
 */
export function macroKcalMismatch(v: { k: number; p: number; c: number; f: number }): number | null {
  const calc = 4 * v.p + 4 * v.c + 9 * v.f;
  if (v.k <= 0 && calc <= 0) return null;
  const base = Math.max(v.k, calc, 1);
  return Math.abs(calc - v.k) / base > 0.2 ? calc : null;
}
