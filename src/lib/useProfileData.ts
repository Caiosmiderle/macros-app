import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { computeProfile, type ProfileCalc } from '../domain/profileCalc';
import { todayISO } from '../domain/dates';
import type { BodyComp, Profile, Workout } from '../db/schemas';

export interface ProfileData {
  loading: boolean;
  profile: Profile | null;
  bodyComps: BodyComp[];
  workouts: Workout[];
  calc: ProfileCalc | null;
}

/** Perfil + treinos + composição corporal e o cálculo derivado (reativo ao banco). */
export function useProfileData(): ProfileData {
  const data = useLiveQuery(async () => {
    const [profile, bodyComps, workouts] = await Promise.all([
      db.profile.get('me'),
      db.bodyComps.orderBy('date').reverse().toArray(),
      db.workouts.orderBy('date').reverse().toArray(),
    ]);
    return { profile: profile ?? null, bodyComps, workouts };
  }, []);
  if (!data) return { loading: true, profile: null, bodyComps: [], workouts: [], calc: null };
  const calc = data.profile
    ? computeProfile({ profile: data.profile, bodyComps: data.bodyComps, workouts: data.workouts, today: todayISO() })
    : null;
  return { loading: false, ...data, calc };
}
