import { z } from 'zod';

/** Formato de arquivo do plano (o que a importação aceita): um arquivo `.json` em `private/`. */
const Unit = z.enum(['g', 'ml']);

const ImportAlt = z.object({
  name: z.string().min(1),
  /** Termos de busca na base, quando o nome do PDF difere da TACO. */
  search: z.string().optional(),
  /** Item de marca: não casa com a TACO, precisa de rótulo ou dedução. */
  brand: z.boolean().optional(),
  grams: z.number().positive().nullable(),
  unit: Unit.default('g'),
  qty: z.string().nullable().optional(),
});

const ImportItem = ImportAlt.extend({
  id: z.string().min(1),
  free: z.boolean().default(false),
  alert: z.string().nullable().optional(),
  subs: z.object({ baseGrams: z.number().positive(), alternatives: z.array(ImportAlt).min(1) }).nullable().optional(),
});

const ImportRule = z.object({
  id: z.string().min(1),
  text: z.string(),
  removeItemIds: z.array(z.string()).default([]),
  addChoices: z.array(z.object({ label: z.string(), items: z.array(ImportAlt.extend({ grams: z.number().positive() })).min(1) })).default([]),
});

const ImportOption = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  pdf: z.object({ kcal: z.number(), p: z.number(), f: z.number(), c: z.number() }).nullable().optional(),
  items: z.array(ImportItem).min(1),
});

const ImportMeal = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  note: z.string().nullable().optional(),
  rules: z.array(ImportRule).default([]),
  options: z.array(ImportOption).min(1),
});

export const PlanImportSchema = z.object({
  format: z.literal('macros-plan'),
  version: z.literal(1),
  plan: z.object({ name: z.string().min(1), prescribedOn: z.string().nullable().optional() }),
  meals: z.array(ImportMeal).min(1),
});

export type PlanImport = z.infer<typeof PlanImportSchema>;
export type ImportAltT = z.infer<typeof ImportAlt>;
export type ImportItemT = z.infer<typeof ImportItem>;

export type ParseImport = { ok: true; plan: PlanImport } | { ok: false; error: string };

export function parsePlanImport(text: string): ParseImport {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido.' };
  }
  const r = PlanImportSchema.safeParse(raw);
  if (!r.success) {
    const i = r.error.issues[0];
    return { ok: false, error: `Plano inválido em "${i.path.join('.') || 'raiz'}": ${i.message}.` };
  }
  // ids únicos dentro do arquivo: evita item sobrescrever outro na revisão
  const seen = new Set<string>();
  for (const m of r.data.meals) {
    for (const o of m.options) {
      for (const it of o.items) {
        if (seen.has(it.id)) return { ok: false, error: `Item repetido no arquivo: "${it.id}".` };
        seen.add(it.id);
      }
    }
  }
  return { ok: true, plan: r.data };
}
