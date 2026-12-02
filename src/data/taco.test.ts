import { describe, expect, it } from 'vitest';
import { hasCoreMacros } from '../domain/nutrition';
import { loadTaco, normalize, searchFoods } from './taco';

describe('base TACO', () => {
  it('traz 597 alimentos com fonte', async () => {
    const t = await loadTaco();
    expect(t.foods).toHaveLength(597);
    expect(t.count).toBe(597);
    expect(t.source).toMatch(/TACO/);
  });
  it('valores conhecidos da tabela', async () => {
    const { foods } = await loadTaco();
    const arroz = foods.find((f) => f.n === 'Arroz, tipo 1, cozido')!;
    expect(arroz).toMatchObject({ k: 128, p: 2.5, c: 28.1 });
    const feijao = foods.find((f) => f.n === 'Feijão, preto, cozido')!;
    expect(feijao).toMatchObject({ k: 77, p: 4.5 });
  });
  it('lacunas ficam null (nunca zero inventado)', async () => {
    const { foods } = await loadTaco();
    const incomplete = foods.filter((f) => !hasCoreMacros(f));
    expect(incomplete.length).toBeGreaterThan(0);
    expect(incomplete.every((f) => [f.k, f.p, f.f, f.c].some((v) => v === null))).toBe(true);
  });
  it('ids únicos e valores sem negativos', async () => {
    const { foods } = await loadTaco();
    expect(new Set(foods.map((f) => f.id)).size).toBe(foods.length);
    for (const f of foods) for (const v of [f.k, f.p, f.f, f.c, f.fi, f.na]) if (v != null) expect(v).toBeGreaterThanOrEqual(0);
  });
});

describe('busca', () => {
  it('ignora acento e caixa', async () => {
    const { foods } = await loadTaco();
    expect(normalize('Feijão')).toBe('feijao');
    const r = searchFoods(foods, 'FEIJAO preto cozido');
    expect(r[0].n).toBe('Feijão, preto, cozido');
  });
  it('exige todos os termos', async () => {
    const { foods } = await loadTaco();
    expect(searchFoods(foods, 'arroz xyzinexistente')).toEqual([]);
    expect(searchFoods(foods, '')).toEqual([]);
  });
  it('respeita o limite', async () => {
    const { foods } = await loadTaco();
    expect(searchFoods(foods, 'a', 5)).toHaveLength(5);
  });
});
