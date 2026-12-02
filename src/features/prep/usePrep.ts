import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { useMarmitas, useWeekSources } from '../../db/prepRepo';
import { useActivePlan } from '../../db/planRepo';
import { useSetting } from '../../db/settings';
import { groupOf } from '../../plan/substitution';
import { aisleOf, type PackInfo } from '../../prep/purchase';
import type { ItemResolver } from '../../prep/plan';
import { resolveYield } from '../../prep/yields';
import { buildCalcPool } from '../plan/swapPool';

/** Tudo que as abas de Marmitas precisam, reativo ao banco. `resolve` fica null enquanto a base carrega. */
export function usePrep() {
  const { loading, plan } = useActivePlan();
  const eligible = useSetting('marmitaSlots');
  const rules = useSetting('prepRules');
  const sources = useWeekSources();
  const stock = useMarmitas();
  const yields = useLiveQuery(() => db.yieldFactors.toArray(), []) ?? [];
  const prices = useLiveQuery(() => db.priceBook.toArray(), []) ?? [];
  const [categoryOf, setCategoryOf] = useState<((k: string | null) => string | null) | null>(null);

  useEffect(() => {
    void buildCalcPool().then((p) => setCategoryOf(() => p.categoryOf));
  }, []);

  const info = useMemo(() => Object.fromEntries(prices.map((p): [string, PackInfo] => [p.key, { packG: p.packG, pricePerKg: p.pricePerKg }])), [prices]);
  const yieldMap = useMemo(() => new Map(yields.map((y) => [y.key, y])), [yields]);

  const resolve: ItemResolver | null = useMemo(() => {
    if (!categoryOf) return null;
    return (item) => {
      const name = item.matchedName ?? item.name;
      const key = item.key ?? `item:${name}`;
      const cat = categoryOf(item.key);
      return {
        yield: resolveYield(name, yieldMap.get(key) ?? null),
        aisle: aisleOf(cat, groupOf({ name, tacoCategory: cat }), name),
      };
    };
  }, [categoryOf, yieldMap]);

  return { loading, plan, eligible, rules, sources, stock, info, resolve, prices };
}

export type Prep = ReturnType<typeof usePrep>;
