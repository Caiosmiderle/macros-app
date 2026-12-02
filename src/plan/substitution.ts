import type { DayItem, PlanItem } from '../db/schemas';
import { macrosFor, type Macros, type Per100g } from '../domain/nutrition';
import { itemMacros } from './totals';
import { normalize } from '../data/taco';

/** Um alimento que pode ser trocado: item do plano ou do dia. */
export type Swappable = Pick<PlanItem | DayItem, 'name' | 'key' | 'per100g' | 'grams' | 'unit' | 'qty' | 'free'> & {
  subs?: PlanItem['subs'] | null;
};

export type Group = 'carb' | 'fruit' | 'protein' | 'dairy' | 'fat' | 'legume' | 'veg';
export type PrimaryMacro = 'carb' | 'protein' | 'kcal';

/** Macro que a quantidade substituta iguala (respostas do usuário: proteína nos laticínios, kcal nas gorduras). */
export const PRIMARY: Record<Exclude<Group, 'veg'>, PrimaryMacro> = {
  carb: 'carb',
  fruit: 'carb',
  legume: 'carb',
  protein: 'protein',
  dairy: 'protein',
  fat: 'kcal',
};

export const DIVERGENCE_LIMIT = 0.15; // prescrita × calculada: acima disto mostra as duas
export const AMBER_KCAL = 0.1; // desvio de kcal acima de 10% vira atenção

const TACO_GROUP: Record<string, Group | null> = {
  'Cereais e derivados': 'carb',
  'Frutas e derivados': 'fruit',
  'Carnes e derivados': 'protein',
  'Pescados e frutos do mar': 'protein',
  'Ovos e derivados': 'protein',
  'Leite e derivados': 'dairy',
  'Gorduras e óleos': 'fat',
  'Nozes e sementes': 'fat',
  'Leguminosas e derivados': 'legume',
  'Verduras, hortaliças e derivados': 'veg',
  'Alimentos preparados': null,
  'Bebidas (alcoólicas e não alcoólicas)': null,
  'Miscelâneas': null,
  'Outros alimentos industrializados': null,
  'Produtos açucarados': null,
};

const TUBER = /\b(batata|mandioca|aipim|macaxeira|inhame|cara|mandioquinha|baroa|abobora|moranga|jerimum|milho)\b/;
const NAME_GROUPS: [RegExp, Group][] = [
  [/\b(arroz|macarrao|massa|pao|tapioca|aveia|cuscuz|farinha|torrada|polenta|batata|mandioca|aipim|inhame|abobora)\b/, 'carb'],
  [/\b(frango|carne|bovin|patinho|file|peito|peixe|atum|tilapia|salmao|abadejo|ovo|ovos|camarao|linguica|presunto|peru)\b/, 'protein'],
  [/\b(leite|queijo|iogurte|requeijao|ricota|mussarela|mozarela|whey|coalhada)\b/, 'dairy'],
  [/\b(azeite|oleo|manteiga|margarina|castanha|amendoim|nozes|pasta de amendoim)\b/, 'fat'],
  [/\b(feijao|lentilha|grao de bico|ervilha|soja)\b/, 'legume'],
  [/\b(banana|maca|laranja|uva|morango|manga|mamao|melancia|melao|abacaxi|pera|kiwi|goiaba|acerola|caqui|tamara|mirtilo|suco)\b/, 'fruit'],
];

/** Grupo de um alimento: pela categoria da TACO quando é da TACO; senão (cadastrado/marca) por palavras do nome. */
export function groupOf(food: { name: string; tacoCategory?: string | null }): Group | null {
  if (food.tacoCategory !== undefined && food.tacoCategory !== null && food.tacoCategory in TACO_GROUP) {
    const g = TACO_GROUP[food.tacoCategory];
    if (g === 'veg' && TUBER.test(normalize(food.name))) return 'carb';
    if (g === 'carb' && /\b(biscoito|bolo|cuca|pastel|pizza|salgadinho|waffle|cereal matinal|pipoca|doce)\b/.test(normalize(food.name))) return null;
    return g;
  }
  const n = normalize(food.name);
  for (const [re, g] of NAME_GROUPS) if (re.test(n)) return g;
  return null;
}

export interface Restrictions {
  noLactose: boolean;
  noGluten: boolean;
  noRedMeat: boolean;
}
export const NO_RESTRICTIONS: Restrictions = { noLactose: false, noGluten: false, noRedMeat: false };

const LACTOSE = /\b(leite|queijo|iogurte|requeijao|ricota|mussarela|mozarela|coalhada|creme de leite|petit suisse|doce de leite|nata|whey)\b/;
const LACTOSE_FREE = /(sem lactose|zero lactose|lacfree|delac|vegetal|coco|soja|amendoa|aveia)/;
const GLUTEN = /\b(trigo|pao|macarrao|massa|centeio|cevada|biscoito|torrada|bolo|cuscuz|seitan|farinha de trigo)\b/;
const RED_MEAT = /\b(bovin|boi|patinho|file mignon|contra|alcatra|acem|costela|maminha|cupim|picanha|carne|suin|porco|bisteca|lombo|linguica)\b/;

export interface RestrictionFlags {
  lactose: boolean;
  gluten: boolean;
  redMeat: boolean;
}
export function restrictionFlags(name: string): RestrictionFlags {
  const n = normalize(name);
  return {
    lactose: LACTOSE.test(n) && !LACTOSE_FREE.test(n),
    gluten: GLUTEN.test(n),
    redMeat: RED_MEAT.test(n) && !/\b(frango|peixe|ovo|atum|peru)\b/.test(n),
  };
}

export interface OptionDiff {
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
}

export interface SwapOption {
  source: 'prescribed' | 'calculated';
  name: string;
  key: string | null;
  per100g: Per100g | null;
  grams: number | null;
  unit: 'g' | 'ml';
  /** Medida caseira: a original (prescrita, só se não escalou) ou aproximada (calculada). */
  qtyText: string | null;
  macros: Macros | null;
  diff: OptionDiff | null;
  /** Desvio de kcal acima de 10% do original. */
  attention: boolean;
  /** Prescrita sem valores na base: não dá para trocar até resolver. */
  unresolved: boolean;
  /** Para prescritas: o que o cálculo do app daria (quando diverge mais de 15%). */
  calcGrams?: number | null;
  calcDivergence?: number | null;
  /** Rótulos de restrição (ex.: contém lactose) para o usuário ver. */
  flags: RestrictionFlags;
}

export function scaleFactor(item: Pick<Swappable, 'grams' | 'subs'>): number {
  if (!item.subs || !item.grams || item.subs.baseGrams <= 0) return 1;
  return item.grams / item.subs.baseGrams;
}

export function diffOf(a: Macros, base: Macros): OptionDiff {
  return { kcal: a.kcal - base.kcal, proteinG: a.proteinG - base.proteinG, carbG: a.carbG - base.carbG, fatG: a.fatG - base.fatG };
}

const attention = (d: OptionDiff, base: Macros): boolean => base.kcal > 0 && Math.abs(d.kcal) / base.kcal > AMBER_KCAL;

function primaryValue(m: Macros, p: PrimaryMacro): number {
  return p === 'carb' ? m.carbG : p === 'protein' ? m.proteinG : m.kcal;
}
function primaryPer100(v: Per100g, p: PrimaryMacro): number | null {
  return p === 'carb' ? v.c : p === 'protein' ? v.p : v.k;
}

export function householdText(grams: number, measures: { name: string; grams: number }[]): string | null {
  let best: { text: string; err: number } | null = null;
  for (const m of measures) {
    const qty = Math.round((grams / m.grams) * 2) / 2; // de meia em meia
    if (qty < 0.5 || qty > 12) continue;
    const err = Math.abs(qty * m.grams - grams) / grams;
    if (err > 0.12) continue;
    if (!best || err < best.err) best = { text: `≈ ${String(qty).replace('.', ',')} × ${m.name}`, err };
  }
  return best?.text ?? null;
}

function build(item: Swappable, alt: { name: string; key: string | null; per100g: Per100g | null; grams: number | null; unit: 'g' | 'ml'; qtyText: string | null }, source: SwapOption['source']): SwapOption {
  const base = itemMacros({ per100g: item.per100g, grams: item.grams, free: false });
  const macros = alt.per100g && alt.grams != null ? macrosFor(alt.per100g, alt.grams) : null;
  const diff = macros ? diffOf(macros, base) : null;
  return {
    source,
    ...alt,
    macros,
    diff,
    attention: diff ? attention(diff, base) : false,
    unresolved: alt.per100g == null || alt.grams == null,
    flags: restrictionFlags(alt.name),
  };
}

/** Opções prescritas: a lista da nutricionista escalada linearmente pela razão (quantidade do item ÷ base da lista). */
export function prescribedOptions(item: Swappable): SwapOption[] {
  if (!item.subs || item.grams == null) return [];
  const s = scaleFactor(item);
  return item.subs.alternatives.map((a) => {
    const grams = a.grams == null ? null : Math.round(a.grams * s * 10) / 10;
    return build(item, { name: a.name, key: a.key, per100g: a.per100g, grams, unit: a.unit, qtyText: s === 1 ? a.qty : null }, 'prescribed');
  });
}

export interface CalcFood {
  key: string;
  name: string;
  per100g: Per100g;
  tacoCategory?: string | null;
  measures?: { name: string; grams: number }[];
  custom?: boolean;
}

const RAW_WORD = /\b(cru|crua|crus|cruas)\b/;
const COOKED_WORD = /\b(cozido|cozida|grelhado|grelhada|assado|assada|refogado|refogada)\b/;
const JUNK = /\b(biscoito|bolo|pastel|pizza|salgadinho|sorvete|achocolatado|refrigerante|cerveja|vinho|cachaca|doce em|em calda|geleia|cocada|paçoca|pacoca|farofa|instantaneo|molho|caldo|extrato|po para|tablete|fritas?|milanesa|empanado|feijoada|linguica|salsicha|mortadela|bacon|presunto)\b/;

export interface CalcOptions {
  restrictions?: Restrictions;
  limit?: number;
  maxGrams?: number;
}

/** Opções calculadas: mesmo grupo, quantidade que iguala o macro principal; desvios dos outros macros ficam visíveis. */
export function calculatedOptions(item: Swappable, itemGroup: Group | null, pool: CalcFood[], opts: CalcOptions = {}): SwapOption[] {
  if (!itemGroup || itemGroup === 'veg' || item.grams == null || item.free || !item.per100g) return [];
  const primary = PRIMARY[itemGroup];
  const base = itemMacros({ per100g: item.per100g, grams: item.grams, free: false });
  const target = primaryValue(base, primary);
  if (target <= 0) return [];
  const r = opts.restrictions ?? NO_RESTRICTIONS;
  const max = opts.maxGrams ?? 700;
  const wantsCooked = COOKED_WORD.test(normalize(item.name));
  const out: { o: SwapOption; score: number }[] = [];
  for (const f of pool) {
    if (f.key === item.key) continue;
    if (groupOf({ name: f.name, tacoCategory: f.tacoCategory }) !== itemGroup) continue;
    const n = normalize(f.name);
    if (JUNK.test(n)) continue;
    if (wantsCooked && RAW_WORD.test(n) && !COOKED_WORD.test(n) && !['fruit', 'dairy', 'fat'].includes(itemGroup)) continue;
    const per = primaryPer100(f.per100g, primary);
    if (per == null || per <= 0) continue;
    if (f.per100g.k == null || f.per100g.p == null || f.per100g.c == null || f.per100g.f == null) continue;
    const grams = Math.round(((target / per) * 100) / 5) * 5 || 5;
    if (grams < 5 || grams > max) continue;
    const flags = restrictionFlags(f.name);
    if (r.noGluten && flags.gluten) continue;
    if (r.noRedMeat && flags.redMeat) continue;
    const opt = build(item, { name: f.name, key: f.key, per100g: f.per100g, grams, unit: item.unit, qtyText: f.measures ? householdText(grams, f.measures) : null }, 'calculated');
    if (!opt.diff) continue;
    // melhor = menor desvio total dos macros que NÃO são o principal (em kcal equivalentes)
    const score = Math.abs(opt.diff.kcal) + (primary !== 'protein' ? 4 * Math.abs(opt.diff.proteinG) : 0) + (primary !== 'carb' ? 4 * Math.abs(opt.diff.carbG) : 0) + 9 * Math.abs(opt.diff.fatG);
    // "preferir sem lactose": o que contém lactose vai para o fim da lista
    out.push({ o: opt, score: score + (r.noLactose && flags.lactose ? 10_000 : 0) });
  }
  out.sort((a, b) => a.score - b.score);
  return out.slice(0, opts.limit ?? 12).map((x) => x.o);
}

export interface MergedOptions {
  prescribed: SwapOption[];
  calculated: SwapOption[];
}

/**
 * Junta prescritas e calculadas. A prescrita sempre vem primeiro. Se o cálculo para o MESMO alimento difere
 * da prescrita em mais de 15%, a prescrita ganha o aviso "pelo cálculo seria X g" e o cálculo também aparece
 * na lista de calculadas (as duas à vista). Se difere pouco, o duplicado calculado some.
 */
export function mergeOptions(prescribed: SwapOption[], calculated: SwapOption[], limit = DIVERGENCE_LIMIT): MergedOptions {
  const calcByKey = new Map(calculated.filter((c) => c.key).map((c) => [c.key as string, c]));
  const keepCalc = new Set<string>();
  const marked = prescribed.map((p) => {
    const c = p.key ? calcByKey.get(p.key) : undefined;
    if (!c || p.grams == null || c.grams == null || p.grams <= 0) return p;
    const div = (c.grams - p.grams) / p.grams;
    if (Math.abs(div) > limit) {
      keepCalc.add(c.key as string);
      return { ...p, calcGrams: c.grams, calcDivergence: div };
    }
    return p;
  });
  const prescribedKeys = new Set(prescribed.map((p) => p.key).filter(Boolean) as string[]);
  return {
    prescribed: marked,
    calculated: calculated.filter((c) => !c.key || !prescribedKeys.has(c.key) || keepCalc.has(c.key)),
  };
}

/**
 * Aplica a troca: o item vira a opção escolhida. A lista de substituições do item novo continua válida:
 * o alimento original entra como alternativa e as demais são escaladas pela razão do item original,
 * com a base igual à quantidade nova (a escala linear segue consistente).
 */
export function applySwap<T extends Swappable>(item: T, option: SwapOption): T {
  if (option.grams == null) throw new Error('Opção sem quantidade');
  const s = scaleFactor(item);
  const origGrams = item.grams as number;
  const others = (item.subs?.alternatives ?? []).filter((a) => (option.key ? a.key !== option.key : a.name !== option.name));
  const scaled = others.map((a) => ({ ...a, grams: a.grams == null ? null : Math.round(a.grams * s * 10) / 10 }));
  const original = { name: item.name, matchedName: item.name, key: item.key, per100g: item.per100g, grams: origGrams, unit: item.unit, qty: item.qty };
  return {
    ...item,
    name: option.name,
    key: option.key,
    per100g: option.per100g,
    grams: option.grams,
    unit: option.unit,
    qty: option.qtyText,
    subs: { baseGrams: option.grams, alternatives: [original, ...scaled] },
  } as T;
}
