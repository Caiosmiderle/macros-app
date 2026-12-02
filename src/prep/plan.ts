import type { Plan, PlanItem } from '../db/schemas';
import { addDays, type ISODate } from '../domain/dates';
import { defaultOption } from '../plan/totals';
import { aggregateDemand, type Aisle, type DemandInput, type DemandLine } from './purchase';
import type { ResolvedYield } from './yields';

export type Source = 'marmita' | 'fresco' | 'fora';
export interface SlotRef {
  date: ISODate;
  mealId: string;
  optionId: string;
}
export interface Eligible {
  mealId: string;
  optionId: string;
}

export const slotKey = (date: ISODate, mealId: string) => `${date}|${mealId}`;

export function datesFrom(start: ISODate, days: number): ISODate[] {
  return Array.from({ length: days }, (_, i) => addDays(start, i));
}

/** Sem escolha salva, uma refeição elegível é "marmita". */
export function slotSource(sources: Record<string, Source>, date: ISODate, mealId: string): Source {
  return sources[slotKey(date, mealId)] ?? 'marmita';
}

export function splitSlots(dates: ISODate[], eligible: Eligible[], sources: Record<string, Source>): Record<Source, SlotRef[]> {
  const out: Record<Source, SlotRef[]> = { marmita: [], fresco: [], fora: [] };
  for (const date of dates) for (const e of eligible) out[slotSource(sources, date, e.mealId)].push({ date, mealId: e.mealId, optionId: e.optionId });
  return out;
}

/** Remove os slots que já têm marmita pronta no estoque para aquele dia e refeição. */
export function uncoveredSlots(slots: SlotRef[], stock: { mealId: string; forDate: ISODate; status: string }[]): SlotRef[] {
  const covered = new Set(stock.filter((u) => u.status === 'pronta').map((u) => slotKey(u.forDate, u.mealId)));
  return slots.filter((s) => !covered.has(slotKey(s.date, s.mealId)));
}

/** Itens que vão ao pote ou ao prato (sem "à vontade" e sem quantidade zerada). */
export function optionItems(plan: Plan, mealId: string, optionId: string): PlanItem[] {
  const opt = plan.meals.find((m) => m.id === mealId)?.options.find((o) => o.id === optionId);
  return (opt?.items ?? []).filter((i) => !i.free && i.grams != null && i.grams > 0);
}

export type ItemResolver = (item: Pick<PlanItem, 'key' | 'name' | 'matchedName'>) => { yield: ResolvedYield; aisle: Aisle };

const keyOf = (i: PlanItem) => i.key ?? `item:${i.id}`;

export function demandInputs(slots: SlotRef[], plan: Plan, resolve: ItemResolver): DemandInput[] {
  const out: DemandInput[] = [];
  for (const s of slots) {
    for (const it of optionItems(plan, s.mealId, s.optionId)) {
      const r = resolve(it);
      out.push({ key: keyOf(it), name: it.name, servedG: it.grams as number, yield: r.yield, aisle: r.aisle });
    }
  }
  return out;
}

/** Refeições que NÃO são marmita: a opção padrão se repete em cada dia do período. */
export function freshDemandInputs(plan: Plan, dates: ISODate[], eligible: Eligible[], freshSlots: SlotRef[], resolve: ItemResolver): DemandInput[] {
  const eligibleMeals = new Set(eligible.map((e) => e.mealId));
  const out: DemandInput[] = [];
  for (const m of plan.meals) {
    if (eligibleMeals.has(m.id)) continue;
    const opt = defaultOption(m);
    for (let d = 0; d < dates.length; d++) out.push(...demandInputs([{ date: dates[d], mealId: m.id, optionId: opt.id }], plan, resolve));
  }
  out.push(...demandInputs(freshSlots, plan, resolve));
  return out;
}

export interface ShoppingDemand {
  /** Marmitas ainda por cozinhar no período. */
  marmitaSlots: SlotRef[];
  demand: DemandLine[];
}

/** Demanda de compras do período: marmitas por cozinhar (sem as do estoque) + refeições frescas. */
export function shoppingDemand(args: {
  plan: Plan;
  start: ISODate;
  days: number;
  eligible: Eligible[];
  sources: Record<string, Source>;
  stock: { mealId: string; forDate: ISODate; status: string }[];
  resolve: ItemResolver;
  wastePct: number;
}): ShoppingDemand {
  const dates = datesFrom(args.start, args.days);
  const slots = splitSlots(dates, args.eligible, args.sources);
  const toCook = uncoveredSlots(slots.marmita, args.stock);
  const inputs = [...demandInputs(toCook, args.plan, args.resolve), ...freshDemandInputs(args.plan, dates, args.eligible, slots.fresco, args.resolve)];
  return { marmitaSlots: toCook, demand: aggregateDemand(inputs, args.wastePct) };
}
