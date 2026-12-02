import type { ProposalPayload } from '../../db/schemas';
import type { Swappable } from '../../plan/substitution';

/** Troca um item dentro de uma proposta de opção (antes de aprovar). Outros tipos de proposta não mudam. */
export function replaceItemInPayload(payload: ProposalPayload, itemId: string, swapped: Swappable): ProposalPayload {
  if (payload.kind !== 'option') return payload;
  return {
    ...payload,
    items: payload.items.map((i) =>
      i.id !== itemId ? i : { ...i, name: swapped.name, matchedName: swapped.name, key: swapped.key, per100g: swapped.per100g, grams: swapped.grams, unit: swapped.unit, qty: swapped.qty, subs: swapped.subs ?? null },
    ),
  };
}
