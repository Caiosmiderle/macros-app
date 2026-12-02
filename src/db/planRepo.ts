import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import type { DayItem, DayMeal, Plan, PlanMeal } from './schemas';
import { getSetting, setSetting, useSetting } from './settings';
import { dayTotalFor, defaultOption, toDayItems } from '../plan/totals';
import { fifoPick } from '../prep/shelf';
import { todayISO } from '../domain/dates';

export const dayMealKey = (date: string, mealId: string) => `${date}|${mealId}`;

/** Salva o plano como ativo, alinha as refeições do diário e o total da dieta no perfil. */
export async function savePlan(plan: Plan): Promise<number> {
  const id = (await db.plans.add(plan)) as number;
  await setSetting('activePlanId', id);
  await setSetting('meals', plan.meals.map((m) => ({ id: m.id, name: m.name, time: m.time })));
  await syncDietKcal({ ...plan, id });
  return id;
}

/** Regrava o plano ativo (edição de quantidade, item etc.) e mantém o total da dieta em dia. */
export async function updatePlan(plan: Plan): Promise<void> {
  if (plan.id == null) throw new Error('Plano sem id');
  await db.plans.put(plan);
  await syncDietKcal(plan);
}

/** Total da combinação padrão vira o "total da dieta atual" do perfil. */
export async function syncDietKcal(plan: Plan): Promise<void> {
  const profile = await db.profile.get('me');
  if (!profile) return;
  const kcal = Math.round(dayTotalFor(plan).kcal);
  await db.profile.put({ ...profile, currentDietKcal: kcal > 0 ? kcal : null, updatedAt: new Date().toISOString() });
}

export async function getActivePlan(): Promise<Plan | null> {
  const id = await getSetting('activePlanId');
  if (id == null) return null;
  return (await db.plans.get(id)) ?? null;
}

export function useActivePlan(): { loading: boolean; plan: Plan | null } {
  const id = useSetting('activePlanId');
  const r = useLiveQuery(async () => ({ plan: id == null ? null : ((await db.plans.get(id)) ?? null) }), [id]);
  return r ? { loading: false, plan: r.plan } : { loading: true, plan: null };
}

export function useDayMeals(date: string): Map<string, DayMeal> {
  const rows = useLiveQuery(() => db.dayMeals.where('date').equals(date).toArray(), [date]);
  return new Map((rows ?? []).map((r) => [r.mealId, r]));
}

export interface ResolvedDayMeal {
  optionId: string;
  items: DayItem[];
  /** true se o dia tem ajustes (troca, regra, quantidade) diferentes do plano. */
  adjusted: boolean;
  eaten: boolean;
}

/** Opção e itens efetivos de uma refeição num dia (ajustes do dia ou o plano). */
export function resolveDayMeal(meal: PlanMeal, dm: DayMeal | undefined): ResolvedDayMeal {
  const option = meal.options.find((o) => o.id === dm?.optionId) ?? defaultOption(meal);
  return {
    optionId: option.id,
    items: dm?.items ?? toDayItems(option.items),
    adjusted: !!dm?.items,
    eaten: !!dm?.eaten,
  };
}

async function putDayMeal(date: string, mealId: string, patch: Partial<DayMeal> & { optionId: string }): Promise<void> {
  const key = dayMealKey(date, mealId);
  const cur = await db.dayMeals.get(key);
  await db.dayMeals.put({ key, date, mealId, items: null, eaten: false, entryIds: [], ...cur, ...patch });
}

/** Troca a opção do dia com 1 toque (descarta ajustes do dia da opção anterior). Bloqueada se já comeu. */
export async function setDayOption(date: string, meal: PlanMeal, optionId: string): Promise<void> {
  const cur = await db.dayMeals.get(dayMealKey(date, meal.id));
  if (cur?.eaten) return;
  await putDayMeal(date, meal.id, { optionId, items: null });
}

export async function setDayItems(date: string, meal: PlanMeal, optionId: string, items: DayItem[] | null): Promise<void> {
  const cur = await db.dayMeals.get(dayMealKey(date, meal.id));
  if (cur?.eaten) return;
  await putDayMeal(date, meal.id, { optionId, items });
}

/** "Comi": lança no diário os itens planejados (menos "à vontade"). Devolve o que foi lançado. */
export async function eatMeal(date: string, meal: PlanMeal): Promise<number[]> {
  const key = dayMealKey(date, meal.id);
  const cur = await db.dayMeals.get(key);
  if (cur?.eaten) return cur.entryIds;
  const r = resolveDayMeal(meal, cur);
  const now = new Date().toISOString();
  const ids: number[] = [];
  for (const it of r.items) {
    if (it.free || it.grams == null) continue;
    const id = (await db.diary.add({
      date,
      mealId: meal.id,
      key: it.key ?? `item:${it.itemId}`,
      name: it.name,
      grams: it.grams,
      qtyText: it.qty,
      per100g: it.per100g ?? { k: null, p: null, f: null, c: null, fi: null, na: null },
      source: 'plan',
      planItemId: it.itemId,
      createdAt: now,
    })) as number;
    ids.push(id);
  }
  // Se esta refeição é marmita e há uma pronta no estoque, consome a que vence primeiro (FIFO).
  let marmitaId: number | null = null;
  const eligible = await getSetting('marmitaSlots');
  if (eligible.some((e) => e.mealId === meal.id && e.optionId === r.optionId)) {
    const unit = fifoPick(await db.marmitas.toArray(), { mealId: meal.id, optionId: r.optionId }, todayISO());
    if (unit?.id != null) {
      await db.marmitas.update(unit.id, { status: 'consumida' });
      marmitaId = unit.id;
    }
  }
  await putDayMeal(date, meal.id, { optionId: r.optionId, items: cur?.items ?? null, eaten: true, entryIds: ids, marmitaId });
  return ids;
}

/** Desfaz o "Comi": remove os registros que ele criou e libera a refeição. */
export async function uneatMeal(date: string, meal: PlanMeal): Promise<void> {
  const key = dayMealKey(date, meal.id);
  const cur = await db.dayMeals.get(key);
  if (!cur?.eaten) return;
  await db.diary.bulkDelete(cur.entryIds);
  if (cur.marmitaId != null) await db.marmitas.update(cur.marmitaId, { status: 'pronta' });
  await db.dayMeals.put({ ...cur, eaten: false, entryIds: [], marmitaId: null });
}

/** Exclui o plano ativo e o estado diário ligado a ele. O diário já registrado não muda. Devolve cópias para "Desfazer". */
export async function deleteActivePlan(): Promise<{ plan: Plan; dayMeals: DayMeal[] } | null> {
  const plan = await getActivePlan();
  if (!plan || plan.id == null) return null;
  const dayMeals = await db.dayMeals.toArray();
  await db.plans.delete(plan.id);
  await db.dayMeals.clear();
  await setSetting('activePlanId', null);
  return { plan, dayMeals };
}

export async function restorePlan(snap: { plan: Plan; dayMeals: DayMeal[] }): Promise<void> {
  await db.plans.put(snap.plan);
  if (snap.dayMeals.length) await db.dayMeals.bulkPut(snap.dayMeals);
  await setSetting('activePlanId', snap.plan.id ?? null);
}
