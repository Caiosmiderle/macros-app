import Dexie, { type EntityTable } from 'dexie';
import type { BodyComp, CustomFood, DayMeal, DayMeta, Plan, DiaryEntry, Favorite, Profile, Recipe, Secret, Setting, Water, Weight, Workout } from './schemas';

export class MacrosDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  weights!: EntityTable<Weight, 'date'>;
  bodyComps!: EntityTable<BodyComp, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  customFoods!: EntityTable<CustomFood, 'id'>;
  diary!: EntityTable<DiaryEntry, 'id'>;
  water!: EntityTable<Water, 'date'>;
  days!: EntityTable<DayMeta, 'date'>;
  favorites!: EntityTable<Favorite, 'key'>;
  recipes!: EntityTable<Recipe, 'id'>;
  plans!: EntityTable<Plan, 'id'>;
  dayMeals!: EntityTable<DayMeal, 'key'>;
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
    // v2: diário, água, dia completo, favoritos e receitas (as tabelas da v1 não mudam).
    this.version(2).stores({
      diary: '++id, date, mealId, key',
      water: 'date',
      days: 'date',
      favorites: 'key',
      recipes: '++id, name',
    });
    // v3: plano alimentar (documento aninhado) e estado diário das refeições planejadas.
    this.version(3).stores({
      plans: '++id',
      dayMeals: 'key, date',
    });
  }
}

export const db = new MacrosDB();
