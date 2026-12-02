export type FoodSource = 'taco' | 'custom' | 'recipe';

export interface ParsedKey {
  source: FoodSource;
  id: number;
}

export const makeFoodKey = (source: FoodSource, id: number): string => `${source}:${id}`;

export function parseFoodKey(key: string): ParsedKey | null {
  const m = /^(taco|custom|recipe):(\d+)$/.exec(key);
  return m ? { source: m[1] as FoodSource, id: Number(m[2]) } : null;
}
