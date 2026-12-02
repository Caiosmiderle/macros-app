import { db } from '../db/db';
import type { CustomFood, Recipe } from '../db/schemas';
import type { Measure } from '../domain/measures';
import { makeFoodKey, parseFoodKey } from '../domain/foodKey';
import type { Per100g } from '../domain/nutrition';
import { recipeTotals } from '../domain/recipe';
import { loadTaco, rankByTerms, type TacoFood } from './taco';

/** Alimento resolvido de qualquer fonte (TACO, cadastrado por rótulo ou receita). */
export interface FoodRef {
  key: string;
  name: string;
  per100g: Per100g;
  group: string;
  brand: string | null;
  measures: Measure[];
  source: 'taco' | 'custom' | 'recipe';
}

type HouseholdMap = Record<string, [string, number][]>;
let householdCache: Promise<HouseholdMap> | null = null;
export const loadHousehold = (): Promise<HouseholdMap> => (householdCache ??= import('./household.json').then((m) => m.default as unknown as HouseholdMap));

export function tacoToRef(f: TacoFood, household: HouseholdMap): FoodRef {
  return {
    key: makeFoodKey('taco', f.id),
    name: f.n,
    per100g: { k: f.k, p: f.p, f: f.f, c: f.c, fi: f.fi, na: f.na },
    group: f.g,
    brand: null,
    measures: (household[f.id] ?? []).map(([name, grams]) => ({ name, grams })),
    source: 'taco',
  };
}

export function customToRef(f: CustomFood): FoodRef {
  return {
    key: makeFoodKey('custom', f.id as number),
    name: f.name,
    per100g: { k: f.k, p: f.p, f: f.f, c: f.c, fi: f.fi ?? null, na: f.na ?? null },
    group: 'Cadastrado por você',
    brand: f.brand ?? null,
    measures: f.measures ?? [],
    source: 'custom',
  };
}

export function recipeToRef(r: Recipe): FoodRef {
  const t = recipeTotals(r.items, r.servings);
  const measures: Measure[] = [{ name: r.servings === 1 ? 'receita inteira' : 'porção', grams: Math.round(t.gramsPerServing * 10) / 10 }];
  if (r.servings !== 1) measures.push({ name: 'receita inteira', grams: Math.round(t.totalGrams * 10) / 10 });
  return { key: makeFoodKey('recipe', r.id as number), name: r.name, per100g: t.per100g, group: 'Receita', brand: null, measures, source: 'recipe' };
}

/** Busca unificada: cadastrados e receitas primeiro, depois a TACO. */
export async function searchAllFoods(query: string, limit = 40): Promise<FoodRef[]> {
  const [taco, household, customs, recipes] = await Promise.all([loadTaco(), loadHousehold(), db.customFoods.toArray(), db.recipes.toArray()]);
  const mine = [...customs.map(customToRef), ...recipes.map(recipeToRef)];
  const own = rankByTerms(mine, (f) => `${f.name} ${f.brand ?? ''}`, query, limit);
  const rest = rankByTerms(taco.foods, (f) => f.n, query, limit).map((f) => tacoToRef(f, household));
  return [...own, ...rest].slice(0, limit);
}

export async function getFood(key: string): Promise<FoodRef | null> {
  const p = parseFoodKey(key);
  if (!p) return null;
  if (p.source === 'taco') {
    const [taco, household] = await Promise.all([loadTaco(), loadHousehold()]);
    const f = taco.foods.find((x) => x.id === p.id);
    return f ? tacoToRef(f, household) : null;
  }
  if (p.source === 'custom') {
    const f = await db.customFoods.get(p.id);
    return f ? customToRef(f) : null;
  }
  const r = await db.recipes.get(p.id);
  return r ? recipeToRef(r) : null;
}
