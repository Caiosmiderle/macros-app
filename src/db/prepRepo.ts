import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import type { DayItem, Marmita, Plan, Price, WeekSlot } from './schemas';
import { getSetting } from './settings';
import { toDayItems } from '../plan/totals';
import { optionItems, slotKey, type SlotRef, type Source } from '../prep/plan';
import { expiresAt, splitStorage, type ShelfRules } from '../prep/shelf';
import type { ISODate } from '../domain/dates';

export async function setSlotSource(date: ISODate, mealId: string, source: Source): Promise<void> {
  await db.weekSlots.put({ key: slotKey(date, mealId), date, mealId, source });
}

export function useWeekSources(): Record<string, Source> {
  const rows = useLiveQuery(() => db.weekSlots.toArray(), []);
  return Object.fromEntries((rows ?? []).map((r: WeekSlot) => [r.key, r.source]));
}

export interface CookResult {
  created: number[];
  /** Slots que não puderam ser cozidos (ex.: passam da geladeira sem freezer). */
  skipped: { slot: SlotRef; reason: string }[];
}

/** "Cozinhei": cria uma marmita por slot, com validade e itens congelados no momento do preparo. */
export async function cookBatch(plan: Plan, cookedOn: ISODate, slots: SlotRef[], rules?: ShelfRules): Promise<CookResult> {
  const r = rules ?? (await getSetting('prepRules'));
  const storage = splitStorage(cookedOn, slots.map((s) => s.date), r);
  const created: number[] = [];
  const skipped: CookResult['skipped'] = [];
  for (const s of slots) {
    const st = storage.find((x) => x.date === s.date)!;
    if (!st.storage) {
      skipped.push({ slot: s, reason: st.warning ?? 'Sem como armazenar.' });
      continue;
    }
    const items: DayItem[] = toDayItems(optionItems(plan, s.mealId, s.optionId));
    const id = (await db.marmitas.add({
      mealId: s.mealId,
      optionId: s.optionId,
      forDate: s.date,
      cookedAt: cookedOn,
      storage: st.storage,
      expiresAt: expiresAt(cookedOn, st.storage, r),
      status: 'pronta',
      items,
    })) as number;
    created.push(id);
  }
  return { created, skipped };
}

export async function setMarmitaStatus(id: number, status: Marmita['status']): Promise<Marmita | undefined> {
  const m = await db.marmitas.get(id);
  if (!m) return undefined;
  await db.marmitas.update(id, { status });
  return m;
}

export function useMarmitas(): Marmita[] {
  return useLiveQuery(() => db.marmitas.toArray(), []) ?? [];
}

export async function saveYield(key: string, factor: number, origin: 'calibrated' | 'manual' = 'calibrated'): Promise<void> {
  await db.yieldFactors.put({ key, factor, origin });
}

export async function savePrice(p: Price): Promise<void> {
  await db.priceBook.put(p);
}

export async function setShopCheck(key: string, checked: boolean): Promise<void> {
  await db.shopChecks.put({ key, checked });
}

export async function clearShopChecks(): Promise<void> {
  await db.shopChecks.clear();
}
