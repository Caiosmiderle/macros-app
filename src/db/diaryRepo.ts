import { db } from './db';
import type { DiaryEntry } from './schemas';
import type { FoodRef } from '../data/foods';
import { measureText, type Measure } from '../domain/measures';

export interface NewEntry {
  food: FoodRef;
  date: string;
  mealId: string;
  grams: number;
  /** Medida caseira escolhida (para exibir o texto original). */
  measure?: { m: Measure; qty: number } | null;
}

export async function addEntry({ food, date, mealId, grams, measure }: NewEntry): Promise<number> {
  return (await db.diary.add({
    date,
    mealId,
    key: food.key,
    name: food.name,
    grams,
    qtyText: measure ? measureText(measure.m, measure.qty) : null,
    per100g: food.per100g,
    source: 'manual',
    createdAt: new Date().toISOString(),
  })) as number;
}

export async function updateEntry(id: number, patch: { grams: number; qtyText?: string | null; mealId?: string }): Promise<void> {
  await db.diary.update(id, patch);
}

/** Remove e devolve a linha, para o "Desfazer". */
export async function removeEntry(id: number): Promise<DiaryEntry | undefined> {
  const e = await db.diary.get(id);
  if (e) await db.diary.delete(id);
  return e;
}

export async function restoreEntry(e: DiaryEntry): Promise<void> {
  await db.diary.put(e);
}

export interface RecentFood {
  key: string;
  name: string;
  lastGrams: number;
  lastQtyText: string | null;
}

/** Alimentos recentes (únicos, do mais novo ao mais antigo), com a última porção usada. */
export async function recentFoods(limit = 25): Promise<RecentFood[]> {
  const rows = await db.diary.orderBy('id').reverse().limit(400).toArray();
  const seen = new Set<string>();
  const out: RecentFood[] = [];
  for (const r of rows) {
    if (seen.has(r.key)) continue;
    seen.add(r.key);
    out.push({ key: r.key, name: r.name, lastGrams: r.grams, lastQtyText: r.qtyText ?? null });
    if (out.length >= limit) break;
  }
  return out;
}

export async function lastPortion(key: string): Promise<{ grams: number; qtyText: string | null } | null> {
  const rows = await db.diary.where('key').equals(key).reverse().sortBy('id');
  const last = rows[0];
  return last ? { grams: last.grams, qtyText: last.qtyText ?? null } : null;
}

export async function toggleFavorite(key: string, name: string): Promise<boolean> {
  const existing = await db.favorites.get(key);
  if (existing) {
    await db.favorites.delete(key);
    return false;
  }
  await db.favorites.put({ key, name, createdAt: new Date().toISOString() });
  return true;
}

export async function addWater(date: string, deltaMl: number): Promise<number> {
  const cur = (await db.water.get(date))?.ml ?? 0;
  const next = Math.max(0, cur + deltaMl);
  await db.water.put({ date, ml: next });
  return next;
}

export async function setDayComplete(date: string, complete: boolean): Promise<void> {
  await db.days.put({ date, complete });
}
