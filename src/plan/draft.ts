import type { Per100g } from '../domain/nutrition';
import type { Plan, PlanAlt, PlanItem, PlanMeal, PlanOption, PlanRule } from '../db/schemas';
import type { ImportAltT, ImportItemT, PlanImport } from './importSchema';
import { rankCandidates, type Candidate, type PoolFood } from './match';
import { compareToPdf, deriveUnknown, type DeriveResult, type PdfComparison } from './validate';
import { itemsTotals } from './totals';

export interface PoolEntry extends PoolFood {
  per100g: Per100g;
}

export type ItemStatus = 'ok' | 'check' | 'missing' | 'label';

export interface DraftAlt extends PlanAlt {
  status: ItemStatus;
  candidates: Candidate<PoolEntry>[];
  query: string;
  brand: boolean;
}

export interface DraftItem extends Omit<PlanItem, 'subs'> {
  status: ItemStatus;
  candidates: Candidate<PoolEntry>[];
  query: string;
  brand: boolean;
  reviewed: boolean;
  excluded: boolean;
  /** Valores deduzidos pela diferença (aguardando confirmação do usuário). */
  derived: Per100g | null;
  subs: { baseGrams: number; alternatives: DraftAlt[] } | null;
}

export interface DraftOption extends Omit<PlanOption, 'items'> {
  items: DraftItem[];
}
export interface DraftMeal extends Omit<PlanMeal, 'options' | 'rules'> {
  options: DraftOption[];
  rules: PlanRule[];
}
export interface Draft {
  name: string;
  prescribedOn: string | null;
  meals: DraftMeal[];
}

function resolve(
  src: Pick<ImportAltT, 'name' | 'search' | 'brand'>,
  pool: PoolEntry[],
): { match: Candidate<PoolEntry> | null; candidates: Candidate<PoolEntry>[]; status: ItemStatus; query: string; brand: boolean } {
  const query = src.search ?? src.name;
  const brand = !!src.brand;
  // Item de marca só casa com o que o usuário cadastrou; senão pede rótulo.
  const candidates = rankCandidates(query, brand ? pool.filter((p) => p.custom) : pool);
  const top = candidates[0] ?? null;
  // Casamento por sugestão (search) é só uma hipótese: fica para o usuário conferir.
  if (top && top.confidence === 'high' && !src.search) return { match: top, candidates, status: 'ok', query, brand };
  if (top && top.confidence === 'high') return { match: top, candidates, status: 'check', query, brand };
  if (brand) return { match: null, candidates, status: 'label', query, brand };
  if (top) return { match: top, candidates, status: 'check', query, brand };
  return { match: null, candidates, status: 'missing', query, brand };
}

function foodFields(m: Candidate<PoolEntry> | null) {
  return { key: m?.food.key ?? null, matchedName: m?.food.name ?? null, per100g: m?.food.per100g ?? null };
}

function altFrom(a: ImportAltT, pool: PoolEntry[]): DraftAlt {
  const r = resolve(a, pool);
  return {
    name: a.name,
    ...foodFields(r.match),
    grams: a.grams,
    unit: a.unit,
    qty: a.qty ?? null,
    status: r.status,
    candidates: r.candidates,
    query: r.query,
    brand: r.brand,
  };
}

/** Casa cada alimento do arquivo com a base. Nada é salvo: o usuário revisa antes. */
export function buildDraft(file: PlanImport, pool: PoolEntry[]): Draft {
  return {
    name: file.plan.name,
    prescribedOn: file.plan.prescribedOn ?? null,
    meals: file.meals.map((m) => ({
      id: m.id,
      name: m.name,
      time: m.time,
      note: m.note ?? null,
      defaultOptionId: m.options[0].id,
      rules: m.rules.map((r) => ({
        id: r.id,
        text: r.text,
        removeItemIds: r.removeItemIds,
        addChoices: r.addChoices.map((c) => ({
          label: c.label,
          items: c.items.map((a) => {
            const d = altFrom(a, pool);
            return { name: d.name, matchedName: d.matchedName, key: d.key, per100g: d.per100g, grams: a.grams, unit: d.unit, qty: d.qty };
          }),
        })),
      })),
      options: m.options.map((o) => ({
        id: o.id,
        label: o.label,
        pdf: o.pdf ?? null,
        items: o.items.map((it: ImportItemT): DraftItem => {
          const r = resolve(it, pool);
          return {
            id: it.id,
            name: it.name,
            ...foodFields(r.match),
            grams: it.free ? null : it.grams,
            unit: it.unit,
            qty: it.qty ?? null,
            free: it.free,
            alert: it.alert ?? null,
            status: r.status,
            candidates: r.candidates,
            query: r.query,
            brand: r.brand,
            reviewed: false,
            excluded: false,
            derived: null,
            subs: it.subs ? { baseGrams: it.subs.baseGrams, alternatives: it.subs.alternatives.map((a) => altFrom(a, pool)) } : null,
          };
        }),
      })),
    })),
  };
}

/** Itens sem valores nutricionais que contam na soma (precisam de atenção). */
export function isUnknown(i: DraftItem): boolean {
  return !i.excluded && !i.free && i.grams != null && i.per100g == null;
}

export function activeItems(o: DraftOption): DraftItem[] {
  return o.items.filter((i) => !i.excluded);
}

export function draftOptionTotals(o: DraftOption) {
  return itemsTotals(activeItems(o));
}

export function draftOptionComparison(o: DraftOption): PdfComparison | null {
  return o.pdf ? compareToPdf(draftOptionTotals(o), o.pdf) : null;
}

/** Tenta deduzir o único item desconhecido da opção pela diferença contra o PDF. */
export function deriveForOption(o: DraftOption): { itemId: string; result: DeriveResult } | null {
  if (!o.pdf) return null;
  const unknown = activeItems(o).filter(isUnknown);
  const known = activeItems(o).filter((i) => !isUnknown(i));
  if (unknown.length === 0) return null;
  const sum = itemsTotals(known);
  const r = deriveUnknown(sum, o.pdf, unknown[0].grams ?? 0, unknown.length);
  return { itemId: unknown[0].id, result: r };
}

export interface DraftSummary {
  items: number;
  ok: number;
  needAttention: number;
  unresolved: number;
  unconfirmedOk: number;
  canSave: boolean;
}

export function summarize(d: Draft): DraftSummary {
  const all = d.meals.flatMap((m) => m.options.flatMap((o) => activeItems(o)));
  const unresolved = all.filter((i) => isUnknown(i)).length;
  const needAttention = all.filter((i) => i.status !== 'ok').length;
  const unconfirmedOk = all.filter((i) => i.status === 'ok' && !i.reviewed).length;
  const unreviewed = all.filter((i) => !i.reviewed).length;
  return {
    items: all.length,
    ok: all.filter((i) => i.status === 'ok').length,
    needAttention,
    unresolved,
    unconfirmedOk,
    // Revisão item a item: todo item precisa estar confirmado e nenhum pode ficar sem valores.
    canSave: unreviewed === 0 && unresolved === 0,
  };
}

/** Rascunho revisado → plano salvo (itens excluídos somem; auxiliares de revisão são descartados). */
export function draftToPlan(d: Draft, now = new Date()): Plan {
  return {
    name: d.name,
    prescribedOn: d.prescribedOn,
    createdAt: now.toISOString(),
    meals: d.meals.map((m) => ({
      id: m.id,
      name: m.name,
      time: m.time,
      note: m.note,
      defaultOptionId: m.defaultOptionId,
      rules: m.rules,
      options: m.options.map((o) => ({
        id: o.id,
        label: o.label,
        pdf: o.pdf,
        items: activeItems(o).map((i) => ({
          id: i.id,
          name: i.name,
          matchedName: i.matchedName,
          key: i.key,
          per100g: i.per100g,
          grams: i.grams,
          unit: i.unit,
          qty: i.qty,
          free: i.free,
          alert: i.alert,
          subs: i.subs
            ? {
                baseGrams: i.subs.baseGrams,
                alternatives: i.subs.alternatives.map((a) => ({ name: a.name, matchedName: a.matchedName, key: a.key, per100g: a.per100g, grams: a.grams, unit: a.unit, qty: a.qty })),
              }
            : null,
        })),
      })),
    })),
  };
}
