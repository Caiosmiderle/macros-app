import type { DayItem } from '../db/schemas';

/** Limites do ajuste: nunca mais que metade a menos nem 50% a mais de comida numa refeição. */
export const MIN_FACTOR = 0.5;
export const MAX_FACTOR = 1.5;

export type MealStatus = 'eaten' | 'skipped' | 'pending';

export interface Redistribution {
  /** Multiplicador das quantidades das refeições que ainda não aconteceram (1 = como no plano). */
  factor: number;
  /** Kcal da dieta do dia (soma das refeições como no plano). */
  budget: number;
  /** Kcal já registradas no dia (plano + fora do plano). */
  consumed: number;
  /** Kcal (no plano) das refeições que ainda faltam. */
  pendingKcal: number;
  pendingMeals: number;
  skippedMeals: number;
  /** Kcal que o limite do fator não deixou distribuir: positivo = sobrou, negativo = passou. */
  leftover: number;
}

export interface MealInput {
  /** Kcal da refeição no plano (entra na dieta do dia). */
  baseKcal: number;
  status: MealStatus;
  /** Das pendentes: kcal dos itens que podem ser escalados (padrão = baseKcal). Fora dela ficam os itens com quantidade fixa e os "não comi". */
  scalableKcal?: number;
  /** Das pendentes: kcal dos itens com quantidade fixada à mão (já decididos). */
  fixedKcal?: number;
}

/**
 * Redistribui o que falta da dieta do dia entre as refeições pendentes, de forma proporcional.
 * Cálculo determinístico: fator = (dieta − já comido − itens fixados) / (kcal escaláveis das pendentes), limitado a 0,5–1,5.
 * Refeições puladas e extras (fora do plano) entram na conta só pelo que já foi comido.
 */
export function redistribute(meals: MealInput[], consumedKcal: number): Redistribution {
  const budget = meals.reduce((s, m) => s + m.baseKcal, 0);
  const pending = meals.filter((m) => m.status === 'pending');
  const pendingKcal = pending.reduce((s, m) => s + (m.scalableKcal ?? m.baseKcal), 0);
  const fixedKcal = pending.reduce((s, m) => s + (m.fixedKcal ?? 0), 0);
  const skippedMeals = meals.filter((m) => m.status === 'skipped').length;
  const base = { budget, consumed: consumedKcal, pendingKcal, pendingMeals: pending.length, skippedMeals };
  if (pendingKcal <= 0) return { ...base, factor: 1, leftover: 0 };
  const room = budget - consumedKcal - fixedKcal;
  const factor = Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, room / pendingKcal));
  return { ...base, factor, leftover: room - factor * pendingKcal };
}

/** Escala as quantidades do dia (arredonda para 1 g). "À vontade", "não comi" e quantidades fixas não mudam; o texto de medida caseira deixa de valer. */
export function scaleDayItems(items: DayItem[], factor: number): DayItem[] {
  if (factor === 1) return items;
  return items.map((i) => (i.free || i.grams == null || i.skipped || i.fixed ? i : { ...i, grams: Math.max(1, Math.round(i.grams * factor)), qty: null }));
}

/**
 * Operação inversa para gravar ajustes feitos na tela (já escalada) de volta na base do plano.
 * - Item que o usuário não mexeu volta idêntico à base (só trocando o "não comi" se for o caso).
 * - Quantidade digitada à mão ou item novo (regra) fica como está e vira "fixo": a redistribuição não mexe mais nele.
 */
export function unscaleDayItems(displayed: DayItem[], base: DayItem[], factor: number): DayItem[] {
  const byId = new Map(base.map((b) => [b.itemId, b]));
  return displayed.map((d) => {
    if (d.free || d.grams == null) return d;
    const b = byId.get(d.itemId);
    if (b && !b.free && b.grams != null && b.name === d.name && b.key === d.key) {
      const shown = factor === 1 || b.skipped || b.fixed ? b.grams : Math.max(1, Math.round(b.grams * factor));
      if (shown === d.grams) return !!d.skipped === !!b.skipped ? b : { ...b, skipped: d.skipped };
    }
    return { ...d, fixed: true, qty: null };
  });
}
