import { describe, expect, it } from 'vitest';
import { isValidGtin, normalizeBarcode } from './ean';
import { lookupBarcode, missingFields, parseOffProduct } from './off';

describe('código de barras (GTIN)', () => {
  it('valida o dígito verificador de EAN-13, EAN-8 e UPC-A', () => {
    expect(isValidGtin('7891000100103')).toBe(true); // EAN-13
    expect(isValidGtin('96385074')).toBe(true); // EAN-8
    expect(isValidGtin('036000291452')).toBe(true); // UPC-A
    expect(isValidGtin('7891000100104')).toBe(false); // dígito errado
  });
  it('recusa tamanhos e caracteres inválidos', () => {
    expect(isValidGtin('')).toBe(false);
    expect(isValidGtin('123')).toBe(false);
    expect(isValidGtin('789100010010A')).toBe(false);
    expect(isValidGtin('78910001001031')).toBe(false); // 14 dígitos mas inválido
  });
  it('normaliza espaços e traços', () => {
    expect(normalizeBarcode(' 789 1000-100103 ')).toBe('7891000100103');
  });
});

const product = (n: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({ status: 1, product: { product_name: 'Barra de proteína', brands: 'Marca X, Outra', nutriments: n, ...extra } });

describe('Open Food Facts → valores por 100 g', () => {
  it('mapeia kcal, macros e converte sódio de g para mg', () => {
    const p = parseOffProduct(product({ 'energy-kcal_100g': 380.4, proteins_100g: 30.04, carbohydrates_100g: '40,2', fat_100g: 10, fiber_100g: 5, sodium_100g: 0.4 }), '7891000100103')!;
    expect(p).toMatchObject({ name: 'Barra de proteína', brand: 'Marca X', kcal: 380, proteinG: 30, carbG: 40.2, fatG: 10, fiberG: 5, sodiumMg: 400 });
    expect(missingFields(p)).toEqual([]);
  });
  it('sem kcal usa kJ ÷ 4,184; sem sódio usa o sal ÷ 2,5', () => {
    const p = parseOffProduct(product({ energy_100g: 1000, proteins_100g: 1, carbohydrates_100g: 1, fat_100g: 1, salt_100g: 1 }), 'x')!;
    expect(p.kcal).toBe(239);
    expect(p.sodiumMg).toBe(400);
  });
  it('valores ausentes ficam null (nunca zero) e são listados', () => {
    const p = parseOffProduct(product({ proteins_100g: 10 }), 'x')!;
    expect(p.kcal).toBeNull();
    expect(p.fatG).toBeNull();
    expect(missingFields(p)).toEqual(['calorias', 'carboidrato', 'gordura']);
  });
  it('valores negativos ou lixo não entram', () => {
    const p = parseOffProduct(product({ 'energy-kcal_100g': -5, proteins_100g: 'abc' }), 'x')!;
    expect(p.kcal).toBeNull();
    expect(p.proteinG).toBeNull();
  });
  it('produto sem nome ganha rótulo; status 0 ou corpo vazio → null', () => {
    expect(parseOffProduct({ status: 1, product: { nutriments: {} } }, 'x')!.name).toBe('Produto sem nome');
    expect(parseOffProduct({ status: 0 }, 'x')).toBeNull();
    expect(parseOffProduct(null, 'x')).toBeNull();
  });
});

function res(status: number, body?: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

describe('consulta ao Open Food Facts', () => {
  const ok = '7891000100103';
  it('achou: devolve o produto e o que falta', async () => {
    const calls: string[] = [];
    const f = (async (u: string) => { calls.push(u); return res(200, product({ 'energy-kcal_100g': 100, proteins_100g: 5 })); }) as unknown as typeof fetch;
    const r = await lookupBarcode(ok, f);
    expect(r.status).toBe('found');
    if (r.status === 'found') expect(r.missing).toEqual(['carboidrato', 'gordura']);
    expect(calls[0]).toBe(`https://world.openfoodfacts.org/api/v2/product/${ok}.json?fields=code,product_name,product_name_pt,brands,nutriments,serving_size`);
  });
  it('não encontrado (404 ou status 0)', async () => {
    expect((await lookupBarcode(ok, (async () => res(404)) as unknown as typeof fetch)).status).toBe('not-found');
    expect((await lookupBarcode(ok, (async () => res(200, { status: 0 })) as unknown as typeof fetch)).status).toBe('not-found');
  });
  it('código inválido nem chama a rede; nada do usuário vira caminho arbitrário', async () => {
    let n = 0;
    const f = (async () => { n++; return res(200); }) as unknown as typeof fetch;
    expect((await lookupBarcode('../../etc', f)).status).toBe('invalid');
    expect((await lookupBarcode('7891000100104', f)).status).toBe('invalid');
    expect(n).toBe(0);
  });
  it('erro de rede e erro do servidor', async () => {
    const boom = (async () => { throw new TypeError('x'); }) as unknown as typeof fetch;
    expect((await lookupBarcode(ok, boom)).status).toBe('error');
    expect((await lookupBarcode(ok, (async () => res(503)) as unknown as typeof fetch)).status).toBe('error');
    expect((await lookupBarcode(ok, (async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad json'); } } as unknown as Response)) as unknown as typeof fetch)).status).toBe('error');
  });
});
