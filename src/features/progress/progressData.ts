import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { addDays, type ISODate } from '../../domain/dates';
import { dayTotals } from '../../domain/diary';
import type { Macros } from '../../domain/nutrition';
import type { DayLog } from '../../domain/realExpenditure';

export interface DayData {
  date: ISODate;
  totals: Macros | null;
  complete: boolean;
}

/** Totais por dia no período (null = nenhum registro naquele dia). */
export function useDaily(from: ISODate, to: ISODate): DayData[] | undefined {
  return useLiveQuery(async () => {
    const [entries, metas] = await Promise.all([db.diary.where('date').between(from, to, true, true).toArray(), db.days.toArray()]);
    const complete = new Set(metas.filter((m) => m.complete).map((m) => m.date));
    const out: DayData[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const list = entries.filter((e) => e.date === d);
      out.push({ date: d, totals: list.length ? dayTotals(list) : null, complete: complete.has(d) });
    }
    return out;
  }, [from, to]);
}

/** Diário → registros para o cálculo de gasto real (só entram os dias marcados como completos). */
export const toDayLogs = (days: DayData[]): DayLog[] => days.map((d) => ({ date: d.date, kcal: d.totals ? d.totals.kcal : null, complete: d.complete && !!d.totals }));
