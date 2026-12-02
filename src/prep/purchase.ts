import type { Group } from '../plan/substitution';
import { cookedToRaw, type ResolvedYield } from './yields';

export type Aisle = 'Hortifruti' | 'Açougue e peixaria' | 'Mercearia' | 'Laticínios e ovos' | 'Padaria' | 'Outros';
export const AISLE_ORDER: Aisle[] = ['Hortifruti', 'Açougue e peixaria', 'Laticínios e ovos', 'Mercearia', 'Padaria', 'Outros'];

/** Corredor do mercado pela categoria da TACO (ou, sem ela, pelo grupo do alimento). */
export function aisleOf(tacoCategory: string | null, group: Group | null, name: string): Aisle {
  switch (tacoCategory) {
    case 'Frutas e derivados':
    case 'Verduras, hortaliças e derivados':
      return 'Hortifruti';
    case 'Carnes e derivados':
    case 'Pescados e frutos do mar':
      return 'Açougue e peixaria';
    case 'Leite e derivados':
    case 'Ovos e derivados':
      return 'Laticínios e ovos';
    case 'Cereais e derivados':
      return /\b(p[aã]o|torrada)\b/i.test(name) ? 'Padaria' : 'Mercearia';
    case 'Leguminosas e derivados':
    case 'Gorduras e óleos':
    case 'Nozes e sementes':
      return 'Mercearia';
  }
  if (group === 'fruit' || group === 'veg') return 'Hortifruti';
  if (group === 'protein') return 'Açougue e peixaria';
  if (group === 'dairy') return 'Laticínios e ovos';
  if (group === 'carb' || group === 'legume' || group === 'fat') return 'Mercearia';
  return 'Outros';
}

export interface DemandInput {
  key: string;
  name: string;
  /** Gramas (ou ml) que vão para o prato, já como no plano (cozido quando é o caso). */
  servedG: number;
  yield: ResolvedYield;
  aisle: Aisle;
}

export interface DemandLine {
  key: string;
  name: string;
  servedG: number;
  rawG: number;
  yield: ResolvedYield;
  aisle: Aisle;
}

/** Soma por alimento: o arroz do almoço e o do jantar viram UM cozimento. */
export function aggregateDemand(inputs: DemandInput[], wastePct = 5): DemandLine[] {
  const map = new Map<string, DemandLine>();
  for (const i of inputs) {
    if (!(i.servedG > 0)) continue;
    const cur = map.get(i.key);
    if (cur) cur.servedG += i.servedG;
    else map.set(i.key, { key: i.key, name: i.name, servedG: i.servedG, rawG: 0, yield: i.yield, aisle: i.aisle });
  }
  const k = 1 + Math.max(0, wastePct) / 100;
  return [...map.values()]
    .map((l) => ({ ...l, rawG: cookedToRaw(l.servedG, l.yield.factor) * k }))
    .sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle) || a.name.localeCompare(b.name));
}

export interface PackInfo {
  /** Peso da embalagem (g) que você compra. */
  packG: number | null;
  /** Preço por kg (R$), opcional. */
  pricePerKg: number | null;
}

export interface PurchaseLine extends DemandLine {
  /** Quanto falta comprar depois de descontar o que já existe (despensa). */
  toBuyG: number;
  packs: number | null;
  /** Sobra da embalagem depois da compra (g). */
  leftoverG: number | null;
  cost: number | null;
}

/** Quantidade a comprar, embalagens (arredonda para cima), sobra e custo (só com preço; sem preço fica null). */
export function purchasePlan(demand: DemandLine[], info: Record<string, PackInfo> = {}, pantryG: Record<string, number> = {}): PurchaseLine[] {
  return demand.map((d) => {
    const toBuyG = Math.max(0, d.rawG - (pantryG[d.key] ?? 0));
    const p = info[d.key];
    const packs = p?.packG && p.packG > 0 ? Math.max(0, Math.ceil(toBuyG / p.packG - 1e-9)) : null;
    const leftoverG = packs != null && p?.packG ? packs * p.packG - toBuyG : null;
    const boughtG = packs != null && p?.packG ? packs * p.packG : toBuyG;
    const cost = p?.pricePerKg != null && p.pricePerKg > 0 ? (boughtG / 1000) * p.pricePerKg : null;
    return { ...d, toBuyG, packs, leftoverG, cost };
  });
}

export interface CostSummary {
  total: number;
  /** Itens que entraram na soma. */
  priced: number;
  /** Itens sem preço (o total NÃO inclui estes). */
  unpriced: string[];
}

export function costSummary(lines: PurchaseLine[]): CostSummary {
  const priced = lines.filter((l) => l.cost != null);
  return { total: priced.reduce((s, l) => s + (l.cost as number), 0), priced: priced.length, unpriced: lines.filter((l) => l.cost == null).map((l) => l.name) };
}

/** Custo de UMA marmita (consumo proporcional, não a embalagem inteira). Itens sem preço ficam fora e são listados. */
export function marmitaCost(items: { key: string; name: string; rawG: number }[], info: Record<string, PackInfo>): { cost: number; missing: string[] } {
  let cost = 0;
  const missing: string[] = [];
  for (const i of items) {
    const p = info[i.key]?.pricePerKg;
    if (p == null || p <= 0) missing.push(i.name);
    else cost += (i.rawG / 1000) * p;
  }
  return { cost, missing };
}

/** R$ por grama de proteína (null sem preço ou sem proteína). */
export function costPerGramProtein(pricePerKg: number | null, proteinPer100g: number | null): number | null {
  if (pricePerKg == null || proteinPer100g == null || proteinPer100g <= 0) return null;
  return pricePerKg / 1000 / (proteinPer100g / 100);
}

export interface HorizonOption {
  days: number;
  wastePct: number | null;
  totalLeftoverG: number;
}

/**
 * Compara horizontes de preparo (em dias) pela sobra de embalagem: menor sobra proporcional ao total comprado.
 * `demandFor(days)` devolve a demanda daquele horizonte. Sem tamanho de embalagem, a sobra é null.
 */
export function bestHorizon(candidates: number[], demandFor: (days: number) => DemandLine[], info: Record<string, PackInfo>): { options: HorizonOption[]; best: number | null } {
  const options = candidates.map((days) => {
    const lines = purchasePlan(demandFor(days), info);
    const withPack = lines.filter((l) => l.leftoverG != null);
    if (!withPack.length) return { days, wastePct: null, totalLeftoverG: 0 };
    const leftover = withPack.reduce((s, l) => s + (l.leftoverG as number), 0);
    const bought = withPack.reduce((s, l) => s + l.toBuyG + (l.leftoverG as number), 0);
    return { days, wastePct: bought > 0 ? (leftover / bought) * 100 : 0, totalLeftoverG: leftover };
  });
  const comparable = options.filter((o) => o.wastePct != null);
  const best = comparable.length ? comparable.reduce((a, b) => ((a.wastePct as number) <= (b.wastePct as number) ? a : b)).days : null;
  return { options, best };
}
