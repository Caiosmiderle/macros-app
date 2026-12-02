import type { DayItem, Plan } from '../db/schemas';
import type { Swappable } from './substitution';

/** Troca o item do dia pelo resultado da substituição (mantém o itemId para regras e desfazer). */
export function replaceInDayItems(items: DayItem[], itemId: string, swapped: Swappable): DayItem[] {
  return items.map((i) => (i.itemId !== itemId ? i : { ...i, name: swapped.name, key: swapped.key, per100g: swapped.per100g, grams: swapped.grams, unit: swapped.unit, qty: swapped.qty, subs: swapped.subs ?? null }));
}

/** Troca permanente no plano (vale sempre que a refeição aparece). Remove o alerta da quantidade original. */
export function replaceInPlan(plan: Plan, mealId: string, optionId: string, itemId: string, swapped: Swappable): Plan {
  return {
    ...plan,
    meals: plan.meals.map((m) =>
      m.id !== mealId
        ? m
        : {
            ...m,
            options: m.options.map((o) =>
              o.id !== optionId
                ? o
                : {
                    ...o,
                    items: o.items.map((i) =>
                      i.id !== itemId ? i : { ...i, name: swapped.name, matchedName: swapped.name, key: swapped.key, per100g: swapped.per100g, grams: swapped.grams, unit: swapped.unit, qty: swapped.qty, subs: swapped.subs ?? null, alert: null },
                    ),
                  },
            ),
          },
    ),
  };
}
