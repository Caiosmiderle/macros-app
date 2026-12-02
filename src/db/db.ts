import Dexie, { type EntityTable } from 'dexie';
import type { BodyComp, CustomFood, Profile, Secret, Setting, Weight, Workout } from './schemas';

export class MacrosDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  weights!: EntityTable<Weight, 'date'>;
  bodyComps!: EntityTable<BodyComp, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  customFoods!: EntityTable<CustomFood, 'id'>;
  /** Segredos locais (chave da IA). Fora do backup. */
  secrets!: EntityTable<Secret, 'key'>;

  constructor(name = 'macros-app') {
    super(name);
    this.version(1).stores({
      profile: 'id',
      settings: 'key',
      weights: 'date',
      bodyComps: '++id, date',
      workouts: '++id, date',
      customFoods: '++id, name',
      secrets: 'key',
    });
  }
}

export const db = new MacrosDB();
