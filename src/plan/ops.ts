import type { Plan, PlanItem, PlanMeal, PlanOption } from '../db/schemas';
import type { Meal } from '../db/schemas';
import { itemsTotals } from './totals';
import { defaultOption } from './totals';

/** Operações puras de edição do plano (o construtor e, depois, o agente usam as mesmas). */

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;

export function emptyOption(label: string): PlanOption {
  return { id: uid('o'), label, pdf: null, items: [] };
}

export function emptyMeal(name: string, time: string): PlanMeal {
  const o = emptyOption('Opção 1');
  return { id: uid('m'), name, time, note: null, defaultOptionId: o.id, rules: [], options: [o] };
}

/** Plano em branco com as refeições dadas (uma opção vazia em cada). */
export function createEmptyPlan(name: string, meals: Pick<Meal, 'id' | 'name' | 'time'>[], now = new Date()): Plan {
  return {
    name: name.trim() || 'Meu plano',
    prescribedOn: null,
    createdAt: now.toISOString(),
    meals: meals.map((m) => {
      const o = emptyOption('Opção 1');
      return { id: m.id, name: m.name, time: m.time, note: null, defaultOptionId: o.id, rules: [], options: [o] };
    }),
  };
}

const mapMeal = (plan: Plan, mealId: string, fn: (m: PlanMeal) => PlanMeal): Plan => ({ ...plan, meals: plan.meals.map((m) => (m.id === mealId ? fn(m) : m)) });

export function addMeal(plan: Plan, name: string, time: string): Plan {
  return { ...plan, meals: [...plan.meals, emptyMeal(name, time)].sort((a, b) => a.time.localeCompare(b.time)) };
}

export function updateMeal(plan: Plan, mealId: string, patch: Partial<Pick<PlanMeal, 'name' | 'time' | 'note'>>): Plan {
  return { ...mapMeal(plan, mealId, (m) => ({ ...m, ...patch })), meals: mapMeal(plan, mealId, (m) => ({ ...m, ...patch })).meals.sort((a, b) => a.time.localeCompare(b.time)) };
}

/** Não permite ficar sem refeições. */
export function removeMeal(plan: Plan, mealId: string): Plan {
  if (plan.meals.length <= 1) return plan;
  return { ...plan, meals: plan.meals.filter((m) => m.id !== mealId) };
}

export function addOption(plan: Plan, mealId: string, from?: string): { plan: Plan; optionId: string } {
  let newId = '';
  const next = mapMeal(plan, mealId, (m) => {
    const src = from ? m.options.find((o) => o.id === from) : undefined;
    const label = `Opção ${m.options.length + 1}`;
    const o: PlanOption = src
      ? { ...structuredClone(src), id: uid('o'), label, pdf: null, items: src.items.map((i) => ({ ...structuredClone(i), id: uid('i') })) }
      : emptyOption(label);
    newId = o.id;
    return { ...m, options: [...m.options, o] };
  });
  return { plan: next, optionId: newId };
}

export function renameOption(plan: Plan, mealId: string, optionId: string, label: string): Plan {
  return mapMeal(plan, mealId, (m) => ({ ...m, options: m.options.map((o) => (o.id === optionId ? { ...o, label: label.trim() || o.label } : o)) }));
}

/** Não permite ficar sem opções; se a padrão for removida, a primeira vira padrão. */
export function removeOption(plan: Plan, mealId: string, optionId: string): Plan {
  return mapMeal(plan, mealId, (m) => {
    if (m.options.length <= 1) return m;
    const options = m.options.filter((o) => o.id !== optionId);
    return { ...m, options, defaultOptionId: m.defaultOptionId === optionId ? options[0].id : m.defaultOptionId };
  });
}

export function addItem(plan: Plan, mealId: string, optionId: string, item: PlanItem): Plan {
  return mapMeal(plan, mealId, (m) => ({ ...m, options: m.options.map((o) => (o.id === optionId ? { ...o, items: [...o.items, item] } : o)) }));
}

/** Move `index` por `delta` posições dentro da lista (limitado às pontas). Devolve a mesma lista se nada muda. */
export function moveInList<T>(list: T[], index: number, delta: number): T[] {
  const to = Math.max(0, Math.min(list.length - 1, index + delta));
  if (index < 0 || index >= list.length || to === index) return list;
  const out = list.slice();
  const [x] = out.splice(index, 1);
  out.splice(to, 0, x);
  return out;
}

/** Reordena um item dentro da opção (a ordem só muda a leitura; totais não mudam). */
export function moveItem(plan: Plan, mealId: string, optionId: string, itemId: string, delta: number): Plan {
  return mapMeal(plan, mealId, (m) => ({
    ...m,
    options: m.options.map((o) => (o.id === optionId ? { ...o, items: moveInList(o.items, o.items.findIndex((i) => i.id === itemId), delta) } : o)),
  }));
}

/** Reordena uma opção dentro da refeição. A opção padrão é guardada por id, então continua a mesma. */
export function moveOption(plan: Plan, mealId: string, optionId: string, delta: number): Plan {
  return mapMeal(plan, mealId, (m) => ({ ...m, options: moveInList(m.options, m.options.findIndex((o) => o.id === optionId), delta) }));
}

const round = (g: number) => (g < 20 ? Math.round(g) : Math.round(g / 5) * 5);

export interface FitResult {
  plan: Plan;
  /** Fator aplicado às quantidades (1 = nada mudou). */
  factor: number;
  before: number;
  after: number;
}

/**
 * Escala as quantidades de TODOS os itens (combinação padrão) por um fator único para o total de kcal
 * chegar na meta. Itens "à vontade" não mudam. Quantidades arredondadas (5 g; 1 g abaixo de 20 g):
 * o resultado pode ficar poucos kcal fora da meta, e isso é informado.
 */
export function fitToKcal(plan: Plan, targetKcal: number): FitResult {
  const defaults = plan.meals.map((m) => defaultOption(m));
  const before = defaults.reduce((s, o) => s + itemsTotals(o.items).kcal, 0);
  if (before <= 0 || targetKcal <= 0) return { plan, factor: 1, before, after: before };
  const factor = targetKcal / before;
  const ids = new Set(defaults.map((o) => o.id));
  const scaled: Plan = {
    ...plan,
    meals: plan.meals.map((m) => ({
      ...m,
      options: m.options.map((o) =>
        !ids.has(o.id) ? o : { ...o, pdf: null, items: o.items.map((i) => (i.free || i.grams == null ? i : { ...i, grams: Math.max(1, round(i.grams * factor)), qty: null })) },
      ),
    })),
  };
  const after = scaled.meals.reduce((s, m) => s + itemsTotals(defaultOption(m).items).kcal, 0);
  return { plan: scaled, factor, before, after };
}

/** Multiplica as quantidades (g) dos itens por um fator, com o mesmo arredondamento do fitToKcal. "À vontade" não muda. */
export function scaleItems(items: PlanItem[], factor: number): PlanItem[] {
  return items.map((i) => (i.free || i.grams == null ? i : { ...i, grams: Math.max(1, round(i.grams * factor)), qty: null }));
}

/**
 * Em cada refeição, ajusta as opções alternativas para ficarem com as kcal da opção padrão (que é a primeira).
 * Assim trocar de opção no dia não muda o total do dia. Devolve o plano e, por opção, o fator aplicado.
 */
export function balanceOptions(plan: Plan): { plan: Plan; factors: { mealId: string; optionId: string; factor: number }[] } {
  const factors: { mealId: string; optionId: string; factor: number }[] = [];
  const meals = plan.meals.map((m) => {
    const def = defaultOption(m);
    const target = itemsTotals(def.items).kcal;
    return {
      ...m,
      options: m.options.map((o) => {
        if (o.id === def.id || target <= 0) return o;
        const k = itemsTotals(o.items).kcal;
        if (k <= 0) return o;
        const factor = target / k;
        factors.push({ mealId: m.id, optionId: o.id, factor });
        return { ...o, items: scaleItems(o.items, factor) };
      }),
    };
  });
  return { plan: { ...plan, meals }, factors };
}

export interface DraftMeal {
  name: string;
  time: string;
  note?: string | null;
  /** A primeira opção vira a padrão. */
  options: { label: string; items: PlanItem[] }[];
}

/** Monta um plano completo a partir do rascunho do agente (ids novos; refeições ordenadas por horário). */
export function planFromDraft(name: string, meals: DraftMeal[], now = new Date()): Plan {
  const ordered = [...meals].sort((a, b) => a.time.localeCompare(b.time));
  return {
    name: name.trim() || 'Meu plano',
    prescribedOn: null,
    createdAt: now.toISOString(),
    meals: ordered.map((m) => {
      const options = m.options.map((o, i) => ({ id: uid('o'), label: o.label.trim() || `Opção ${i + 1}`, pdf: null, items: o.items.map((it) => ({ ...it, id: uid('i') })) }));
      return { id: uid('m'), name: m.name, time: m.time, note: m.note ?? null, defaultOptionId: options[0].id, rules: [], options };
    }),
  };
}
