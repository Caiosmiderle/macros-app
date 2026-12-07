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
  /** Objetivo; ausente em perfis antigos (= perder). */
  goal: z.enum(['cut', 'maintain', 'bulk']).optional(),
  /** Ritmo em % do peso por semana: perda (cut) ou ganho (bulk). */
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
  /** `app`: corrida do CRUNNING ou treino do Anilha, trazido pelo app de iPhone (C.A.I.). */
  source: z.enum(['band', 'manual', 'app']),
  note: z.string().max(300).nullable().optional(),
  /** Código estável do treino no app de origem (`crunning:…`, `anilha:…`). */
  externalId: z.string().max(80).optional(),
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
  source: z.enum(['label', 'derived', 'off']),
  /** Código de barras (EAN/UPC) quando veio do scanner. */
  barcode: z.string().regex(/^\d{8,14}$/).nullable().optional(),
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
  /** Item do plano que originou o registro (quando source = plan). */
  planItemId: z.string().nullable().optional(),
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

/* ---------- Plano alimentar ---------- */
export const PlanUnitSchema = z.enum(['g', 'ml']);

/** Alternativa de uma lista de substituição prescrita (guardada como veio). */
export const PlanAltSchema = z.object({
  name: z.string().min(1).max(160),
  matchedName: z.string().nullable(),
  key: z.string().nullable(),
  per100g: Per100gSchema.nullable(),
  grams: z.number().positive().nullable(),
  unit: PlanUnitSchema,
  qty: z.string().max(80).nullable(),
});
export type PlanAlt = z.infer<typeof PlanAltSchema>;

export const PlanItemSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(160),
  matchedName: z.string().nullable(),
  key: z.string().nullable(),
  per100g: Per100gSchema.nullable(),
  /** null = "à vontade": não entra na soma. */
  grams: z.number().positive().nullable(),
  unit: PlanUnitSchema,
  /** Medida caseira original, só para exibir ("7 colheres de sopa cheias"). */
  qty: z.string().max(80).nullable(),
  free: z.boolean(),
  alert: z.string().max(200).nullable(),
  subs: z.object({ baseGrams: z.number().positive(), alternatives: z.array(PlanAltSchema).max(60) }).nullable(),
});
export type PlanItem = z.infer<typeof PlanItemSchema>;

export const PlanRuleSchema = z.object({
  id: z.string().min(1).max(80),
  text: z.string().max(400),
  removeItemIds: z.array(z.string()),
  addChoices: z.array(z.object({ label: z.string().max(120), items: z.array(PlanAltSchema.extend({ grams: z.number().positive() })).min(1) })),
});
export type PlanRule = z.infer<typeof PlanRuleSchema>;

export const PdfTotalsSchema = z.object({ kcal: z.number(), p: z.number(), f: z.number(), c: z.number() });
export type PdfTotals = z.infer<typeof PdfTotalsSchema>;

export const PlanOptionSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(60),
  /** Macros que o PDF original informou para esta opção (validação cruzada). */
  pdf: PdfTotalsSchema.nullable(),
  items: z.array(PlanItemSchema).max(40),
});
export type PlanOption = z.infer<typeof PlanOptionSchema>;

export const PlanMealSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(40),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  note: z.string().max(600).nullable(),
  /** Combinação padrão = esta opção em cada refeição. */
  defaultOptionId: z.string(),
  rules: z.array(PlanRuleSchema),
  options: z.array(PlanOptionSchema).min(1).max(8),
});
export type PlanMeal = z.infer<typeof PlanMealSchema>;

export const PlanSchema = z.object({
  id: z.number().int().optional(),
  name: z.string().min(1).max(80),
  prescribedOn: z.string().nullable(),
  createdAt: isoDateTime,
  meals: z.array(PlanMealSchema).min(1).max(12),
});
export type Plan = z.infer<typeof PlanSchema>;

/** Estado de uma refeição planejada em um dia: opção escolhida, ajustes do dia e se foi comida. */
export const DayItemSchema = z.object({
  itemId: z.string(),
  name: z.string(),
  key: z.string().nullable(),
  per100g: Per100gSchema.nullable(),
  grams: z.number().positive().nullable(),
  unit: PlanUnitSchema,
  qty: z.string().nullable(),
  free: z.boolean(),
  extra: z.boolean().optional(),
  /** "Não comi": o item fica de fora só neste dia e suas kcal voltam para o resto do dia. */
  skipped: z.boolean().optional(),
  /** Quantidade definida à mão para o dia: a redistribuição não mexe nela. */
  fixed: z.boolean().optional(),
  /** Lista de substituição do item (a mesma do plano; usada pelo botão Substituir do dia). */
  subs: z.object({ baseGrams: z.number().positive(), alternatives: z.array(PlanAltSchema).max(80) }).nullable().optional(),
});
export type DayItem = z.infer<typeof DayItemSchema>;

export const DayMealSchema = z.object({
  key: z.string().min(3),
  date: isoDate,
  mealId: z.string(),
  optionId: z.string(),
  /** null = usa os itens da opção do plano; senão, a lista ajustada para o dia. */
  items: z.array(DayItemSchema).nullable(),
  eaten: z.boolean(),
  entryIds: z.array(z.number().int()),
  /** Marmita do estoque consumida por este "Comi" (para devolver ao desfazer). */
  marmitaId: z.number().int().nullable().optional(),
  /** Refeição pulada no dia (sem motivo): as kcal dela são redistribuídas nas que faltam. */
  skipped: z.boolean().optional(),
  /** Fator de redistribuição aplicado às quantidades quando o "Comi" foi lançado. */
  scale: z.number().positive().optional(),
});
export type DayMeal = z.infer<typeof DayMealSchema>;

/* ---------- Marmitas ---------- */
export const YieldFactorSchema = z.object({ key: z.string().min(3), factor: z.number().min(0.3).max(5), origin: z.enum(['calibrated', 'manual']) });
export type YieldFactor = z.infer<typeof YieldFactorSchema>;

export const PriceSchema = z.object({
  key: z.string().min(3),
  name: z.string().min(1).max(160),
  pricePerKg: z.number().positive().nullable(),
  /** Tamanho da embalagem que você compra (g). */
  packG: z.number().positive().nullable(),
});
export type Price = z.infer<typeof PriceSchema>;

export const WeekSlotSchema = z.object({ key: z.string().min(3), date: isoDate, mealId: z.string(), source: z.enum(['marmita', 'fresco', 'fora']) });
export type WeekSlot = z.infer<typeof WeekSlotSchema>;

export const MarmitaSchema = z.object({
  id: z.number().int().optional(),
  mealId: z.string(),
  optionId: z.string(),
  /** Dia em que será comida. */
  forDate: isoDate,
  cookedAt: isoDate,
  storage: z.enum(['geladeira', 'freezer']),
  expiresAt: isoDate,
  status: z.enum(['pronta', 'consumida', 'descartada']),
  /** Itens e gramas congelados no momento do preparo. */
  items: z.array(DayItemSchema),
});
export type Marmita = z.infer<typeof MarmitaSchema>;

export const ShopCheckSchema = z.object({ key: z.string().min(1), checked: z.boolean() });
export type ShopCheck = z.infer<typeof ShopCheckSchema>;

/* ---------- Chat com o agente ---------- */
export const ChatMessageSchema = z.object({
  id: z.number().int().optional(),
  role: z.enum(['user', 'assistant']),
  text: z.string().max(30000),
  createdAt: isoDateTime,
  /** Propostas criadas nesta resposta do agente. */
  proposalIds: z.array(z.string()).optional(),
  /** Respostas rápidas sugeridas pelo agente quando ele faz uma pergunta (toque para responder). */
  quickReplies: z.array(z.string().max(80)).max(6).optional(),
  /** Pergunta estruturada (estilo "AskUserQuestion"): cartões de opção, escolha única ou múltipla. */
  ask: z
    .object({
      header: z.string().max(24).optional(),
      multiSelect: z.boolean(),
      options: z.array(z.object({ label: z.string().min(1).max(80), description: z.string().max(160).optional() })).max(6),
    })
    .optional(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const PreferenceSchema = z.object({
  id: z.number().int().optional(),
  kind: z.enum(['like', 'dislike', 'restriction', 'routine', 'goal', 'note']),
  text: z.string().min(1).max(300),
  createdAt: isoDateTime,
});
export type Preference = z.infer<typeof PreferenceSchema>;

export const ProposalTotalsSchema = z.object({ kcal: z.number(), proteinG: z.number(), carbG: z.number(), fatG: z.number() });
export type ProposalTotals = z.infer<typeof ProposalTotalsSchema>;

export const ProposalPayloadSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('option'),
    mealId: z.string(),
    /** null = criar uma opção nova na refeição; senão, substitui os itens desta opção. */
    optionId: z.string().nullable(),
    label: z.string().min(1).max(60),
    items: z.array(PlanItemSchema).min(1).max(40),
    makeDefault: z.boolean(),
  }),
  z.object({
    kind: z.literal('substitution'),
    mealId: z.string(),
    optionId: z.string(),
    itemId: z.string(),
    swapped: z.object({
      name: z.string(),
      key: z.string().nullable(),
      per100g: Per100gSchema.nullable(),
      grams: z.number().positive(),
      unit: PlanUnitSchema,
      qty: z.string().nullable(),
      subs: PlanItemSchema.shape.subs,
    }),
  }),
  z.object({ kind: z.literal('scale'), targetKcal: z.number().positive() }),
  /** Muda só a quantidade (g) de itens escolhidos, em qualquer refeição/opção (ex.: baixar o carboidrato). */
  z.object({
    kind: z.literal('adjust'),
    changes: z.array(z.object({ mealId: z.string(), optionId: z.string(), itemId: z.string(), grams: z.number().positive().max(5000) })).min(1).max(30),
  }),
  /** Plano inteiro montado do zero (vira o plano ativo; o anterior fica guardado para desfazer). */
  z.object({ kind: z.literal('plan'), plan: PlanSchema }),
]);
export type ProposalPayload = z.infer<typeof ProposalPayloadSchema>;

export const ProposalSchema = z.object({
  id: z.string().min(3),
  createdAt: isoDateTime,
  status: z.enum(['pending', 'approved', 'rejected', 'undone']),
  title: z.string().max(160),
  reason: z.string().max(600).nullable(),
  payload: ProposalPayloadSchema,
  /** Totais do dia (combinação padrão) antes e depois, calculados pelo app (nunca pela IA). */
  dayBefore: ProposalTotalsSchema,
  dayAfter: ProposalTotalsSchema,
  /** Totais da opção/item antes e depois (null quando não se aplica). */
  partBefore: ProposalTotalsSchema.nullable(),
  partAfter: ProposalTotalsSchema.nullable(),
  /** Plano antes da aprovação, para desfazer. */
  prevPlan: z.unknown().nullable().optional(),
  /** Só para kind 'plan': id do plano criado ao aprovar e do que estava ativo antes (para desfazer). */
  createdPlanId: z.number().int().nullable().optional(),
  prevActivePlanId: z.number().int().nullable().optional(),
});
export type Proposal = z.infer<typeof ProposalSchema>;

export const SecretSchema = z.object({ key: z.string(), value: z.string() });
export type Secret = z.infer<typeof SecretSchema>;

/** Versão do esquema do banco e do arquivo de backup. */
export const SCHEMA_VERSION = 5;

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
  plans: PlanSchema,
  dayMeals: DayMealSchema,
  yieldFactors: YieldFactorSchema,
  priceBook: PriceSchema,
  weekSlots: WeekSlotSchema,
  marmitas: MarmitaSchema,
  shopChecks: ShopCheckSchema,
  chatMessages: ChatMessageSchema,
  proposals: ProposalSchema,
  preferences: PreferenceSchema,
} as const;
export type BackupTableName = keyof typeof BACKUP_TABLES;
