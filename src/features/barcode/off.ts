import { isValidGtin } from './ean';

/** Open Food Facts: base colaborativa. Os valores SEMPRE passam pela conferência do usuário antes de virar alimento. */
export const OFF_HOST = 'https://world.openfoodfacts.org';

export interface OffProduct {
  code: string;
  name: string;
  brand: string | null;
  kcal: number | null;
  proteinG: number | null;
  carbG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sodiumMg: number | null;
  servingSize: string | null;
}

export type OffResult = { status: 'found'; product: OffProduct; missing: string[] } | { status: 'not-found' } | { status: 'invalid' } | { status: 'error'; offline: boolean };

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : (v as number);
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
};
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Converte a resposta da API para valores por 100 g. kJ vira kcal (÷ 4,184) quando não há kcal; sódio g → mg. */
export function parseOffProduct(json: unknown, code: string): OffProduct | null {
  const j = json as { status?: number; product?: Record<string, unknown> } | null;
  if (!j || j.status !== 1 || !j.product) return null;
  const p = j.product;
  const n = (p.nutriments ?? {}) as Record<string, unknown>;
  const kcalDirect = num(n['energy-kcal_100g']);
  const kj = num(n['energy_100g']) ?? num(n['energy-kj_100g']);
  const sodiumG = num(n['sodium_100g']);
  const saltG = num(n['salt_100g']);
  const name = String(p.product_name_pt ?? p.product_name ?? '').trim();
  const brand = String(p.brands ?? '').split(',')[0].trim();
  return {
    code,
    name: name || 'Produto sem nome',
    brand: brand || null,
    kcal: kcalDirect != null ? Math.round(kcalDirect) : kj != null ? Math.round(kj / 4.184) : null,
    proteinG: num(n['proteins_100g']) != null ? r1(num(n['proteins_100g']) as number) : null,
    carbG: num(n['carbohydrates_100g']) != null ? r1(num(n['carbohydrates_100g']) as number) : null,
    fatG: num(n['fat_100g']) != null ? r1(num(n['fat_100g']) as number) : null,
    fiberG: num(n['fiber_100g']) != null ? r1(num(n['fiber_100g']) as number) : null,
    sodiumMg: sodiumG != null ? Math.round(sodiumG * 1000) : saltG != null ? Math.round((saltG / 2.5) * 1000) : null,
    servingSize: typeof p.serving_size === 'string' && p.serving_size.trim() ? p.serving_size.trim() : null,
  };
}

export function missingFields(p: OffProduct): string[] {
  const out: string[] = [];
  if (p.kcal == null) out.push('calorias');
  if (p.proteinG == null) out.push('proteína');
  if (p.carbG == null) out.push('carboidrato');
  if (p.fatG == null) out.push('gordura');
  return out;
}

/** Consulta um código de barras. Só dígitos válidos entram na URL (nada do usuário vira caminho arbitrário). */
export async function lookupBarcode(code: string, fetchImpl: typeof fetch = fetch): Promise<OffResult> {
  if (!isValidGtin(code)) return { status: 'invalid' };
  let res: Response;
  try {
    res = await fetchImpl(`${OFF_HOST}/api/v2/product/${code}.json?fields=code,product_name,product_name_pt,brands,nutriments,serving_size`, { headers: { accept: 'application/json' } });
  } catch {
    return { status: 'error', offline: typeof navigator !== 'undefined' && navigator.onLine === false };
  }
  if (res.status === 404) return { status: 'not-found' };
  if (!res.ok) return { status: 'error', offline: false };
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { status: 'error', offline: false };
  }
  const product = parseOffProduct(json, code);
  return product ? { status: 'found', product, missing: missingFields(product) } : { status: 'not-found' };
}
