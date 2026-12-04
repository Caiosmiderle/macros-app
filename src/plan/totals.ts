import type { DayItem, Plan, PlanItem, PlanMeal, PlanOption } from '../db/schemas';
import { macrosFor, sumMacros, ZERO_MACROS, type Macros, type Per100g } from '../domain/nutrition';

export const NULL_PER100G: Per100g = { k: null, p: null, f: null, c: null, fi: null, na: null };

type Itemish = Pick<PlanItem | DayItem, 'per100g' | 'grams' | 'free'> & { skipped?: boolean };

/** Macros de um item do plano. "À vontade" e sem quantidade não entram na soma. */
export function itemMacros(it: Itemish): Macros {
  if (it.free || it.grams == null || it.skipped) return { ...ZERO_MACROS, missing: [] };
  return macrosFor(it.per100g ?? NULL_PER100G, it.grams);
}

export function itemsTotals(items: Itemish[]): Macros {
  return items.length ? sumMacros(items.map(itemMacros)) : { ...ZERO_MACROS, missing: [] };
}

export const optionTotals = (o: PlanOption): Macros => itemsTotals(o.items);

export function defaultOption(m: PlanMeal): PlanOption {
  return m.options.find((o) => o.id === m.defaultOptionId) ?? m.options[0];
}

/** Opção 1 de cada refeição (ou a padrão definida na refeição). */
export function defaultCombination(plan: Plan): Record<string, string> {
  return Object.fromEntries(plan.meals.map((m) => [m.id, defaultOption(m).id]));
}

/** Total do dia = soma da opção escolhida em cada refeição (uma única opção por refeição). */
export function dayTotalFor(plan: Plan, choice: Record<string, string> = defaultCombination(plan)): Macros {
  const parts = plan.meals.map((m) => {
    const opt = m.options.find((o) => o.id === choice[m.id]) ?? defaultOption(m);
    return optionTotals(opt);
  });
  return sumMacros(parts);
}

export function toDayItems(items: PlanItem[]): DayItem[] {
  return items.map((i) => ({ itemId: i.id, name: i.name, key: i.key, per100g: i.per100g, grams: i.grams, unit: i.unit, qty: i.qty, free: i.free, subs: i.subs }));
}
