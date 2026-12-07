import { beforeEach, describe, expect, it } from 'vitest';
import type { Workout } from '../db/schemas';
import { mergeAppWorkouts, parseAppWorkouts, rememberRemovedAppWorkout, removedAppWorkouts } from './appWorkouts';

const run = { externalId: 'crunning:abc-1', date: '2026-12-05', type: 'Corrida', durationMin: 42.4, distanceKm: 7.1, avgHr: 151.6, note: null };
const gym = { externalId: 'anilha:s1', date: '2026-12-06', type: 'Musculação', durationMin: 61, distanceKm: null, avgHr: null, note: 'Ficha B' };

const store = new Map<string, string>();
globalThis.localStorage ??= {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as Storage;

describe('treinos que vêm do app de iPhone', () => {
  beforeEach(() => localStorage.clear());

  it('confere o formato e arredonda', () => {
    const parsed = parseAppWorkouts([run, gym, { externalId: 'x:1', date: '2026-12-01', type: 'Corrida', durationMin: 10 }, null, { ...run, date: '5/12' }]);
    expect(parsed.map((p) => p.externalId)).toEqual(['crunning:abc-1', 'anilha:s1']);
    expect(parsed[0]).toMatchObject({ durationMin: 42, avgHr: 152, distanceKm: 7.1 });
    expect(parseAppWorkouts('nada')).toEqual([]);
  });

  it('entra uma vez, atualiza quando muda e não volta depois de apagado', () => {
    const incoming = parseAppWorkouts([run, gym]);
    const first = mergeAppWorkouts([], incoming, new Set());
    expect(first).toHaveLength(2);
    expect(first[0]).toMatchObject({ source: 'app', externalId: 'crunning:abc-1', kcalBand: null });
    const saved: Workout[] = first.map((w, i) => ({ ...w, id: i + 1 }));
    expect(mergeAppWorkouts(saved, incoming, new Set())).toEqual([]);
    const changed = mergeAppWorkouts(saved, parseAppWorkouts([{ ...run, durationMin: 50 }]), new Set());
    expect(changed).toEqual([expect.objectContaining({ id: 1, durationMin: 50 })]);
    rememberRemovedAppWorkout('anilha:s1');
    expect(mergeAppWorkouts([], incoming, removedAppWorkouts()).map((w) => w.externalId)).toEqual(['crunning:abc-1']);
  });
});
