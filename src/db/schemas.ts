import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data AAAA-MM-DD');
const isoDateTime = z.string().min(10);
const optNum = z.number().finite().nullable();

export const ProfileSchema = z.object({
  id: z.literal('me'),
  sex: z.enum(['M', 'F']),
  age: z.number().int().min(14).max(100),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(30).max(300),
  /** Fator base de rotina (o treino entra separado). */
  baseFactor: z.number().min(1).max(2),
  trainingDiscount: z.number().min(0).max(1),
  trainingWindowDays: z.number().int().min(7).max(90),
  /** Ritmo de perda em % do peso por semana. */
  weeklyPacePct: z.number().min(0).max(2),
  proteinPerKg: z.number().min(0.5).max(4),
  fatFloorPerKg: z.number().min(0.3).max(2),
  /** Total de kcal da dieta atual (preenchido pelo plano quando existir). */
  currentDietKcal: optNum,
  updatedAt: isoDateTime,
});
export type Profile = z.infer<typeof ProfileSchema>;

export const SettingSchema = z.object({ key: z.string().min(1), value: z.unknown() });
export type Setting = z.infer<typeof SettingSchema>;

export const WeightSchema = z.object({
  date: isoDate,
  weightKg: z.number().min(30).max(300),
  source: z.enum(['manual', 'scale']).optional(),
});
export type Weight = z.infer<typeof WeightSchema>;

export const BodyCompSchema = z.object({
  id: z.number().int().optional(),
  date: isoDate,
  weightKg: z.number().min(30).max(300),
  bodyFatPct: z.number().min(1).max(70).nullable(),
  fatMassKg: optNum.optional(),
  leanMassKg: optNum.optional(),
  skeletalMuscleKg: optNum.optional(),
  waterPct: optNum.optional(),
  visceralIndex: optNum.optional(),
  device: z.string().max(80).nullable().optional(),
  note: z.string().max(300).nullable().optional(),
});
export type BodyComp = z.infer<typeof BodyCompSchema>;

export const WorkoutSchema = z.object({
  id: z.number().int().optional(),
  date: isoDate,
  type: z.string().min(1).max(60),
  durationMin: z.number().min(1).max(600),
  kcalBand: optNum,
  avgHr: optNum.optional(),
  distanceKm: optNum,
  source: z.enum(['band', 'manual']),
  note: z.string().max(300).nullable().optional(),
});
export type Workout = z.infer<typeof WorkoutSchema>;

export const Per100gSchema = z.object({
  k: optNum,
  p: optNum,
  f: optNum,
  c: optNum,
  fi: optNum,
  na: optNum,
});

export const MeasureSchema = z.object({ name: z.string().min(1).max(60), grams: z.number().positive().max(5000) });

export const MealSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(40),
  /** HH:MM */
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
export type Meal = z.infer<typeof MealSchema>;

export const CustomFoodSchema = z.object({
  id: z.number().int().optional(),
  name: z.string().min(1).max(120),
  measures: z.array(MeasureSchema).max(12).optional(),
  brand: z.string().max(80).nullable().optional(),
  /** Valores por 100 g (ou 100 ml) vindos do rótulo. */
  k: z.number().min(0),
  p: z.number().min(0),
  f: z.number().min(0),
  c: z.number().min(0),
  fi: optNum.optional(),
  na: optNum.optional(),
  source: z.enum(['label', 'derived']),
  createdAt: isoDateTime,
});
export type CustomFood = z.infer<typeof CustomFoodSchema>;

export const DiaryEntrySchema = z.object({
  id: z.number().int().optional(),
  date: isoDate,
  mealId: z.string().min(1),
  /** taco:3, custom:12, recipe:4 */
  key: z.string().min(3),
  name: z.string().min(1).max(160),
  grams: z.number().min(0).max(20000),
  /** Texto exibido da medida caseira original (ex.: "2 × colher de sopa"). */
  qtyText: z.string().max(80).nullable().optional(),
  /** Valores por 100 g no momento do registro (o histórico não muda se a base mudar). */
  per100g: Per100gSchema,
  source: z.enum(['manual', 'plan']),
  createdAt: isoDateTime,
});
export type DiaryEntry = z.infer<typeof DiaryEntrySchema>;

export const WaterSchema = z.object({ date: isoDate, ml: z.number().min(0).max(20000) });
export type Water = z.infer<typeof WaterSchema>;

export const DayMetaSchema = z.object({ date: isoDate, complete: z.boolean() });
export type DayMeta = z.infer<typeof DayMetaSchema>;

export const FavoriteSchema = z.object({ key: z.string().min(3), name: z.string().min(1).max(160), createdAt: isoDateTime });
export type Favorite = z.infer<typeof FavoriteSchema>;

export const RecipeSchema = z.object({
  id: z.number().int().optional(),
  name: z.string().min(1).max(120),
  servings: z.number().positive().max(100),
  items: z
    .array(z.object({ key: z.string().min(3), name: z.string().min(1).max(160), grams: z.number().positive().max(20000), per100g: Per100gSchema }))
    .min(1)
    .max(40),
  createdAt: isoDateTime,
});
export type Recipe = z.infer<typeof RecipeSchema>;

export const SecretSchema = z.object({ key: z.string(), value: z.string() });
export type Secret = z.infer<typeof SecretSchema>;

/** Versão do esquema do banco e do arquivo de backup. */
export const SCHEMA_VERSION = 2;

/** Tabelas que entram no backup (a chave da IA NUNCA entra). */
export const BACKUP_TABLES = {
  profile: ProfileSchema,
  settings: SettingSchema,
  weights: WeightSchema,
  bodyComps: BodyCompSchema,
  workouts: WorkoutSchema,
  customFoods: CustomFoodSchema,
  diary: DiaryEntrySchema,
  water: WaterSchema,
  days: DayMetaSchema,
  favorites: FavoriteSchema,
  recipes: RecipeSchema,
} as const;
export type BackupTableName = keyof typeof BACKUP_TABLES;
