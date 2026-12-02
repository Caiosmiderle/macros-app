import type { Per100g } from '../domain/nutrition';

export interface TacoFood extends Per100g {
  id: number;
  /** Nome oficial na TACO. */
  n: string;
  /** Grupo da TACO. */
  g: string;
}

export interface TacoData {
  source: string;
  basis: string;
  count: number;
  foods: TacoFood[];
}

let cache: Promise<TacoData> | null = null;

/** Carrega a base TACO sob demanda (chunk separado, vai para o cache offline do PWA). */
export function loadTaco(): Promise<TacoData> {
  cache ??= import('./taco.json').then((m) => m.default as unknown as TacoData);
  return cache;
}

/** minúsculas e sem acentos, para busca tolerante. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** Todos os termos precisam aparecer; começo de palavra e nome curto pontuam melhor. */
export function searchFoods(foods: TacoFood[], query: string, limit = 30): TacoFood[] {
  return rankByTerms(foods, (f) => f.n, query, limit);
}

export function rankByTerms<T>(items: T[], nameOf: (x: T) => string, query: string, limit = 30): T[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored: { f: T; score: number }[] = [];
  for (const f of items) {
    const name = normalize(nameOf(f));
    let score = 0;
    let ok = true;
    for (const t of terms) {
      const i = name.indexOf(t);
      if (i < 0) {
        ok = false;
        break;
      }
      score += i === 0 ? 0 : name[i - 1] === ' ' || name[i - 1] === ',' ? 2 : 6;
    }
    if (ok) scored.push({ f, score: score + name.length / 100 });
  }
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, limit).map((x) => x.f);
}
