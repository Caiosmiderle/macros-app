import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { DiaryEntry } from '../../db/schemas';
import { useSetting } from '../../db/settings';

export interface DayData {
  entries: DiaryEntry[];
  waterMl: number;
  complete: boolean;
}

/** Entradas, água e "dia completo" de uma data (reativo). */
export function useDay(date: string): DayData | undefined {
  return useLiveQuery(async () => {
    const [entries, water, meta] = await Promise.all([
      db.diary.where('date').equals(date).sortBy('id'),
      db.water.get(date),
      db.days.get(date),
    ]);
    return { entries, waterMl: water?.ml ?? 0, complete: meta?.complete ?? false };
  }, [date]);
}

export function useRange(from: string, to: string): DiaryEntry[] | undefined {
  return useLiveQuery(() => db.diary.where('date').between(from, to, true, true).toArray(), [from, to]);
}

export const useMeals = () => useSetting('meals');
