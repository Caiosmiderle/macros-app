import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Circle, ShoppingBasket } from 'lucide-react';
import { db } from '../../db/db';
import { clearShopChecks, setShopCheck } from '../../db/prepRepo';
import { todayISO } from '../../domain/dates';
import { fmt, fmtMoney, fmtWeight } from '../../lib/format';
import { shoppingDemand } from '../../prep/plan';
import { AISLE_ORDER, costSummary, purchasePlan, type PurchaseLine } from '../../prep/purchase';
import { Badge, Button, Card, CardTitle, Chip, CopyButton, EmptyState, Notice } from '../../ui';
import { PriceSheet } from './PriceSheet';
import type { Prep } from './usePrep';

const HORIZONS = [3, 4, 5, 6, 7];

function listText(lines: PurchaseLine[]): string {
  const out = ['Lista de compras'];
  for (const a of AISLE_ORDER) {
    const g = lines.filter((l) => l.aisle === a && l.toBuyG > 0);
    if (!g.length) continue;
    out.push('', a);
    for (const l of g) out.push(`- ${l.name}: ${fmtWeight(l.toBuyG)}${l.packs ? ` (${l.packs} emb.)` : ''}`);
  }
  return out.join('\n');
}

export function ComprasTab({ prep }: { prep: Prep }) {
  const { plan, eligible, rules, sources, stock, info, resolve, prices } = prep;
  const [days, setDays] = useState(5);
  const [editing, setEditing] = useState<{ key: string; name: string } | null>(null);
  const checks = useLiveQuery(() => db.shopChecks.toArray(), []) ?? [];
  const checked = new Set(checks.filter((c) => c.checked).map((c) => c.key));

  const lines = useMemo(() => {
    if (!plan || !resolve) return null;
    const d = shoppingDemand({ plan, start: todayISO(), days, eligible, sources, stock, resolve, wastePct: rules.wastePct });
    return { ...d, plan: purchasePlan(d.demand, info) };
  }, [plan, resolve, days, eligible, sources, stock, rules.wastePct, info]);

  if (!plan) return null;
  if (!lines) return <p className="muted">Carregando…</p>;
  const total = costSummary(lines.plan);
  const toBuy = lines.plan.filter((l) => l.toBuyG > 0);
  const priceOf = (k: string) => prices.find((p) => p.key === k);

  return (
    <>
      <Card>
        <div className="stack">
          <CardTitle hint="Marmitas por cozinhar (sem as do estoque) mais as refeições frescas do período.">Compras dos próximos dias</CardTitle>
          <div className="chip-row">
            {HORIZONS.map((n) => (
              <Chip key={n} selected={days === n} onClick={() => setDays(n)}>
                {n} dias
              </Chip>
            ))}
          </div>
          <div className="row row--spread">
            <Badge tone="accent">{lines.marmitaSlots.length} marmitas a cozinhar</Badge>
            <CopyButton getText={() => listText(lines.plan)} label="Copiar lista" variant="secondary" />
          </div>
        </div>
      </Card>

      {toBuy.length === 0 ? (
        <Card>
          <EmptyState icon={ShoppingBasket} title="Nada para comprar" text="O período está coberto pelo estoque ou nenhuma refeição foi planejada. Marque refeições na aba Semana." />
        </Card>
      ) : (
        AISLE_ORDER.map((aisle) => {
          const group = toBuy.filter((l) => l.aisle === aisle);
          if (!group.length) return null;
          return (
            <Card key={aisle}>
              <div className="stack stack--tight">
                <CardTitle>{aisle}</CardTitle>
                {group.map((l) => {
                  const done = checked.has(l.key);
                  return (
                    <div className="list-item" key={l.key}>
                      <Button variant="quiet" icon={done ? Check : Circle} aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${l.name}`} aria-pressed={done} onClick={() => void setShopCheck(l.key, !done)} />
                      <button type="button" className="list-btn grow" onClick={() => setEditing({ key: l.key, name: l.name })} aria-label={`Preço e embalagem de ${l.name}`}>
                        <div className="grow">
                          <p className={`strong clamp-2 ${done ? 'struck' : ''}`}>{l.name}</p>
                          <p className="num">
                            <strong>{fmtWeight(l.toBuyG)}</strong>
                            {l.yield.raw ? '' : <span className="muted"> crus</span>}
                            {l.packs != null && <span className="muted"> · {l.packs} embalagem(ns)</span>}
                          </p>
                          {l.leftoverG != null && l.leftoverG > 0 && <p className="muted num">sobra {fmtWeight(l.leftoverG)}</p>}
                          {l.yield.missing && <Badge tone="warn">sem fator de cocção</Badge>}
                        </div>
                        {l.cost != null ? <p className="strong num">{fmtMoney(l.cost)}</p> : <p className="muted">sem preço</p>}
                      </button>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })
      )}

      {toBuy.length > 0 && (
        <Card>
          <div className="stack">
            <CardTitle>Custo estimado</CardTitle>
            {total.priced > 0 ? (
              <p className="big-num num">{fmtMoney(total.total)}</p>
            ) : (
              <p className="muted">Informe o preço por kg dos ingredientes (toque no item) para ver o custo.</p>
            )}
            {total.priced > 0 && total.unpriced.length > 0 && <Notice tone="warn">Não inclui {total.unpriced.length} item(ns) sem preço: {total.unpriced.slice(0, 4).join(', ')}{total.unpriced.length > 4 ? '…' : ''}.</Notice>}
            <p className="muted num">{fmt(toBuy.length)} itens · {checked.size} marcados</p>
            <Button block disabled={checked.size === 0} onClick={() => void clearShopChecks()}>
              Limpar marcados
            </Button>
          </div>
        </Card>
      )}
      <PriceSheet target={editing} current={editing ? priceOf(editing.key) : undefined} onClose={() => setEditing(null)} />
    </>
  );
}
