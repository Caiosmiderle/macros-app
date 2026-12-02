import { describe, expect, it } from 'vitest';
import { loadTaco } from '../data/taco';
import type { PlanItem } from '../db/schemas';
import { macrosFor } from '../domain/nutrition';
import {
  applySwap, calculatedOptions, groupOf, householdText, mergeOptions, prescribedOptions, restrictionFlags, scaleFactor, type CalcFood, type Swappable,
} from './substitution';

const rice = { k: 128, p: 2.5, f: 0.2, c: 28.1, fi: null, na: null };
const potato = { k: 52, p: 1.2, f: 0, c: 11.9, fi: null, na: null };
const banana = { k: 98, p: 1.3, f: 0.1, c: 26, fi: null, na: null };
const apple = { k: 63, p: 0.2, f: 0.2, c: 16.6, fi: null, na: null };

const alt = (name: string, grams: number | null, per100g: typeof rice | null, key: string | null = name, qty: string | null = null) => ({ name, matchedName: name, key, per100g, grams, unit: 'g' as const, qty });

function item(grams: number, baseGrams: number, alternatives = [alt('batata', 350, potato)]): Swappable & PlanItem {
  return { id: 'i', name: 'Arroz', matchedName: 'Arroz', key: 'taco:3', per100g: rice, grams, unit: 'g', qty: '7 colheres', free: false, alert: null, subs: { baseGrams, alternatives } };
}

describe('escala linear das substituições prescritas', () => {
  it('quantidade igual à base → fator 1 e medida caseira original preservada', () => {
    const o = prescribedOptions(item(175, 175, [alt('batata', 350, potato, 'taco:91', '1 prato')]));
    expect(o[0].grams).toBe(350);
    expect(o[0].qtyText).toBe('1 prato');
  });
  it('dobrar a quantidade dobra todas as alternativas (banana 65 g → 130 g)', () => {
    const it2 = { ...item(130, 65, [alt('maçã', 104, apple), alt('uva', 120, null)]), name: 'Banana', per100g: banana };
    expect(scaleFactor(it2)).toBe(2);
    const o = prescribedOptions(it2);
    expect(o.map((x) => x.grams)).toEqual([208, 240]);
    expect(o[0].qtyText).toBeNull(); // o texto "1,3 un" não vale mais depois de escalar
  });
  it('quantidade diferente da base da lista (200 g contra base 240 g) escala pela razão', () => {
    const o = prescribedOptions(item(200, 240, [alt('batata', 500, potato)]));
    expect(o[0].grams).toBeCloseTo(416.7, 1);
  });
  it('diferença contra o original é calculada em kcal e macros', () => {
    const o = prescribedOptions(item(175, 175, [alt('batata', 350, potato)]))[0];
    const orig = macrosFor(rice, 175);
    expect(o.diff!.kcal).toBeCloseTo(350 * 0.52 - orig.kcal, 5);
    expect(o.diff!.carbG).toBeCloseTo(350 * 0.119 - orig.carbG, 5);
  });
  it('alternativa sem valores na base fica "sem resolver" (não troca às cegas)', () => {
    const o = prescribedOptions(item(175, 175, [alt('mirtilo', 105, null, null)]))[0];
    expect(o.unresolved).toBe(true);
    expect(o.macros).toBeNull();
  });
  it('bordas: sem lista, sem quantidade ou base zero', () => {
    expect(prescribedOptions({ ...item(175, 175), subs: null })).toEqual([]);
    expect(prescribedOptions({ ...item(175, 175), grams: null })).toEqual([]);
    expect(scaleFactor({ grams: 100, subs: { baseGrams: 0, alternatives: [] } as never })).toBe(1);
  });
  it('desvio acima de 10% em kcal marca atenção; abaixo, não', () => {
    const near = prescribedOptions(item(175, 175, [alt('x', 175, { ...rice, k: 130 })]))[0];
    const far = prescribedOptions(item(175, 175, [alt('y', 175, { ...rice, k: 90 })]))[0];
    expect(near.attention).toBe(false);
    expect(far.attention).toBe(true);
  });
});

describe('grupos', () => {
  it('categoria da TACO define o grupo; tubérculo de "verduras" vira fonte de carboidrato', () => {
    expect(groupOf({ name: 'Arroz, tipo 1, cozido', tacoCategory: 'Cereais e derivados' })).toBe('carb');
    expect(groupOf({ name: 'Batata, inglesa, cozida', tacoCategory: 'Verduras, hortaliças e derivados' })).toBe('carb');
    expect(groupOf({ name: 'Alface, crespa, crua', tacoCategory: 'Verduras, hortaliças e derivados' })).toBe('veg');
    expect(groupOf({ name: 'Banana, prata, crua', tacoCategory: 'Frutas e derivados' })).toBe('fruit');
    expect(groupOf({ name: 'Biscoito, doce', tacoCategory: 'Cereais e derivados' })).toBeNull();
    expect(groupOf({ name: 'Feijoada', tacoCategory: 'Alimentos preparados' })).toBeNull();
  });
  it('cadastrado/marca sem categoria: pelo nome', () => {
    expect(groupOf({ name: 'Whey protein isolado' })).toBe('dairy');
    expect(groupOf({ name: 'Peito de frango' })).toBe('protein');
    expect(groupOf({ name: 'Produto misterioso' })).toBeNull();
  });
  it('restrições por nome (lactose, glúten, carne vermelha)', () => {
    expect(restrictionFlags('Queijo, mozarela').lactose).toBe(true);
    expect(restrictionFlags('Queijo minas sem lactose').lactose).toBe(false);
    expect(restrictionFlags('Pão, trigo, francês').gluten).toBe(true);
    expect(restrictionFlags('Carne, bovina, patinho').redMeat).toBe(true);
    expect(restrictionFlags('Frango, peito').redMeat).toBe(false);
  });
});

async function pool(): Promise<CalcFood[]> {
  const t = await loadTaco();
  return t.foods.map((f) => ({ key: `taco:${f.id}`, name: f.n, tacoCategory: f.g, per100g: { k: f.k, p: f.p, f: f.f, c: f.c, fi: f.fi, na: f.na } }));
}

describe('opções calculadas (com a TACO)', () => {
  it('arroz 175 g: alternativas de carboidrato iguais em carbo, sem cru, sem biscoito', async () => {
    const rice175 = { ...item(175, 175), name: 'Arroz branco cozido' };
    const target = macrosFor(rice, 175).carbG;
    const opts = calculatedOptions(rice175, 'carb', await pool());
    expect(opts.length).toBeGreaterThan(5);
    for (const o of opts) {
      expect(Math.abs(o.macros!.carbG - target)).toBeLessThan(target * 0.06 + 1); // arredondamento de 5 g
      expect(o.name).not.toMatch(/cru/i);
      expect(o.name).not.toMatch(/biscoito|bolo/i);
      expect(o.source).toBe('calculated');
    }
    expect(opts.some((o) => /Batata, inglesa, cozida/.test(o.name))).toBe(true);
  });
  it('proteína (frango 150 g): iguala proteína e não oferece vegetais', async () => {
    const p = await pool();
    const chicken: Swappable = { name: 'Peito de frango cozido', key: 'taco:408', per100g: { k: 163, p: 31.5, f: 3.2, c: 0, fi: null, na: null }, grams: 150, unit: 'g', qty: null, free: false };
    const opts = calculatedOptions(chicken, 'protein', p);
    const target = 150 * 0.315;
    expect(opts.length).toBeGreaterThan(3);
    for (const o of opts) expect(Math.abs(o.macros!.proteinG - target)).toBeLessThan(target * 0.06 + 1);
    expect(calculatedOptions(chicken, 'veg', p)).toEqual([]);
  });
  it('"sem carne vermelha" tira bovinos; "sem glúten" tira trigo', async () => {
    const p = await pool();
    const chicken: Swappable = { name: 'Peito de frango cozido', key: 'taco:408', per100g: { k: 163, p: 31.5, f: 3.2, c: 0, fi: null, na: null }, grams: 150, unit: 'g', qty: null, free: false };
    const noRed = calculatedOptions(chicken, 'protein', p, { restrictions: { noLactose: false, noGluten: false, noRedMeat: true }, limit: 40 });
    expect(noRed.every((o) => !/bovina/i.test(o.name))).toBe(true);
    const noGl = calculatedOptions({ ...item(175, 175), name: 'Arroz cozido' }, 'carb', p, { restrictions: { noLactose: false, noGluten: true, noRedMeat: false }, limit: 60 });
    expect(noGl.every((o) => !/trigo|pão|macarrão/i.test(o.name))).toBe(true);
  });
  it('"preferir sem lactose" rebaixa laticínios com lactose para o fim, sem escondê-los', async () => {
    const p = await pool();
    const milk: Swappable = { name: 'Leite em pó', key: 'taco:459', per100g: { k: 497, p: 25.4, f: 26.9, c: 39.2, fi: null, na: null }, grams: 27, unit: 'g', qty: null, free: false };
    const off = calculatedOptions(milk, 'dairy', p, { limit: 50 });
    const on = calculatedOptions(milk, 'dairy', p, { limit: 50, restrictions: { noLactose: true, noGluten: false, noRedMeat: false } });
    expect(on.length).toBe(off.length);
    const firstLactose = on.findIndex((o) => o.flags.lactose);
    const lastFree = on.map((o) => o.flags.lactose).lastIndexOf(false);
    if (firstLactose >= 0 && lastFree >= 0) expect(firstLactose).toBeGreaterThan(lastFree);
  });
  it('item sem grupo, sem valores ou à vontade não gera opções', async () => {
    const p = await pool();
    expect(calculatedOptions(item(175, 175), null, p)).toEqual([]);
    expect(calculatedOptions({ ...item(175, 175), per100g: null }, 'carb', p)).toEqual([]);
    expect(calculatedOptions({ ...item(175, 175), free: true }, 'carb', p)).toEqual([]);
  });
  it('medida caseira aproximada só quando o erro é pequeno', () => {
    const ms = [{ name: 'colher de sopa', grams: 25 }, { name: 'unidade', grams: 75 }];
    expect(householdText(175, ms)).toBe('≈ 7 × colher de sopa');
    expect(householdText(113, ms)).toMatch(/× (unidade|colher)/);
    expect(householdText(3, ms)).toBeNull();
  });
});

describe('prescrita × calculada', () => {
  const base = item(175, 175, [alt('batata', 350, potato, 'taco:91')]);
  const presc = prescribedOptions(base);
  const calcPotato = { ...presc[0], source: 'calculated' as const, grams: 410 };
  it('divergência acima de 15%: prescrita primeiro, com o aviso do cálculo, e as duas à vista', () => {
    const m = mergeOptions(presc, [calcPotato]);
    expect(m.prescribed[0].calcGrams).toBe(410);
    expect(m.prescribed[0].calcDivergence).toBeCloseTo(60 / 350, 5);
    expect(m.calculated).toHaveLength(1);
  });
  it('divergência pequena: o duplicado calculado some e não há aviso', () => {
    const m = mergeOptions(presc, [{ ...calcPotato, grams: 360 }]);
    expect(m.prescribed[0].calcGrams).toBeUndefined();
    expect(m.calculated).toHaveLength(0);
  });
  it('exatamente 15% não conta como divergência', () => {
    const m = mergeOptions(presc, [{ ...calcPotato, grams: 402.5 }]);
    expect(m.prescribed[0].calcGrams).toBeUndefined();
  });
  it('calculada de outro alimento permanece', () => {
    const other = { ...calcPotato, key: 'taco:999', name: 'outra' };
    expect(mergeOptions(presc, [other]).calculated).toHaveLength(1);
  });
});

describe('aplicar a troca', () => {
  it('o item vira a opção e a lista continua consistente (original entra como alternativa)', () => {
    const base = item(175, 175, [alt('batata', 350, potato, 'taco:91'), alt('mandioca', 140, { ...rice, k: 125, c: 30.1 }, 'taco:129')]);
    const opt = prescribedOptions(base)[0];
    const swapped = applySwap(base, opt);
    expect(swapped.key).toBe('taco:91');
    expect(swapped.grams).toBe(350);
    expect(swapped.subs!.baseGrams).toBe(350);
    expect(swapped.subs!.alternatives.map((a) => a.name)).toEqual(['Arroz', 'mandioca']);
    // trocar de volta pelo arroz devolve ~175 g (a lista é reversível)
    const back = prescribedOptions(swapped)[0];
    expect(back.grams).toBe(175);
    expect(applySwap(swapped, back).key).toBe('taco:3');
  });
  it('troca por calculada: também cria a lista a partir do original', () => {
    const base = { ...item(175, 175, []), subs: null } as Swappable;
    const opt = { source: 'calculated' as const, name: 'Batata', key: 'taco:91', per100g: potato, grams: 410, unit: 'g' as const, qtyText: '≈ 2 × prato', macros: null, diff: null, attention: false, unresolved: false, flags: { lactose: false, gluten: false, redMeat: false } };
    const swapped = applySwap(base, opt);
    expect(swapped.grams).toBe(410);
    expect(swapped.qty).toBe('≈ 2 × prato');
    expect(swapped.subs!.alternatives[0].grams).toBe(175);
  });
  it('opção sem quantidade não pode ser aplicada', () => {
    const opt = prescribedOptions(item(175, 175, [alt('x', null, potato)]))[0];
    expect(() => applySwap(item(175, 175), opt)).toThrow();
  });
  it('não altera o item original', () => {
    const base = item(175, 175);
    applySwap(base, prescribedOptions(base)[0]);
    expect(base.key).toBe('taco:3');
  });
});

import { replaceInDayItems, replaceInPlan } from './swapApply';
import type { DayItem, Plan } from '../db/schemas';

describe('aplicar a troca no dia e no plano', () => {
  const base = item(175, 175, [alt('batata', 350, potato, 'taco:91')]);
  const swapped = applySwap(base, prescribedOptions(base)[0]);
  const day: DayItem[] = [
    { itemId: 'i', name: 'Arroz', key: 'taco:3', per100g: rice, grams: 175, unit: 'g', qty: '7', free: false },
    { itemId: 'j', name: 'Outro', key: 'taco:9', per100g: rice, grams: 50, unit: 'g', qty: null, free: false },
  ];
  it('no dia: troca só o item certo e preserva o itemId', () => {
    const r = replaceInDayItems(day, 'i', swapped);
    expect(r[0]).toMatchObject({ itemId: 'i', key: 'taco:91', grams: 350 });
    expect(r[1].key).toBe('taco:9');
    expect(day[0].key).toBe('taco:3'); // original intacto
  });
  it('no plano: troca permanente e tira o alerta da quantidade original', () => {
    const plan: Plan = { name: 'P', prescribedOn: null, createdAt: '2026-12-01T00:00:00Z', meals: [{ id: 'm', name: 'M', time: '12:00', note: null, defaultOptionId: 'o', rules: [], options: [{ id: 'o', label: 'O', pdf: null, items: [{ ...base, alert: 'confirmar' }] }] }] };
    const r = replaceInPlan(plan, 'm', 'o', 'i', swapped);
    expect(r.meals[0].options[0].items[0]).toMatchObject({ key: 'taco:91', grams: 350, alert: null });
    expect(plan.meals[0].options[0].items[0].alert).toBe('confirmar');
  });
});
