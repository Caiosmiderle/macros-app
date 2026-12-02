import { normalize } from '../data/taco';

export interface PoolFood {
  key: string;
  name: string;
  /** Alimento cadastrado pelo usuário (tem prioridade sobre a TACO). */
  custom?: boolean;
}

export interface Candidate<T extends PoolFood = PoolFood> {
  food: T;
  score: number;
  confidence: 'high' | 'medium';
}

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'em', 'com', 'e', 'a', 'o', 'para', 'un', 'tipo']);
const COOKED = new Set(['cozido', 'cozida', 'grelhado', 'grelhada', 'assado', 'assada', 'refogado', 'refogada']);
const RAW = new Set(['cru', 'crua']);
/** Adjetivos genéricos: casar só por eles não vale ("pitaia branca" ≠ "cocada branca"). */
const GENERIC = new Set(['branco', 'branca', 'preto', 'preta', 'integral', 'natural', 'light', 'zero', 'doce', 'grande', 'pequeno', 'pequena', 'medio', 'media', 'vermelho', 'vermelha', 'verde', 'amarelo', 'amarela']);

export function tokens(s: string): string[] {
  return normalize(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((t) => t && !STOP.has(t));
}

const stem = (t: string) => (t.length > 4 && t.endsWith('s') ? t.slice(0, -1) : t);

export interface ScoreDetail {
  score: number;
  /** Fração dos termos buscados presentes no nome da base (0 a 1). */
  coverage: number;
  /** Pediu cozido/grelhado/assado e o candidato é "cru". */
  prepMismatch: boolean;
}

/**
 * Pontua o quanto o nome da base cobre o termo buscado.
 * - cobertura = fração dos termos presentes (palavra inteira ou prefixo de 4+ letras)
 * - penaliza "cru" quando se pediu cozido/grelhado/assado (erro clássico de casamento)
 * - penaliza levemente nomes muito mais longos que a busca (só desempata; não rebaixa a confiança)
 */
export function scoreDetail(query: string, candidate: string): ScoreDetail {
  const q = tokens(query).map(stem);
  const c = tokens(candidate).map(stem);
  const none = { score: 0, coverage: 0, prepMismatch: false };
  if (!q.length || !c.length) return none;
  const present = (t: string) => c.some((x) => x === t || (t.length >= 4 && x.startsWith(t)) || (x.length >= 4 && t.startsWith(x)));
  const hit = q.filter(present).length;
  const distinctive = q.filter((t) => !GENERIC.has(t) && !COOKED.has(t) && !RAW.has(t));
  if (distinctive.length > 0 && !distinctive.some(present)) return none;
  const coverage = hit / q.length;
  const wantsCooked = q.some((t) => COOKED.has(t));
  const candRaw = c.some((t) => RAW.has(t));
  const candCooked = c.some((t) => COOKED.has(t));
  const prepMismatch = wantsCooked && candRaw && !candCooked;
  const extra = Math.max(0, c.length - q.length);
  const score = coverage - (prepMismatch ? 0.6 : 0) - Math.min(0.15, extra * 0.02);
  return { score, coverage, prepMismatch };
}

export const scoreName = (query: string, candidate: string): number => scoreDetail(query, candidate).score;

/** Melhores candidatos (cadastrados primeiro em empate). `high` = todos os termos cobertos, sem erro de preparo. */
export function rankCandidates<T extends PoolFood>(query: string, pool: T[], limit = 6): Candidate<T>[] {
  const out: Candidate<T>[] = [];
  for (const food of pool) {
    const d = scoreDetail(query, food.name);
    if (d.score < 0.5 - 0.15) continue;
    if (d.coverage < 0.5) continue;
    const score = d.score + (food.custom ? 0.001 : 0);
    out.push({ food, score, confidence: d.coverage === 1 && !d.prepMismatch ? 'high' : 'medium' });
  }
  out.sort((a, b) => b.score - a.score || a.food.name.length - b.food.name.length);
  return out.slice(0, limit);
}
