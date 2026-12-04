import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { getSetting } from '../../db/settings';
import { fmt, fmtSigned, fmtTrim } from '../../lib/format';
import { itemMacros } from '../../plan/totals';
import {
  applySwap, calculatedOptions, mergeOptions, prescribedOptions, type MergedOptions, type OptionDiff, type SwapOption, type Swappable,
} from '../../plan/substitution';
import { normalize } from '../../data/taco';
import { Badge, BottomSheet, Button, Icon, Notice, Tabs, TextInput } from '../../ui';
import { buildCalcPool, groupOfItem } from './swapPool';

export type SwapScope = 'day' | 'always';

interface Props {
  item: Swappable | null;
  /** 'day' (padrão do app) ou 'always' (padrão na tela do Plano, onde só existe o permanente). */
  defaultScope: SwapScope;
  allowDay: boolean;
  /** Falso para itens que só existem no dia (ex.: adicionados por regra). */
  allowAlways?: boolean;
  onSwap: (swapped: Swappable, scope: SwapScope, option: SwapOption) => Promise<void> | void;
  onClose: () => void;
}

const SHOWN_CALC = 6;

function DiffChips({ diff, attention }: { diff: OptionDiff; attention: boolean }) {
  const cell = (label: string, v: number, warn: boolean, d = 0) => (
    <span className={`diff-chip ${warn ? 'diff-chip--warn' : ''}`} key={label}>
      {label} {fmtSigned(v, d)}
      {Math.abs(v) >= 0.5 && <Icon icon={v > 0 ? ArrowUp : ArrowDown} size={14} />}
    </span>
  );
  return (
    <span className="diff-row" aria-label="Diferença contra o original">
      {cell('kcal', diff.kcal, attention)}
      {cell('P', diff.proteinG, false, 1)}
      {cell('C', diff.carbG, false, 1)}
      {cell('G', diff.fatG, false, 1)}
    </span>
  );
}

function OptionCard({ o, selected, onPick }: { o: SwapOption; selected: boolean; onPick: () => void }) {
  return (
    <button type="button" className={`opt-card ${selected ? 'opt-card--selected' : ''}`} aria-pressed={selected} disabled={o.unresolved} onClick={onPick}>
      <div className="row row--spread">
        <p className="strong clamp-2 grow">{o.name}</p>
        <Badge tone={o.source === 'prescribed' ? 'accent' : 'neutral'}>{o.source === 'prescribed' ? 'da dieta' : 'calculada'}</Badge>
      </div>
      <p className="num">
        <strong>{o.grams == null ? '—' : `${fmtTrim(o.grams)} ${o.unit}`}</strong>
        {o.qtyText ? <span className="muted"> · {o.qtyText}</span> : null}
      </p>
      {o.macros ? (
        <p className="muted num">
          {fmt(o.macros.kcal)} kcal · P {fmt(o.macros.proteinG, 1)} · C {fmt(o.macros.carbG, 1)} · G {fmt(o.macros.fatG, 1)}
        </p>
      ) : (
        <p className="muted">Sem valores na base: cadastre pelo rótulo para poder trocar.</p>
      )}
      {o.diff && <DiffChips diff={o.diff} attention={o.attention} />}
      {o.calcGrams != null && o.calcDivergence != null && (
        <p className="muted num">
          Pelo cálculo do app seria {fmtTrim(o.calcGrams)} {o.unit} ({fmtSigned(o.calcDivergence * 100, 0)}%). A prescrita vale mais.
        </p>
      )}
      {(o.flags.lactose || o.flags.gluten || o.flags.redMeat) && (
        <span className="chip-row">
          {o.flags.lactose && <Badge tone="warn">contém lactose</Badge>}
          {o.flags.gluten && <Badge tone="warn">contém glúten</Badge>}
          {o.flags.redMeat && <Badge tone="warn">carne vermelha</Badge>}
        </span>
      )}
    </button>
  );
}

/** Substituir: opções prescritas ("da dieta") e calculadas, diferença contra o original, antes/depois e escopo. */
export function SubstituteSheet({ item, defaultScope, allowDay, allowAlways = true, onSwap, onClose }: Props) {
  const [merged, setMerged] = useState<MergedOptions | null>(null);
  const [noGroup, setNoGroup] = useState(false);
  const [selected, setSelected] = useState<SwapOption | null>(null);
  const [step, setStep] = useState<'list' | 'confirm'>('list');
  const [scope, setScope] = useState<SwapScope>(defaultScope);
  const [more, setMore] = useState(false);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!item) return;
    let alive = true;
    setMerged(null);
    setSelected(null);
    setStep('list');
    setMore(false);
    setQ('');
    setScope(allowDay && (defaultScope === 'day' || !allowAlways) ? 'day' : 'always');
    void (async () => {
      const [{ pool, categoryOf }, restrictions] = await Promise.all([buildCalcPool(), getSetting('restrictions')]);
      const group = groupOfItem(item, categoryOf);
      const prescribed = prescribedOptions(item);
      const calculated = calculatedOptions(item, group, pool, { restrictions, limit: 300 });
      if (!alive) return;
      setNoGroup(group == null || group === 'veg');
      setMerged(mergeOptions(prescribed, calculated));
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.name, item?.key, item?.grams]);

  const base = useMemo(() => (item ? itemMacros({ per100g: item.per100g, grams: item.grams, free: false }) : null), [item]);
  if (!item || !base) return null;

  const after = selected && selected.macros ? selected.macros : null;

  async function confirm() {
    if (!item || !selected) return;
    setBusy(true);
    await onSwap(applySwap(item, selected), scope, selected);
    setBusy(false);
    onClose();
  }

  // Com busca, mostra tudo que casa (prescritas e calculadas); sem busca, as melhores equivalências primeiro.
  const nq = normalize(q.trim());
  const hit = (o: SwapOption) => normalize(o.name).includes(nq);
  const prescribedShown = merged ? (nq ? merged.prescribed.filter(hit) : merged.prescribed) : [];
  const calcAll = merged ? (nq ? merged.calculated.filter(hit) : merged.calculated) : [];
  const calcShown = nq || more ? calcAll : calcAll.slice(0, SHOWN_CALC);

  return (
    <BottomSheet
      open
      title={step === 'confirm' ? 'Confirmar troca' : 'Substituir'}
      onClose={onClose}
      footer={
        step === 'list' ? (
          selected ? (
            <Button variant="primary" size="lg" onClick={() => setStep('confirm')}>
              Trocar por {selected.name.length > 26 ? `${selected.name.slice(0, 24)}…` : selected.name}
            </Button>
          ) : undefined
        ) : (
          <>
            <Button onClick={() => setStep('list')}>Cancelar</Button>
            <Button variant="primary" disabled={busy} onClick={() => void confirm()}>
              Confirmar
            </Button>
          </>
        )
      }
    >
      {step === 'list' && (
        <div className="stack">
          <div className="card card--inset">
            <p className="muted">Item atual</p>
            <p className="strong">{item.name}</p>
            <p className="num">
              <strong>{fmtTrim(item.grams ?? 0)} {item.unit}</strong>
              {item.qty ? <span className="muted"> · {item.qty}</span> : null}
            </p>
            <p className="muted num">
              {fmt(base.kcal)} kcal · P {fmt(base.proteinG, 1)} · C {fmt(base.carbG, 1)} · G {fmt(base.fatG, 1)}
            </p>
          </div>

          {!merged && <p className="muted">Calculando opções…</p>}

          {merged && (
            <TextInput label="Buscar alimento" placeholder="ex.: acém, picanha, tilápia" value={q} onChange={setQ} autoComplete="off" autoCorrect="off" enterKeyHint="search" />
          )}

          {merged && prescribedShown.length > 0 && (
            <div className="stack stack--tight">
              <p className="field__label">Prescritas pela nutricionista</p>
              {prescribedShown.map((o) => (
                <OptionCard key={`p-${o.name}`} o={o} selected={selected === o} onPick={() => setSelected(o)} />
              ))}
            </div>
          )}

          {merged && (
            <div className="stack stack--tight">
              <p className="field__label">Calculadas pelo app</p>
              {noGroup && merged.calculated.length === 0 && <Notice tone="info">Não consegui classificar este alimento para calcular equivalentes. Só valem as opções prescritas.</Notice>}
              {!noGroup && merged.calculated.length === 0 && <Notice tone="info">Nenhuma equivalência calculada com os filtros atuais.</Notice>}
              {nq && calcAll.length === 0 && prescribedShown.length === 0 && <Notice tone="info">Nada com “{q.trim()}” neste grupo de alimentos.</Notice>}
              {calcShown.map((o) => (
                <OptionCard key={`c-${o.key}`} o={o} selected={selected === o} onPick={() => setSelected(o)} />
              ))}
              {!nq && calcAll.length > SHOWN_CALC && !more && (
                <Button block onClick={() => setMore(true)}>
                  Mostrar mais {calcAll.length - SHOWN_CALC}
                </Button>
              )}
              <p className="muted">A quantidade iguala o macro principal do grupo; os outros macros mostram o desvio. Confira antes de trocar.</p>
            </div>
          )}
        </div>
      )}

      {step === 'confirm' && selected && (
        <div className="stack">
          <div className="grid-2">
            <div className="card card--inset">
              <p className="muted">Antes</p>
              <p className="strong clamp-2">{item.name}</p>
              <p className="num"><strong>{fmtTrim(item.grams ?? 0)} {item.unit}</strong></p>
              <p className="muted num">{fmt(base.kcal)} kcal</p>
              <p className="muted num">P {fmt(base.proteinG, 1)} · C {fmt(base.carbG, 1)} · G {fmt(base.fatG, 1)}</p>
            </div>
            <div className="card card--inset card--accent">
              <p className="muted">Depois</p>
              <p className="strong clamp-2">{selected.name}</p>
              <p className="num"><strong>{fmtTrim(selected.grams ?? 0)} {selected.unit}</strong></p>
              <p className="muted num">{after ? `${fmt(after.kcal)} kcal` : '—'}</p>
              <p className="muted num">{after ? `P ${fmt(after.proteinG, 1)} · C ${fmt(after.carbG, 1)} · G ${fmt(after.fatG, 1)}` : ''}</p>
            </div>
          </div>
          {selected.diff && <DiffChips diff={selected.diff} attention={selected.attention} />}
          {selected.attention && <Notice tone="warn">Esta troca muda as calorias da refeição em mais de 10%.</Notice>}

          {allowDay && !allowAlways ? (
            <Notice tone="info">Este item só existe hoje (veio de uma regra): a troca vale só para hoje.</Notice>
          ) : allowDay ? (
            <div className="stack stack--tight">
              <p className="field__label">Vale para</p>
              <Tabs<SwapScope>
                ariaLabel="Escopo da troca"
                value={scope}
                onChange={setScope}
                options={[
                  { value: 'day', label: 'Só hoje' },
                  { value: 'always', label: 'Sempre nessa refeição' },
                ]}
              />
              <p className="muted">{scope === 'day' ? 'O plano não muda.' : 'A troca fica permanente no plano.'}</p>
            </div>
          ) : (
            <Notice tone="info">Na tela do Plano a troca é permanente.</Notice>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
