import type { PdfTotals } from '../db/schemas';
import type { Macros } from '../domain/nutrition';
import type { Per100g } from '../domain/nutrition';

/** Diferença > 10% E acima do ruído (15 kcal ou 1 g) vira alerta: evita alarme em valores minúsculos. */
export const PDF_TOLERANCE = 0.1;
export const NOISE = { kcal: 15, grams: 1 } as const;

export interface DiffRow {
  label: 'kcal' | 'Proteína' | 'Gordura' | 'Carbo';
  calc: number;
  pdf: number;
  diff: number;
  diffPct: number | null;
  alert: boolean;
}

export interface PdfComparison {
  rows: DiffRow[];
  hasAlert: boolean;
}

function row(label: DiffRow['label'], calc: number, pdf: number, noise: number): DiffRow {
  const diff = calc - pdf;
  const diffPct = pdf === 0 ? null : (diff / pdf) * 100;
  const alert = Math.abs(diff) > noise && (pdf === 0 ? true : Math.abs(diff) / pdf > PDF_TOLERANCE);
  return { label, calc, pdf, diff, diffPct, alert };
}

/** Validação cruzada: macros recalculados com a base contra os do PDF. */
export function compareToPdf(calc: Macros, pdf: PdfTotals): PdfComparison {
  const rows = [
    row('kcal', calc.kcal, pdf.kcal, NOISE.kcal),
    row('Proteína', calc.proteinG, pdf.p, NOISE.grams),
    row('Gordura', calc.fatG, pdf.f, NOISE.grams),
    row('Carbo', calc.carbG, pdf.c, NOISE.grams),
  ];
  return { rows, hasAlert: rows.some((r) => r.alert) };
}

export interface Derived {
  per100g: Per100g;
  /** kcal derivadas do PDF (true) ou calculadas por 4/4/9 (false). */
  fromPdfKcal: boolean;
}

export type DeriveResult = { ok: true; derived: Derived } | { ok: false; reason: string };

/**
 * Deduz os valores por 100 g de UM item desconhecido pela diferença: total do PDF menos os
 * itens já conhecidos. Só funciona com exatamente 1 desconhecido na opção (senão é indeterminado).
 */
export function deriveUnknown(knownSum: Macros, pdf: PdfTotals, unknownGrams: number, unknownCount: number): DeriveResult {
  if (unknownCount !== 1) {
    return { ok: false, reason: unknownCount === 0 ? 'Nenhum item desconhecido nesta opção.' : 'Há mais de um item sem valores nesta opção: preencha o rótulo de pelo menos um.' };
  }
  if (unknownGrams <= 0) return { ok: false, reason: 'Item sem quantidade.' };
  const tol = 0.5;
  const p = pdf.p - knownSum.proteinG;
  const f = pdf.f - knownSum.fatG;
  const c = pdf.c - knownSum.carbG;
  if (p < -tol || f < -tol || c < -tol) {
    return { ok: false, reason: 'A diferença deu negativa: algum item conhecido provavelmente foi casado errado.' };
  }
  const pp = Math.max(0, p);
  const ff = Math.max(0, f);
  const cc = Math.max(0, c);
  const kcalPdf = pdf.kcal - knownSum.kcal;
  const kcalAtwater = 4 * pp + 4 * cc + 9 * ff;
  const useKcalPdf = kcalPdf > 0 && Math.abs(kcalPdf - kcalAtwater) / Math.max(kcalPdf, kcalAtwater, 1) <= 0.25;
  const kcal = useKcalPdf ? kcalPdf : kcalAtwater;
  const k = 100 / unknownGrams;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return {
    ok: true,
    derived: { per100g: { k: Math.round(kcal * k), p: r1(pp * k), f: r1(ff * k), c: r1(cc * k), fi: null, na: null }, fromPdfKcal: useKcalPdf },
  };
}
