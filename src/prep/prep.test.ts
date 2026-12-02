import { describe, expect, it } from 'vitest';
import { aggregateDemand, aisleOf, bestHorizon, costPerGramProtein, costSummary, marmitaCost, purchasePlan, type DemandInput } from './purchase';
import { DEFAULT_SHELF, expiresAt, fifoPick, freshness, splitStorage, type StockUnit } from './shelf';
import { calibrateYield, cookedToRaw, defaultYield, isCookedName, rawToCooked, resolveYield } from './yields';

describe('rendimento cozido × cru', () => {
  it('arroz cozido rende ~2,5×: 175 g cozidos pedem 70 g crus', () => {
    const y = resolveYield('Arroz, tipo 1, cozido');
    expect(y.factor).toBe(2.5);
    expect(y.origin).toBe('default');
    expect(y.label).toMatch(/aproximado/);
    expect(cookedToRaw(175, y.factor)).toBe(70);
    expect(rawToCooked(70, y.factor)).toBe(175);
  });
  it('frango cozido perde água: 150 g cozidos vêm de ~208 g crus', () => {
    expect(cookedToRaw(150, resolveYield('Peito de frango sem pele cozido').factor)).toBeCloseTo(208.3, 1);
  });
  it('calibração do usuário vence o padrão', () => {
    const y = resolveYield('Arroz cozido', { factor: 2.48, origin: 'calibrated' });
    expect(y.factor).toBe(2.48);
    expect(y.label).toMatch(/calibrado/);
  });
  it('alimento que não cozinha: fator 1 sem aviso; cozido sem padrão: aviso, não chute', () => {
    expect(resolveYield('Banana prata')).toMatchObject({ factor: 1, raw: true, missing: false });
    expect(resolveYield('Pão francês')).toMatchObject({ factor: 1, raw: true });
    const odd = resolveYield('Quinoa cozida');
    expect(odd.missing).toBe(true);
    expect(odd.label).toMatch(/sem fator/);
  });
  it('reconhece alimento cozido pelo nome', () => {
    expect(isCookedName('Feijão, preto, cozido')).toBe(true);
    expect(isCookedName('Banana, prata, crua')).toBe(false);
    expect(defaultYield('Feijão preto cozido')!.factor).toBe(2.3);
    expect(defaultYield('Xyz')).toBeNull();
  });
  it('calibrar: cru 500 g → cozido 1240 g = 2,48; recusa pesos inválidos ou improváveis', () => {
    expect(calibrateYield(500, 1240)).toEqual({ ok: true, factor: 2.48 });
    expect(calibrateYield(0, 100).ok).toBe(false);
    expect(calibrateYield(100, 1000).ok).toBe(false);
  });
});

const rice = resolveYield('Arroz, tipo 1, cozido');
const chicken = resolveYield('Frango cozido');
const mk = (key: string, name: string, servedG: number, y = rice): DemandInput => ({ key, name, servedG, yield: y, aisle: 'Mercearia' });

describe('demanda agregada e compra', () => {
  it('arroz do almoço e do jantar viram um só cozimento', () => {
    const d = aggregateDemand([mk('arroz', 'Arroz', 175), mk('arroz', 'Arroz', 200), mk('frango', 'Frango', 150, chicken)], 0);
    expect(d).toHaveLength(2);
    const arroz = d.find((x) => x.key === 'arroz')!;
    expect(arroz.servedG).toBe(375);
    expect(arroz.rawG).toBe(150);
  });
  it('margem de perda aumenta o cru (5%)', () => {
    expect(aggregateDemand([mk('arroz', 'Arroz', 250)], 5)[0].rawG).toBeCloseTo(105, 5);
  });
  it('ignora quantidades zero; lista vazia → vazia', () => {
    expect(aggregateDemand([mk('a', 'A', 0)])).toEqual([]);
    expect(aggregateDemand([])).toEqual([]);
  });
  it('arredonda embalagens para cima e calcula a sobra', () => {
    const d = aggregateDemand([mk('arroz', 'Arroz', 2500)], 0); // 1000 g crus
    const p = purchasePlan(d, { arroz: { packG: 5000, pricePerKg: 6 } });
    expect(p[0].toBuyG).toBe(1000);
    expect(p[0].packs).toBe(1);
    expect(p[0].leftoverG).toBe(4000);
    expect(p[0].cost).toBeCloseTo(30, 5); // compra a embalagem inteira
  });
  it('quantidade exatamente igual à embalagem não compra uma a mais', () => {
    const d = aggregateDemand([mk('arroz', 'Arroz', 12500)], 0); // 5000 g crus
    expect(purchasePlan(d, { arroz: { packG: 5000, pricePerKg: null } })[0].packs).toBe(1);
  });
  it('despensa maior que a necessidade → compra zero; sem embalagem → packs null', () => {
    const d = aggregateDemand([mk('arroz', 'Arroz', 250)], 0);
    const z = purchasePlan(d, { arroz: { packG: 1000, pricePerKg: 5 } }, { arroz: 500 });
    expect(z[0].toBuyG).toBe(0);
    expect(z[0].packs).toBe(0);
    expect(purchasePlan(d)[0].packs).toBeNull();
    expect(purchasePlan(d)[0].cost).toBeNull();
  });
  it('custo só com preço; itens sem preço são listados e ficam fora do total', () => {
    const d = aggregateDemand([mk('arroz', 'Arroz', 2500), mk('frango', 'Frango', 750, chicken)], 0);
    const p = purchasePlan(d, { arroz: { packG: null, pricePerKg: 6 } });
    const c = costSummary(p);
    expect(c.priced).toBe(1);
    expect(c.unpriced).toEqual(['Frango']);
    expect(c.total).toBeCloseTo(6, 5); // 1 kg × R$6
  });
  it('custo de uma marmita é proporcional, não a embalagem', () => {
    const r = marmitaCost([{ key: 'arroz', name: 'Arroz', rawG: 70 }, { key: 'frango', name: 'Frango', rawG: 208 }], { arroz: { packG: 5000, pricePerKg: 6 }, frango: { packG: null, pricePerKg: null } });
    expect(r.cost).toBeCloseTo(0.42, 5);
    expect(r.missing).toEqual(['Frango']);
  });
  it('R$ por grama de proteína: some sem preço ou sem proteína', () => {
    expect(costPerGramProtein(30, 31.5)).toBeCloseTo(30 / 1000 / 0.315, 6);
    expect(costPerGramProtein(null, 31.5)).toBeNull();
    expect(costPerGramProtein(30, 0)).toBeNull();
  });
  it('corredor pela categoria da TACO', () => {
    expect(aisleOf('Carnes e derivados', null, 'Frango')).toBe('Açougue e peixaria');
    expect(aisleOf('Cereais e derivados', null, 'Pão, trigo, francês')).toBe('Padaria');
    expect(aisleOf('Cereais e derivados', null, 'Arroz')).toBe('Mercearia');
    expect(aisleOf(null, 'fruit', 'x')).toBe('Hortifruti');
    expect(aisleOf(null, null, 'x')).toBe('Outros');
  });
  it('melhor horizonte: menor sobra de embalagem', () => {
    const demandFor = (days: number) => aggregateDemand([mk('arroz', 'Arroz', days * 1250)], 0); // 500 g crus por dia
    const r = bestHorizon([3, 4, 5, 6, 7], demandFor, { arroz: { packG: 1000, pricePerKg: null } });
    expect(r.options.map((o) => o.days)).toEqual([3, 4, 5, 6, 7]);
    expect(r.best).toBe(4); // 4 dias = 2000 g crus = 2 embalagens exatas (0% de sobra)
    expect(r.options.find((o) => o.days === 4)!.wastePct).toBe(0);
  });
  it('sem tamanho de embalagem não há comparação', () => {
    expect(bestHorizon([3, 4], (d) => aggregateDemand([mk('a', 'A', d * 100)], 0), {}).best).toBeNull();
  });
});

describe('validade e armazenamento', () => {
  it('geladeira 4 dias, freezer 90 dias', () => {
    expect(expiresAt('2026-12-02', 'geladeira')).toBe('2026-12-06');
    expect(expiresAt('2026-12-02', 'freezer')).toBe('2027-03-02');
  });
  it('até 4 dias depois do cozimento fica na geladeira, depois vai ao freezer', () => {
    const r = splitStorage('2026-12-02', ['2026-12-03', '2026-12-06', '2026-12-07', '2026-12-09']);
    expect(r.map((x) => x.storage)).toEqual(['geladeira', 'geladeira', 'freezer', 'freezer']);
  });
  it('sem freezer: o que passa do limite não é coberto, com aviso', () => {
    const r = splitStorage('2026-12-02', ['2026-12-08'], { ...DEFAULT_SHELF, hasFreezer: false });
    expect(r[0].storage).toBeNull();
    expect(r[0].warning).toMatch(/sem freezer|não tem freezer/);
  });
  it('consumo antes do cozimento é inválido; no mesmo dia vale (geladeira)', () => {
    expect(splitStorage('2026-12-02', ['2026-12-01'])[0].storage).toBeNull();
    expect(splitStorage('2026-12-02', ['2026-12-02'])[0].storage).toBe('geladeira');
  });
  it('lote que cruza o limite da geladeira divide exatamente no dia 4', () => {
    const r = splitStorage('2026-12-02', ['2026-12-06', '2026-12-07']);
    expect([r[0].offset, r[1].offset]).toEqual([4, 5]);
    expect(r[0].storage).toBe('geladeira');
    expect(r[1].storage).toBe('freezer');
  });
  it('frescor: vencida, hoje, amanhã, ok', () => {
    expect(freshness('2026-12-01', '2026-12-02').state).toBe('vencida');
    expect(freshness('2026-12-02', '2026-12-02').state).toBe('hoje');
    expect(freshness('2026-12-03', '2026-12-02').state).toBe('amanha');
    expect(freshness('2026-12-10', '2026-12-02')).toEqual({ state: 'ok', days: 8 });
  });
  const u = (id: number, expires: string, cooked = '2026-12-01', status: StockUnit['status'] = 'pronta', opt = 'o1'): StockUnit => ({ id, mealId: 'm', optionId: opt, status, expiresAt: expires, cookedAt: cooked });
  it('FIFO: a que vence primeiro sai primeiro; ignora consumidas e outras opções', () => {
    const units = [u(1, '2026-12-08'), u(2, '2026-12-05'), u(3, '2026-12-04', '2026-12-01', 'consumida'), u(4, '2026-12-03', '2026-12-01', 'pronta', 'o2')];
    expect(fifoPick(units, { mealId: 'm', optionId: 'o1' }, '2026-12-02')!.id).toBe(2);
    expect(fifoPick(units, { mealId: 'm', optionId: 'o9' }, '2026-12-02')).toBeNull();
  });
  it('empate de validade: cozimento mais antigo primeiro; pular vencidas quando pedido', () => {
    const units = [u(1, '2026-12-05', '2026-12-02'), u(2, '2026-12-05', '2026-12-01')];
    expect(fifoPick(units, { mealId: 'm', optionId: 'o1' }, '2026-12-02')!.id).toBe(2);
    const expired = [u(7, '2026-12-01'), u(8, '2026-12-09')];
    expect(fifoPick(expired, { mealId: 'm', optionId: 'o1' }, '2026-12-02', true)!.id).toBe(8);
    expect(fifoPick([], { mealId: 'm', optionId: 'o1' }, '2026-12-02')).toBeNull();
  });
});
