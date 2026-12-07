import type { Workout } from '../db/schemas';

/**
 * Corridas do CRUNNING e treinos do Anilha que o app de iPhone (C.A.I.) manda para os "treinos"
 * daqui. Cada um tem um código estável (`crunning:…`, `anilha:…`): chegar de novo atualiza em vez
 * de duplicar, e um treino que você apagou aqui não volta.
 */
export interface AppWorkout {
  externalId: string;
  date: string;
  type: string;
  durationMin: number;
  distanceKm: number | null;
  avgHr: number | null;
  note: string | null;
}

const REMOVED_KEY = 'imacros.appWorkoutsRemoved';

export function removedAppWorkouts(): Set<string> {
  try {
    const list = JSON.parse(localStorage.getItem(REMOVED_KEY) ?? '[]') as unknown;
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function rememberRemovedAppWorkout(externalId: string): void {
  const set = removedAppWorkouts();
  set.add(externalId);
  localStorage.setItem(REMOVED_KEY, JSON.stringify([...set].slice(-500)));
}

export function forgetRemovedAppWorkout(externalId: string): void {
  const set = removedAppWorkouts();
  if (set.delete(externalId)) localStorage.setItem(REMOVED_KEY, JSON.stringify([...set]));
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Confere o que veio do app (nada de confiar no formato). */
export function parseAppWorkouts(raw: unknown): AppWorkout[] {
  if (!Array.isArray(raw)) return [];
  const out: AppWorkout[] = [];
  for (const r of raw.slice(0, 400)) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const id = o.externalId, date = o.date, type = o.type, min = o.durationMin;
    if (typeof id !== 'string' || !/^(crunning|anilha):[\w-]{1,64}$/.test(id)) continue;
    if (typeof date !== 'string' || !ISO.test(date) || typeof type !== 'string' || !type.trim()) continue;
    if (typeof min !== 'number' || !Number.isFinite(min) || min < 1) continue;
    const km = typeof o.distanceKm === 'number' && Number.isFinite(o.distanceKm) && o.distanceKm > 0 ? o.distanceKm : null;
    const hr = typeof o.avgHr === 'number' && Number.isFinite(o.avgHr) && o.avgHr > 0 ? Math.round(o.avgHr) : null;
    const note = typeof o.note === 'string' && o.note.trim() ? o.note.trim().slice(0, 300) : null;
    out.push({ externalId: id, date, type: type.trim().slice(0, 60), durationMin: Math.min(600, Math.round(min)), distanceKm: km, avgHr: hr, note });
  }
  return out;
}

/** O que gravar: novos entram, os que mudaram são atualizados, os apagados aqui ficam de fora. */
export function mergeAppWorkouts(existing: Workout[], incoming: AppWorkout[], removed: Set<string>): Workout[] {
  const byId = new Map(existing.filter((w) => w.externalId).map((w) => [w.externalId as string, w]));
  const writes: Workout[] = [];
  for (const a of incoming) {
    if (removed.has(a.externalId)) continue;
    const old = byId.get(a.externalId);
    const next: Workout = {
      ...(old?.id != null ? { id: old.id } : {}),
      date: a.date,
      type: a.type,
      durationMin: a.durationMin,
      kcalBand: old?.kcalBand ?? null,
      avgHr: a.avgHr,
      distanceKm: a.distanceKm,
      source: 'app',
      note: a.note,
      externalId: a.externalId,
    };
    const same =
      old &&
      old.date === next.date &&
      old.type === next.type &&
      old.durationMin === next.durationMin &&
      (old.avgHr ?? null) === next.avgHr &&
      (old.distanceKm ?? null) === next.distanceKm &&
      (old.note ?? null) === next.note;
    if (!same) writes.push(next);
  }
  return writes;
}
