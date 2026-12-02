import { loadHousehold } from '../../data/foods';
import { loadTaco } from '../../data/taco';
import { db } from '../../db/db';
import { groupOf, type CalcFood, type Group, type Swappable } from '../../plan/substitution';

/** Base para as opções calculadas: TACO (com medidas caseiras) + alimentos cadastrados. */
export async function buildCalcPool(): Promise<{ pool: CalcFood[]; categoryOf: (key: string | null) => string | null }> {
  const [taco, household, customs] = await Promise.all([loadTaco(), loadHousehold(), db.customFoods.toArray()]);
  const byId = new Map(taco.foods.map((f) => [f.id, f]));
  const pool: CalcFood[] = [
    ...taco.foods.map((f) => ({
      key: `taco:${f.id}`,
      name: f.n,
      tacoCategory: f.g,
      per100g: { k: f.k, p: f.p, f: f.f, c: f.c, fi: f.fi, na: f.na },
      measures: (household[f.id] ?? []).map(([name, grams]) => ({ name, grams })),
    })),
    ...customs.map((c) => ({
      key: `custom:${c.id}`,
      name: c.brand ? `${c.name} ${c.brand}` : c.name,
      per100g: { k: c.k, p: c.p, f: c.f, c: c.c, fi: c.fi ?? null, na: c.na ?? null },
      measures: c.measures ?? [],
      custom: true,
    })),
  ];
  const categoryOf = (key: string | null) => {
    const m = key ? /^taco:(\d+)$/.exec(key) : null;
    return m ? (byId.get(Number(m[1]))?.g ?? null) : null;
  };
  return { pool, categoryOf };
}

export function groupOfItem(item: Swappable, categoryOf: (key: string | null) => string | null): Group | null {
  return groupOf({ name: item.name, tacoCategory: categoryOf(item.key) });
}
