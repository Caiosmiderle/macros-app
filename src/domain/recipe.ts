import { macrosFor, type Per100g } from './nutrition';

export interface RecipeItem {
  grams: number;
  per100g: Per100g;
}

export interface RecipeTotals {
  totalGrams: number;
  /** Valores por 100 g da receita pronta (null = algum ingrediente sem dado). */
  per100g: Per100g;
  gramsPerServing: number;
}

const NUTRIENTS = ['k', 'p', 'f', 'c', 'fi', 'na'] as const;

/**
 * Receita vira um "alimento": soma os ingredientes e normaliza por 100 g.
 * Se algum ingrediente não tem dado de um nutriente, o resultado desse nutriente fica null
 * (sem dado), nunca um valor chutado.
 */
export function recipeTotals(items: RecipeItem[], servings: number): RecipeTotals {
  const totalGrams = items.reduce((s, i) => s + i.grams, 0);
  const sums = Object.fromEntries(NUTRIENTS.map((n) => [n, 0])) as Record<(typeof NUTRIENTS)[number], number>;
  const missing = new Set<string>();
  for (const it of items) {
    for (const n of NUTRIENTS) {
      const v = it.per100g[n];
      if (v == null) missing.add(n);
      else sums[n] += (v * it.grams) / 100;
    }
  }
  const per = (n: (typeof NUTRIENTS)[number]): number | null =>
    totalGrams <= 0 || missing.has(n) ? null : (sums[n] / totalGrams) * 100;
  return {
    totalGrams,
    per100g: { k: per('k'), p: per('p'), f: per('f'), c: per('c'), fi: per('fi'), na: per('na') },
    gramsPerServing: servings > 0 ? totalGrams / servings : totalGrams,
  };
}

/** Macros de uma porção da receita, útil para a pré-visualização. */
export function recipeServingMacros(items: RecipeItem[], servings: number) {
  const t = recipeTotals(items, servings);
  return macrosFor(t.per100g, t.gramsPerServing);
}
