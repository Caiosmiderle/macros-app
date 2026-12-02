import { Minus, Plus } from 'lucide-react';
import type { FoodRef } from '../../data/foods';
import { gramsFromMeasure, type Measure } from '../../domain/measures';
import { macrosFor, hasCoreMacros } from '../../domain/nutrition';
import { fmt, fmtTrim } from '../../lib/format';
import { Badge, Button, Chip, Notice, NumberInput } from '../../ui';

export interface PortionState {
  grams: number | null;
  /** Índice da medida caseira escolhida (null = gramas digitados). */
  measureIdx: number | null;
  qty: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const PREFERRED = ['porção (Guia Alimentar)', 'porção', 'unidade', 'colher de sopa'];

/** Porção inicial: a última usada; senão uma medida típica; senão 100 g. */
export function initialPortion(food: FoodRef, last?: { grams: number } | null): PortionState {
  if (last) return { grams: last.grams, measureIdx: null, qty: 1 };
  for (const name of PREFERRED) {
    const i = food.measures.findIndex((m) => m.name === name);
    if (i >= 0) return { grams: round1(food.measures[i].grams), measureIdx: i, qty: 1 };
  }
  return { grams: 100, measureIdx: null, qty: 1 };
}

export function selectedMeasure(food: FoodRef, p: PortionState): { m: Measure; qty: number } | null {
  return p.measureIdx != null && food.measures[p.measureIdx] ? { m: food.measures[p.measureIdx], qty: p.qty } : null;
}

interface Props {
  food: FoodRef;
  value: PortionState;
  onChange: (v: PortionState) => void;
}

export function PortionForm({ food, value, onChange }: Props) {
  const grams = value.grams ?? 0;
  const m = macrosFor(food.per100g, grams);

  const pickMeasure = (i: number) => onChange({ measureIdx: i, qty: 1, grams: round1(gramsFromMeasure(food.measures[i], 1)) });
  const step = (d: number) => {
    if (value.measureIdx == null) return;
    const qty = Math.max(0.5, value.qty + d);
    onChange({ ...value, qty, grams: round1(gramsFromMeasure(food.measures[value.measureIdx], qty)) });
  };

  return (
    <div className="stack">
      <div>
        <p className="strong">{food.name}</p>
        <p className="muted num">
          {food.brand ? `${food.brand} · ` : ''}
          {food.per100g.k == null ? 'sem dado de kcal' : `${fmt(food.per100g.k)} kcal`} por 100 g
        </p>
      </div>

      {!hasCoreMacros(food.per100g) && (
        <Notice tone="warn">Esta base não traz todos os valores deste alimento. O que falta entra como 0 na soma, e eu aviso.</Notice>
      )}

      <div className="preview" aria-label="Valores desta porção">
        <div>
          <p className="preview__label">kcal</p>
          <p className="preview__value num">{fmt(m.kcal)}</p>
        </div>
        <div>
          <p className="preview__label">Proteína</p>
          <p className="preview__value num">{fmt(m.proteinG, 1)}</p>
        </div>
        <div>
          <p className="preview__label">Carbo</p>
          <p className="preview__value num">{fmt(m.carbG, 1)}</p>
        </div>
        <div>
          <p className="preview__label">Gordura</p>
          <p className="preview__value num">{fmt(m.fatG, 1)}</p>
        </div>
      </div>
      {m.missing.length > 0 && <Badge tone="warn">sem dado de {m.missing.join(', ')}</Badge>}

      <NumberInput
        label="Quantidade"
        unit="g"
        value={value.grams}
        onChange={(g) => onChange({ grams: g, measureIdx: null, qty: 1 })}
      />

      <div className="chip-row">
        {[50, 100, 150, 200].map((g) => (
          <Chip key={g} selected={value.measureIdx == null && value.grams === g} onClick={() => onChange({ grams: g, measureIdx: null, qty: 1 })}>
            {g} g
          </Chip>
        ))}
      </div>

      {food.measures.length > 0 && (
        <div className="stack stack--tight">
          <p className="field__label">Medida caseira</p>
          <div className="chip-row">
            {food.measures.map((ms, i) => (
              <Chip key={ms.name} selected={value.measureIdx === i} onClick={() => pickMeasure(i)}>
                {ms.name} · {fmtTrim(ms.grams)} g
              </Chip>
            ))}
          </div>
          {value.measureIdx != null && (
            <div className="stepper">
              <Button icon={Minus} aria-label="Menos meia medida" onClick={() => step(-0.5)} disabled={value.qty <= 0.5} />
              <p className="stepper__value num">{fmtTrim(value.qty)} × {food.measures[value.measureIdx].name}</p>
              <Button icon={Plus} aria-label="Mais meia medida" onClick={() => step(0.5)} />
            </div>
          )}
        </div>
      )}

    </div>
  );
}
