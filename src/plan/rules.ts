import type { DayItem, PlanAlt, PlanRule } from '../db/schemas';

/**
 * Aplica uma regra da nutricionista (ex.: "sem feijão, adicione X") a uma lista de itens do dia.
 * Remove os itens citados e soma a escolha feita; se o alimento já existe, soma as gramas.
 */
export function applyRule(items: DayItem[], rule: PlanRule, choiceIndex: number): DayItem[] {
  const choice = rule.addChoices[choiceIndex];
  const kept = items.filter((i) => !rule.removeItemIds.includes(i.itemId));
  if (!choice) return kept;
  const out = [...kept];
  for (const add of choice.items) {
    const idx = add.key ? out.findIndex((i) => i.key === add.key && !i.free) : -1;
    if (idx >= 0 && out[idx].grams != null) {
      out[idx] = { ...out[idx], grams: (out[idx].grams as number) + add.grams, qty: out[idx].qty ? `${out[idx].qty} + ${add.grams} g` : null };
    } else {
      out.push(altToDayItem(add, `rule:${rule.id}:${out.length}`));
    }
  }
  return out;
}

export function altToDayItem(a: PlanAlt, itemId: string): DayItem {
  return { itemId, name: a.matchedName ?? a.name, key: a.key, per100g: a.per100g, grams: a.grams, unit: a.unit, qty: a.qty, free: false, extra: true };
}
