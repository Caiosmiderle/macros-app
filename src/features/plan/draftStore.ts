import { useSyncExternalStore } from 'react';
import { loadTaco } from '../../data/taco';
import { db } from '../../db/db';
import type { Draft, PoolEntry } from '../../plan/draft';
import { buildDraft } from '../../plan/draft';
import { parsePlanImport } from '../../plan/importSchema';

/** Rascunho da importação em memória: nada vai ao banco antes de o usuário revisar e salvar. */
let draft: Draft | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const getDraft = (): Draft | null => draft;
export function setDraft(d: Draft | null): void {
  draft = d;
  emit();
}
export function updateDraft(fn: (d: Draft) => void): void {
  if (!draft) return;
  const copy = structuredClone(draft);
  fn(copy);
  draft = copy;
  emit();
}
export function useDraft(): Draft | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getDraft,
  );
}

/** TACO + alimentos cadastrados (estes têm prioridade no casamento). */
export async function buildPool(): Promise<PoolEntry[]> {
  const [taco, customs] = await Promise.all([loadTaco(), db.customFoods.toArray()]);
  const own: PoolEntry[] = customs.map((c) => ({
    key: `custom:${c.id}`,
    name: c.brand ? `${c.name} ${c.brand}` : c.name,
    custom: true,
    per100g: { k: c.k, p: c.p, f: c.f, c: c.c, fi: c.fi ?? null, na: c.na ?? null },
  }));
  const base: PoolEntry[] = taco.foods.map((f) => ({ key: `taco:${f.id}`, name: f.n, per100g: { k: f.k, p: f.p, f: f.f, c: f.c, fi: f.fi, na: f.na } }));
  return [...own, ...base];
}

export type StartImport = { ok: true } | { ok: false; error: string };

/** Lê o arquivo, valida o formato e casa os alimentos com a base. */
export async function startImport(file: File): Promise<StartImport> {
  const parsed = parsePlanImport(await file.text());
  if (!parsed.ok) return parsed;
  setDraft(buildDraft(parsed.plan, await buildPool()));
  return { ok: true };
}
