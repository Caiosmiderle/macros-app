import { addDays, daysBetween, type ISODate } from '../domain/dates';

export type Storage = 'geladeira' | 'freezer';

/** Padrões conservadores e editáveis. Orientação geral, não aconselhamento de segurança alimentar. */
export interface ShelfRules {
  fridgeDays: number;
  freezerDays: number;
  hasFreezer: boolean;
}

export const DEFAULT_SHELF: ShelfRules = { fridgeDays: 4, freezerDays: 90, hasFreezer: true };

export function expiresAt(cookedOn: ISODate, storage: Storage, rules: ShelfRules = DEFAULT_SHELF): ISODate {
  return addDays(cookedOn, storage === 'geladeira' ? rules.fridgeDays : rules.freezerDays);
}

export interface SlotStorage {
  date: ISODate;
  storage: Storage | null;
  /** Dias entre o cozimento e o consumo. */
  offset: number;
  warning: string | null;
}

/**
 * Define onde cada marmita fica: até `fridgeDays` depois do cozimento fica na geladeira; depois disso, no freezer.
 * Sem freezer, o que passa do limite não é coberto (storage null + aviso): cozinhe de novo antes.
 */
export function splitStorage(cookedOn: ISODate, slotDates: ISODate[], rules: ShelfRules = DEFAULT_SHELF): SlotStorage[] {
  return [...slotDates]
    .sort()
    .map((date) => {
      const offset = daysBetween(cookedOn, date);
      if (offset < 0) return { date, storage: null, offset, warning: 'A data de consumo é anterior ao cozimento.' };
      if (offset <= rules.fridgeDays) return { date, storage: 'geladeira' as const, offset, warning: null };
      if (rules.hasFreezer) return { date, storage: 'freezer' as const, offset, warning: null };
      return { date, storage: null, offset, warning: `Passa de ${rules.fridgeDays} dias na geladeira e você não tem freezer: cozinhe de novo antes.` };
    });
}

export type Freshness = 'vencida' | 'hoje' | 'amanha' | 'ok';

export function freshness(expires: ISODate, today: ISODate): { state: Freshness; days: number } {
  const d = daysBetween(today, expires);
  return { state: d < 0 ? 'vencida' : d === 0 ? 'hoje' : d === 1 ? 'amanha' : 'ok', days: d };
}

export interface StockUnit {
  id?: number;
  mealId: string;
  optionId: string;
  status: 'pronta' | 'consumida' | 'descartada';
  expiresAt: ISODate;
  cookedAt: ISODate;
}

/** Primeiro a vencer, primeiro a sair (FIFO); desempata pelo cozimento mais antigo e pelo id. Ignora vencidas se `skipExpired`. */
export function fifoPick<T extends StockUnit>(units: T[], match: { mealId: string; optionId: string }, today: ISODate, skipExpired = false): T | null {
  const ok = units
    .filter((u) => u.status === 'pronta' && u.mealId === match.mealId && u.optionId === match.optionId && (!skipExpired || u.expiresAt >= today))
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt) || a.cookedAt.localeCompare(b.cookedAt) || (a.id ?? 0) - (b.id ?? 0));
  return ok[0] ?? null;
}
