import { useMemo, useState } from 'react';
import { Flame, ListChecks, Scale } from 'lucide-react';
import { cookBatch } from '../../db/prepRepo';
import { todayISO } from '../../domain/dates';
import { fmt, fmtTrim, fmtWeight, dayLabel } from '../../lib/format';
import { optionItems, datesFrom, demandInputs, splitSlots, uncoveredSlots } from '../../prep/plan';
import { aggregateDemand, bestHorizon, marmitaCost } from '../../prep/purchase';
import { splitStorage } from '../../prep/shelf';
import { DigitSwap, Badge, Button, Card, CardTitle, Checkbox, Chip, DateInput, EmptyState, Notice, useSnackbar } from '../../ui';
import { CalibrateSheet } from './CalibrateSheet';
import { PrepWizard } from './PrepWizard';
import type { Prep } from './usePrep';

const HORIZONS = [3, 4, 5, 6, 7];

export function PreparoTab({ prep, onCooked }: { prep: Prep; onCooked: () => void }) {
  const { plan, eligible, rules, sources, stock, info, resolve } = prep;
  const [cookDate, setCookDate] = useState(todayISO());
  const [days, setDays] = useState(5);
  const [separated, setSeparated] = useState<Set<string>>(new Set()); // ingredientes já pesados nesta ficha
  const [wizard, setWizard] = useState(false);
  const [calibrate, setCalibrate] = useState<{ key: string; name: string; factor: number } | null>(null);
  const snack = useSnackbar();

  const calc = useMemo(() => {
    if (!plan || !resolve) return null;
    const dates = datesFrom(cookDate, days);
    const slots = splitSlots(dates, eligible, sources).marmita;
    const toCook = uncoveredSlots(slots, stock);
    const demand = aggregateDemand(demandInputs(toCook, plan, resolve), rules.wastePct);
    const storage = splitStorage(cookDate, toCook.map((s) => s.date), rules);
    const horizon = bestHorizon(
      HORIZONS,
      (n) => aggregateDemand(demandInputs(uncoveredSlots(splitSlots(datesFrom(cookDate, n), eligible, sources).marmita, stock), plan, resolve), rules.wastePct),
      info,
    );
    return { toCook, demand, storage, horizon };
  }, [plan, resolve, cookDate, days, eligible, sources, stock, rules, info]);

  if (!plan) return null;
  if (eligible.length === 0) return <Notice tone="info">Escolha na aba Semana quais refeições viram marmita.</Notice>;
  if (!calc) return <p className="muted">Carregando…</p>;

  const rs = resolve as NonNullable<typeof resolve>; // calc só existe quando resolve existe
  const fridge = calc.storage.filter((s) => s.storage === 'geladeira').length;
  const freezer = calc.storage.filter((s) => s.storage === 'freezer').length;
  const blocked = calc.storage.filter((s) => s.storage === null);
  const mealName = (id: string) => plan.meals.find((m) => m.id === id)?.name ?? id;

  // Peso de cada pote por tipo de marmita (o que mantém os macros reais iguais aos do plano)
  const types = [...new Map(calc.toCook.map((s) => [`${s.mealId}|${s.optionId}`, s])).values()];

  async function cook() {
    if (!plan) return;
    const r = await cookBatch(plan, cookDate, calc!.toCook, rules);
    snack.show({ message: `${r.created.length} marmita(s) no estoque.${r.skipped.length ? ` ${r.skipped.length} não coube(ram).` : ''}`, duration: 5000 });
    if (r.created.length) onCooked();
  }

  return (
    <>
      <Card>
        <div className="stack">
          <CardTitle hint="Quantos dias a panela de hoje cobre.">Novo preparo</CardTitle>
          <DateInput label="Dia do cozimento" value={cookDate} onChange={setCookDate} />
          <p className="field__label">Cobrir quantos dias</p>
          <div className="chip-row">
            {HORIZONS.map((n) => (
              <Chip key={n} selected={days === n} onClick={() => setDays(n)}>
                {n} dias{calc.horizon.best === n ? ' · menos sobra' : ''}
              </Chip>
            ))}
          </div>
          {calc.horizon.best == null && <p className="muted">Informe o tamanho da embalagem na aba Compras para eu sugerir o horizonte com menos sobra.</p>}
        </div>
      </Card>

      {calc.toCook.length === 0 ? (
        <Card>
          <EmptyState icon={Flame} title="Nada para cozinhar" text="Todas as marmitas desse período já estão no estoque, ou nenhuma refeição está marcada como marmita." />
        </Card>
      ) : (
        <>
          <Card>
            <div className="stack">
              <div className="row row--spread">
                <CardTitle>{calc.toCook.length} marmita(s)</CardTitle>
                <div className="chip-row">
                  <Badge tone="accent">{fridge} geladeira</Badge>
                  {freezer > 0 && <Badge>{freezer} freezer</Badge>}
                </div>
              </div>
              {blocked.map((b) => (
                <Notice key={b.date} tone="warn">{dayLabel(b.date)}: {b.warning}</Notice>
              ))}
              <p className="muted">Geladeira: até {rules.fridgeDays} dias. Freezer: até {rules.freezerDays} dias. Orientação geral, não aconselhamento de segurança alimentar.</p>
            </div>
          </Card>

          <Card>
            <div className="stack">
              <CardTitle hint="Cru a separar e cozido total, por ingrediente (já com margem de perda). Marque o que já pesou.">Ficha de preparo</CardTitle>
              <Button icon={ListChecks} block onClick={() => setWizard(true)}>
                Passo a passo
              </Button>
              <p className="muted num">
                <DigitSwap value={calc.demand.filter((d) => separated.has(d.key)).length} /> de {calc.demand.length} separados
              </p>
              {calc.demand.map((d) => (
                <div className="list-item" key={d.key}>
                  <Checkbox
                    checked={separated.has(d.key)}
                    label={`${separated.has(d.key) ? 'Desmarcar' : 'Marcar'} ${d.name} como separado`}
                    onChange={(v) =>
                      setSeparated((prev) => {
                        const n = new Set(prev);
                        if (v) n.add(d.key);
                        else n.delete(d.key);
                        return n;
                      })
                    }
                  />
                  <div className="grow">
                    <p className={`strong clamp-2 ${separated.has(d.key) ? 'struck' : ''}`}>{d.name}</p>
                    <p className="num">
                      Cru: <strong>{fmtWeight(d.rawG)}</strong> · Cozido: {fmtWeight(d.servedG)}
                    </p>
                    <p className="muted">{d.yield.raw ? 'não cozinha' : `${fmt(d.yield.factor, 2)}× · ${d.yield.label}`}</p>
                    {d.yield.missing && <Badge tone="warn">sem fator de cocção</Badge>}
                  </div>
                  {!d.yield.raw && (
                    <Button variant="quiet" icon={Scale} aria-label={`Calibrar ${d.name}`} onClick={() => setCalibrate({ key: d.key, name: d.name, factor: d.yield.factor })} />
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="stack">
              <CardTitle hint="Pese cada pote: é isso que mantém os macros reais iguais aos do plano.">Peso de cada pote</CardTitle>
              {types.map((t) => {
                const n = calc.toCook.filter((s) => s.mealId === t.mealId && s.optionId === t.optionId).length;
                const its = optionItems(plan, t.mealId, t.optionId);
                const cost = marmitaCost(
                  its.map((i) => ({ key: i.key ?? `item:${i.id}`, name: i.name, rawG: i.grams! / (rs(i).yield.factor || 1) })),
                  info,
                );
                return (
                  <div key={`${t.mealId}|${t.optionId}`} className="stack stack--tight">
                    <p className="strong">
                      {mealName(t.mealId)} <span className="muted">× {n}</span>
                    </p>
                    {its.map((i) => (
                      <p key={i.id} className="num">
                        {i.name}: <strong>{fmtTrim(i.grams!)} {i.unit}</strong>
                      </p>
                    ))}
                    {cost.missing.length < its.length && (
                      <p className="muted num">
                        Custo por marmita: R$ {fmt(cost.cost, 2)}
                        {cost.missing.length > 0 ? ` (sem preço: ${cost.missing.length} item(ns))` : ''}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <Button variant="primary" size="lg" block icon={Flame} onClick={() => void cook()} disabled={calc.toCook.length === blocked.length}>
            Cozinhei
          </Button>
        </>
      )}
      <PrepWizard
        open={wizard}
        onClose={() => setWizard(false)}
        steps={calc.demand.map((d) => ({ key: d.key, name: d.name, rawG: d.rawG, servedG: d.servedG, noCook: !!d.yield.raw, factorText: `${fmt(d.yield.factor, 2)}×`, missingFactor: !!d.yield.missing }))}
        separated={separated}
        onToggle={(key, v) =>
          setSeparated((prev) => {
            const n = new Set(prev);
            if (v) n.add(key);
            else n.delete(key);
            return n;
          })
        }
        pots={types.map((t) => ({
          title: mealName(t.mealId),
          count: calc.toCook.filter((s) => s.mealId === t.mealId && s.optionId === t.optionId).length,
          lines: optionItems(plan, t.mealId, t.optionId).map((i) => `${i.name}: ${fmtTrim(i.grams!)} ${i.unit}`),
        }))}
        onCook={() => void cook()}
        canCook={calc.toCook.length > blocked.length}
      />
      <CalibrateSheet target={calibrate} onClose={() => setCalibrate(null)} />
    </>
  );
}
