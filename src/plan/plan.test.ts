import { describe, expect, it } from 'vitest';
import { loadTaco } from '../data/taco';
import type { DayItem, Plan, PlanRule } from '../db/schemas';
import { macrosFor } from '../domain/nutrition';
import { buildDraft, deriveForOption, draftToPlan, summarize, type PoolEntry } from './draft';
import { parsePlanImport, type PlanImport } from './importSchema';
import { rankCandidates, scoreName } from './match';
import { applyRule } from './rules';
import { dayTotalFor, defaultCombination, itemMacros, optionTotals, toDayItems } from './totals';
import { compareToPdf, deriveUnknown } from './validate';

async function pool(): Promise<PoolEntry[]> {
  const t = await loadTaco();
  return t.foods.map((f) => ({ key: `taco:${f.id}`, name: f.n, per100g: { k: f.k, p: f.p, f: f.f, c: f.c, fi: f.fi, na: f.na } }));
}

const food = (k: number, p: number, f: number, c: number) => ({ k, p, f, c, fi: null, na: null });
const item = (id: string, grams: number | null, per100g: ReturnType<typeof food> | null, free = false) => ({
  id, name: id, matchedName: id, key: `taco:${id}`, per100g, grams, unit: 'g' as const, qty: null, free, alert: null, subs: null,
});

const plan: Plan = {
  name: 'teste', prescribedOn: null, createdAt: '2026-12-01T00:00:00Z',
  meals: [
    { id: 'm1', name: 'A', time: '07:00', note: null, defaultOptionId: 'm1o1', rules: [], options: [
      { id: 'm1o1', label: 'Opção 1', pdf: null, items: [item('a', 100, food(100, 10, 1, 10))] },
      { id: 'm1o2', label: 'Opção 2', pdf: null, items: [item('b', 200, food(50, 5, 0, 5))] },
    ] },
    { id: 'm2', name: 'B', time: '12:00', note: null, defaultOptionId: 'm2o1', rules: [], options: [
      { id: 'm2o1', label: 'Única', pdf: null, items: [item('c', 150, food(200, 20, 5, 0)), item('free', null, null, true)] },
    ] },
  ],
};

describe('soma por combinação de opções', () => {
  it('combinação padrão = opção 1 de cada refeição', () => {
    expect(defaultCombination(plan)).toEqual({ m1: 'm1o1', m2: 'm2o1' });
    expect(dayTotalFor(plan).kcal).toBeCloseTo(100 + 300, 5);
  });
  it('trocar a opção de uma refeição muda só a parte dela', () => {
    const t = dayTotalFor(plan, { m1: 'm1o2', m2: 'm2o1' });
    expect(t.kcal).toBeCloseTo(100 + 300, 5); // 200 g × 50/100 = 100
    expect(t.proteinG).toBeCloseTo(10 + 30, 5);
  });
  it('"à vontade" não entra e não é sinalizado como faltando', () => {
    const o = plan.meals[1].options[0];
    expect(optionTotals(o).kcal).toBeCloseTo(300, 5);
    expect(optionTotals(o).missing).toEqual([]);
  });
  it('item sem valores soma zero mas é sinalizado, nunca chutado', () => {
    const m = itemMacros({ per100g: null, grams: 100, free: false });
    expect(m.kcal).toBe(0);
    expect(m.missing).toContain('kcal');
  });
  it('opção inexistente na escolha cai na padrão', () => {
    expect(dayTotalFor(plan, { m1: 'xx', m2: 'm2o1' }).kcal).toBeCloseTo(400, 5);
  });
  it('plano vazio de itens → zero', () => {
    const empty: Plan = { ...plan, meals: [{ ...plan.meals[0], options: [{ ...plan.meals[0].options[0], items: [] }] }] };
    expect(dayTotalFor(empty).kcal).toBe(0);
  });
});

describe('casamento com a TACO', () => {
  it('nome do PDF encontra o alimento certo', async () => {
    const p = await pool();
    expect(rankCandidates('Feijão preto cozido', p)[0].food.name).toBe('Feijão, preto, cozido');
    expect(rankCandidates('Peito de frango sem pele cozido', p)[0].food.name).toBe('Frango, peito, sem pele, cozido');
    expect(rankCandidates('Pão francês', p)[0].food.name).toBe('Pão, trigo, francês');
  });
  it('pedir cozido não casa com cru', async () => {
    const p = await pool();
    const r = rankCandidates('Macarrão integral cozido', p);
    expect(r.every((c) => !/cru/i.test(c.food.name) || c.confidence !== 'high')).toBe(true);
    expect(scoreName('arroz cozido', 'Arroz, integral, cru')).toBeLessThan(scoreName('arroz cozido', 'Arroz, integral, cozido'));
  });
  it('alimento que não existe na base não casa', async () => {
    const p = await pool();
    expect(rankCandidates('Pitaia branca', p)).toEqual([]);
    expect(rankCandidates('Mirtilo', p)).toEqual([]);
  });
  it('termos parciais viram "medium", nunca "high"', async () => {
    const p = await pool();
    const r = rankCandidates('creme de ricota', p);
    expect(r.length).toBeGreaterThan(0);
    expect(r[0].confidence).toBe('medium');
  });
});

describe('validação cruzada com o PDF', () => {
  const calc = macrosFor(food(100, 10, 5, 10), 100);
  it('dentro de 10% não alerta', () => {
    const r = compareToPdf(calc, { kcal: 105, p: 10.5, f: 5, c: 10 });
    expect(r.hasAlert).toBe(false);
  });
  it('acima de 10% em kcal alerta', () => {
    expect(compareToPdf(calc, { kcal: 150, p: 10, f: 5, c: 10 }).rows[0].alert).toBe(true);
  });
  it('macro minúsculo (<1 g de diferença) não gera alarme falso', () => {
    const r = compareToPdf(macrosFor(food(10, 0.1, 0.3, 1), 100), { kcal: 10, p: 0.2, f: 0.1, c: 1 });
    expect(r.rows.find((x) => x.label === 'Gordura')!.alert).toBe(false);
  });
  it('macro com diferença grande e acima do ruído alerta', () => {
    const r = compareToPdf(macrosFor(food(100, 10, 5, 10), 100), { kcal: 100, p: 20, f: 5, c: 10 });
    expect(r.rows.find((x) => x.label === 'Proteína')!.alert).toBe(true);
  });
});

describe('dedução de item de marca pela diferença', () => {
  const known = macrosFor(food(100, 10, 1, 10), 100);
  it('1 desconhecido: calcula por 100 g', () => {
    const r = deriveUnknown(known, { kcal: 300, p: 40, f: 6, c: 30 }, 50, 1);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.derived.per100g.p).toBe(60); // (40−10)/50×100
      expect(r.derived.per100g.c).toBe(40);
      expect(r.derived.per100g.f).toBe(10);
    }
  });
  it('2 desconhecidos: indeterminado, pede rótulo', () => {
    const r = deriveUnknown(known, { kcal: 300, p: 40, f: 6, c: 30 }, 50, 2);
    expect(r.ok).toBe(false);
  });
  it('diferença negativa: acusa casamento errado', () => {
    const r = deriveUnknown(known, { kcal: 300, p: 5, f: 6, c: 30 }, 50, 1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/negativa/);
  });
  it('sem quantidade: recusa', () => {
    expect(deriveUnknown(known, { kcal: 300, p: 40, f: 6, c: 30 }, 0, 1).ok).toBe(false);
  });
});

describe('regra da nutricionista', () => {
  const rule: PlanRule = {
    id: 'r', text: 'Sem feijão, adicione...', removeItemIds: ['feijao'],
    addChoices: [
      { label: '+50 g de arroz', items: [{ name: 'Arroz', matchedName: 'Arroz', key: 'taco:3', per100g: food(128, 2.5, 0.2, 28.1), grams: 50, unit: 'g', qty: null }] },
      { label: '+100 g de batata', items: [{ name: 'Batata', matchedName: 'Batata', key: 'taco:91', per100g: food(52, 1.2, 0, 11.9), grams: 100, unit: 'g', qty: null }] },
    ],
  };
  const day: DayItem[] = [
    { itemId: 'arroz', name: 'Arroz', key: 'taco:3', per100g: food(128, 2.5, 0.2, 28.1), grams: 175, unit: 'g', qty: '7 colheres', free: false },
    { itemId: 'feijao', name: 'Feijão', key: 'taco:567', per100g: food(77, 4.5, 0.5, 14), grams: 105, unit: 'g', qty: null, free: false },
  ];
  it('remove o feijão e soma 50 g ao arroz existente', () => {
    const r = applyRule(day, rule, 0);
    expect(r.find((i) => i.itemId === 'feijao')).toBeUndefined();
    expect(r.find((i) => i.itemId === 'arroz')!.grams).toBe(225);
  });
  it('alimento novo entra como linha extra', () => {
    const r = applyRule(day, rule, 1);
    expect(r).toHaveLength(2);
    expect(r[1].extra).toBe(true);
    expect(r[1].grams).toBe(100);
  });
  it('escolha inexistente só remove', () => {
    expect(applyRule(day, rule, 9)).toHaveLength(1);
  });
  it('não altera a lista original', () => {
    applyRule(day, rule, 0);
    expect(day[0].grams).toBe(175);
  });
});

const file: PlanImport = {
  format: 'macros-plan', version: 1, plan: { name: 'P', prescribedOn: null },
  meals: [{
    id: 'm', name: 'Refeição', time: '08:00', rules: [],
    options: [{
      id: 'o1', label: 'Opção 1', pdf: { kcal: 300, p: 25, f: 8, c: 36 },
      items: [
        { id: 'i1', name: 'Feijão preto cozido', grams: 100, unit: 'g', qty: '4 colheres', free: false },
        { id: 'i2', name: 'Whey da marca', brand: true, grams: 30, unit: 'g', qty: '1 medidor', free: false },
        { id: 'i3', name: 'Alface', search: 'alface crespa crua', grams: null, unit: 'g', free: true },
      ],
    }],
  }],
};

describe('rascunho de importação', () => {
  it('casa, sinaliza marca sem rótulo e exige revisão item a item', async () => {
    const d = buildDraft(file, await pool());
    const items = d.meals[0].options[0].items;
    expect(items[0].status).toBe('ok');
    expect(items[0].matchedName).toBe('Feijão, preto, cozido');
    expect(items[1].status).toBe('label');
    expect(items[1].per100g).toBeNull();
    expect(items[2].free).toBe(true);
    const s = summarize(d);
    expect(s.canSave).toBe(false);
    expect(s.unresolved).toBe(1);
  });
  it('deduz a marca pela diferença quando só ela é desconhecida', async () => {
    const d = buildDraft(file, await pool());
    const r = deriveForOption(d.meals[0].options[0]);
    expect(r?.itemId).toBe('i2');
    expect(r?.result.ok).toBe(true);
  });
  it('só salva depois de resolver o desconhecido e confirmar todos os itens', async () => {
    const d = buildDraft(file, await pool());
    const o = d.meals[0].options[0];
    o.items[1] = { ...o.items[1], per100g: { k: 380, p: 80, f: 5, c: 4, fi: null, na: null }, key: 'custom:1', matchedName: 'Whey', status: 'ok' };
    expect(summarize(d).canSave).toBe(false); // falta revisar
    for (const it of o.items) it.reviewed = true;
    expect(summarize(d).canSave).toBe(true);
    const plan = draftToPlan(d, new Date('2026-12-02T00:00:00Z'));
    expect(plan.meals[0].options[0].items).toHaveLength(3);
    expect(toDayItems(plan.meals[0].options[0].items)[2].free).toBe(true);
  });
  it('item excluído sai do plano e da soma', async () => {
    const d = buildDraft(file, await pool());
    d.meals[0].options[0].items[1].excluded = true;
    expect(summarize(d).unresolved).toBe(0);
    expect(draftToPlan(d).meals[0].options[0].items).toHaveLength(2);
  });
});

describe('arquivo de plano', () => {
  it('aceita o formato e rejeita lixo, versão errada e ids repetidos', () => {
    expect(parsePlanImport(JSON.stringify(file)).ok).toBe(true);
    expect(parsePlanImport('xx').ok).toBe(false);
    expect(parsePlanImport(JSON.stringify({ ...file, version: 2 })).ok).toBe(false);
    const dup = JSON.parse(JSON.stringify(file));
    dup.meals[0].options[0].items[1].id = 'i1';
    const r = parsePlanImport(JSON.stringify(dup));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/repetido/);
  });
});

describe('sugestão de busca', () => {
  it('casamento por sugestão (search) fica como "check", nunca "ok"', async () => {
    const f2: PlanImport = JSON.parse(JSON.stringify(file));
    f2.meals[0].options[0].items[0] = { ...f2.meals[0].options[0].items[0], name: 'Arroz branco cozido', search: 'arroz tipo 1 cozido' };
    const d = buildDraft(f2, await pool());
    expect(d.meals[0].options[0].items[0].status).toBe('check');
    expect(d.meals[0].options[0].items[0].matchedName).toBe('Arroz, tipo 1, cozido');
  });
});
