import { normalize } from '../data/taco';

/**
 * Fator de rendimento = peso COZIDO ÷ peso CRU (arroz ~2,5; frango ~0,72).
 * Os padrões são aproximados e rotulados assim; o usuário calibra pesando cru e cozido.
 */
export type YieldOrigin = 'default' | 'calibrated' | 'manual';

export interface YieldInfo {
  factor: number;
  origin: YieldOrigin;
  /** Texto para o usuário ("aproximado", "calibrado por você"). */
  label: string;
}

const COOKED = /\b(cozido|cozida|grelhado|grelhada|assado|assada|refogado|refogada|vapor)\b/;

const DEFAULTS: { re: RegExp; factor: number; what: string }[] = [
  { re: /\barroz\b/, factor: 2.5, what: 'arroz' },
  { re: /\b(feijao|lentilha|ervilha)\b/, factor: 2.3, what: 'leguminosa' },
  { re: /\bgrao de bico\b/, factor: 2.2, what: 'grão-de-bico' },
  { re: /\b(macarrao|massa|espaguete)\b/, factor: 2.2, what: 'massa' },
  { re: /\b(frango|peru|peito)\b/, factor: 0.72, what: 'frango/ave' },
  { re: /\b(bovin|patinho|file mignon|alcatra|acem|carne|contra|maminha)\b/, factor: 0.7, what: 'carne bovina' },
  { re: /\b(peixe|abadejo|tilapia|merluza|salmao|atum)\b/, factor: 0.8, what: 'peixe' },
  { re: /\b(batata|mandioca|aipim|inhame|batata doce|baroa)\b/, factor: 0.95, what: 'tubérculo' },
  { re: /\b(abobora|moranga)\b/, factor: 0.95, what: 'abóbora' },
  { re: /\bovo\b/, factor: 1, what: 'ovo' },
  { re: /\b(legume|legumes|salada|brocolis|cenoura|couve|vagem|chuchu|abobrinha)\b/, factor: 0.9, what: 'legumes' },
];

export const isCookedName = (name: string): boolean => COOKED.test(normalize(name));

/** Fator padrão aproximado, ou null quando o alimento cozido não tem padrão (o app avisa em vez de chutar). */
export function defaultYield(name: string): { factor: number; what: string } | null {
  const n = normalize(name);
  for (const d of DEFAULTS) if (d.re.test(n)) return { factor: d.factor, what: d.what };
  return null;
}

export interface ResolvedYield {
  factor: number;
  origin: YieldOrigin | 'none';
  /** Alimento que não cozinha (banana, pão, azeite): fator 1, sem aviso. */
  raw: boolean;
  /** Cozido sem padrão nem calibração: fator 1 + aviso "sem fator de cocção, confira". */
  missing: boolean;
  label: string;
}

/** Fator de um alimento: calibrado/manual do usuário > padrão aproximado > 1 (sem aviso se não cozinha). */
export function resolveYield(name: string, saved?: { factor: number; origin: YieldOrigin } | null): ResolvedYield {
  if (saved && saved.factor > 0) {
    return { factor: saved.factor, origin: saved.origin, raw: false, missing: false, label: saved.origin === 'calibrated' ? 'calibrado por você' : 'definido por você' };
  }
  const d = defaultYield(name);
  if (d && (isCookedName(name) || d.factor > 1 || d.what === 'legumes')) {
    return { factor: d.factor, origin: 'default', raw: false, missing: false, label: `aproximado (${d.what})` };
  }
  if (isCookedName(name)) return { factor: 1, origin: 'none', raw: false, missing: true, label: 'sem fator de cocção: confira' };
  return { factor: 1, origin: 'none', raw: true, missing: false, label: 'não cozinha' };
}

export const cookedToRaw = (cookedG: number, factor: number): number => (factor > 0 ? cookedG / factor : cookedG);
export const rawToCooked = (rawG: number, factor: number): number => rawG * factor;

export type Calibration = { ok: true; factor: number } | { ok: false; reason: string };

/** Calibra o fator pesando o cru e o cozido do mesmo lote. */
export function calibrateYield(rawG: number, cookedG: number): Calibration {
  if (!(rawG > 0) || !(cookedG > 0)) return { ok: false, reason: 'Informe os dois pesos (maiores que zero).' };
  const f = cookedG / rawG;
  if (f < 0.3 || f > 5) return { ok: false, reason: 'Esse rendimento é improvável: confira os pesos.' };
  return { ok: true, factor: Math.round(f * 1000) / 1000 };
}
