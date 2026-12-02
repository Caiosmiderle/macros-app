import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { MealSchema, type Meal } from './schemas';
import type { Restrictions } from '../plan/substitution';
import { DEFAULT_SHELF, type ShelfRules } from '../prep/shelf';
import { z } from 'zod';

export type TextSize = 'small' | 'normal' | 'large';

export interface SettingsShape {
  model: string;
  lastBackupAt: string | null;
  textSize: TextSize;
  meals: Meal[];
  /** Plano ativo (id da tabela plans). */
  activePlanId: number | null;
  /** Filtros das opções CALCULADAS de substituição (as prescritas nunca são filtradas). */
  restrictions: Restrictions;
  /** Refeições/opções que viram marmita. */
  marmitaSlots: { mealId: string; optionId: string }[];
  prepRules: ShelfRules & { wastePct: number };
  /** Resumo das mensagens antigas do chat (substitui o histórico no contexto enviado à IA). */
  chatSummary: string;
  /** Id da última mensagem já incluída no resumo. */
  chatSummarizedUpTo: number;
  /** Teto de tokens de saída por requisição. */
  maxOutputTokens: number;
  /** Alimentos que o usuário costuma comer (sugestão de favoritos, só entram se ele aprovar). */
  favoriteSuggestions: string[];
}

export const DEFAULT_MODEL = 'claude-haiku-5-5';

/** Refeições padrão (genéricas; editáveis em Configurações). */
export const DEFAULT_MEALS: Meal[] = [
  { id: 'cafe', name: 'Café da manhã', time: '07:00' },
  { id: 'almoco', name: 'Almoço', time: '12:00' },
  { id: 'lanche', name: 'Lanche', time: '16:00' },
  { id: 'jantar', name: 'Jantar', time: '19:00' },
  { id: 'ceia', name: 'Ceia', time: '21:30' },
];

export const SETTING_DEFAULTS: SettingsShape = {
  model: DEFAULT_MODEL,
  lastBackupAt: null,
  textSize: 'normal',
  meals: DEFAULT_MEALS,
  activePlanId: null,
  restrictions: { noLactose: true, noGluten: false, noRedMeat: false },
  marmitaSlots: [],
  prepRules: { ...DEFAULT_SHELF, wastePct: 5 },
  chatSummary: '',
  chatSummarizedUpTo: 0,
  maxOutputTokens: 1024,
  favoriteSuggestions: [],
};

/** Valida o valor salvo; se estiver corrompido, volta ao padrão. */
function clean<K extends keyof SettingsShape>(key: K, value: unknown): SettingsShape[K] {
  if (key === 'meals') {
    const r = z.array(MealSchema).min(1).safeParse(value);
    return (r.success ? sortMeals(r.data) : DEFAULT_MEALS) as SettingsShape[K];
  }
  if (key === 'favoriteSuggestions') {
    const r = z.array(z.string().min(1).max(60)).max(40).safeParse(value);
    return (r.success ? r.data : []) as SettingsShape[K];
  }
  if (key === 'maxOutputTokens') {
    const n = typeof value === 'number' ? value : NaN;
    return (Number.isFinite(n) ? Math.min(2048, Math.max(256, Math.round(n))) : 1024) as SettingsShape[K];
  }
  if (key === 'marmitaSlots') {
    const r = z.array(z.object({ mealId: z.string(), optionId: z.string() })).safeParse(value);
    return (r.success ? r.data : []) as SettingsShape[K];
  }
  if (key === 'prepRules') {
    const r = z.object({ fridgeDays: z.number().int().min(1).max(7), freezerDays: z.number().int().min(7).max(365), hasFreezer: z.boolean(), wastePct: z.number().min(0).max(30) }).safeParse(value);
    return (r.success ? r.data : SETTING_DEFAULTS.prepRules) as SettingsShape[K];
  }
  if (key === 'restrictions') {
    const r = z.object({ noLactose: z.boolean(), noGluten: z.boolean(), noRedMeat: z.boolean() }).safeParse(value);
    return (r.success ? r.data : SETTING_DEFAULTS.restrictions) as SettingsShape[K];
  }
  return value as SettingsShape[K];
}

export function sortMeals(meals: Meal[]): Meal[] {
  return [...meals].sort((a, b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
}

export async function getSetting<K extends keyof SettingsShape>(key: K): Promise<SettingsShape[K]> {
  const row = await db.settings.get(key);
  return row ? clean(key, row.value) : SETTING_DEFAULTS[key];
}

export async function setSetting<K extends keyof SettingsShape>(key: K, value: SettingsShape[K]): Promise<void> {
  await db.settings.put({ key, value });
}

/** Valor reativo de uma configuração (usa o padrão enquanto carrega). */
export function useSetting<K extends keyof SettingsShape>(key: K): SettingsShape[K] {
  const v = useLiveQuery(async () => {
    const row = await db.settings.get(key);
    return { value: row ? clean(key, row.value) : SETTING_DEFAULTS[key] };
  }, [key]);
  return v ? v.value : SETTING_DEFAULTS[key];
}
