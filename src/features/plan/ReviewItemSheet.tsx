import { useState } from 'react';
import { db } from '../../db/db';
import type { CustomFood } from '../../db/schemas';
import type { FoodRef } from '../../data/foods';
import { deriveForOption, isUnknown, type DraftItem } from '../../plan/draft';
import { fmt, fmtTrim } from '../../lib/format';
import { Badge, BottomSheet, Button, Chip, Notice, NumberInput } from '../../ui';
import { CustomFoodSheet } from '../diary/CustomFoodSheet';
import { FoodPicker } from '../diary/FoodPicker';
import { updateDraft, useDraft } from './draftStore';

interface Props {
  at: { mealId: string; optionId: string; itemId: string } | null;
  onClose: () => void;
}

const STATUS_LABEL = { ok: 'casado', check: 'confira', missing: 'sem base', label: 'precisa de rótulo' } as const;
const STATUS_TONE = { ok: 'accent', check: 'warn', missing: 'error', label: 'warn' } as const;

export function ReviewItemSheet({ at, onClose }: Props) {
  const draft = useDraft();
  const [picker, setPicker] = useState(false);
  const [label, setLabel] = useState(false);
  if (!at || !draft) return null;
  const meal = draft.meals.find((m) => m.id === at.mealId);
  const option = meal?.options.find((o) => o.id === at.optionId);
  const item = option?.items.find((i) => i.id === at.itemId);
  if (!meal || !option || !item) return null;

  const edit = (fn: (i: DraftItem) => void) =>
    updateDraft((d) => {
      const i = d.meals.find((m) => m.id === at.mealId)?.options.find((o) => o.id === at.optionId)?.items.find((x) => x.id === at.itemId);
      if (i) fn(i);
    });

  const choose = (key: string, name: string, per100g: DraftItem['per100g']) =>
    edit((i) => {
      i.key = key;
      i.matchedName = name;
      i.per100g = per100g;
      i.status = 'ok';
      i.derived = null;
    });

  const derivedInfo = deriveForOption(option);
  const myDerived = derivedInfo && derivedInfo.itemId === item.id ? derivedInfo.result : null;

  async function useDerived() {
    if (!myDerived?.ok) return;
    const v = myDerived.derived.per100g;
    const food: CustomFood = {
      name: item!.name,
      k: v.k ?? 0,
      p: v.p ?? 0,
      f: v.f ?? 0,
      c: v.c ?? 0,
      fi: null,
      na: null,
      source: 'derived',
      createdAt: new Date().toISOString(),
    };
    const id = (await db.customFoods.add(food)) as number;
    choose(`custom:${id}`, item!.name, v);
  }

  return (
    <BottomSheet
      open
      title="Revisar item"
      onClose={onClose}
      footer={
        <>
          <Button
            variant={item.excluded ? 'primary' : 'danger'}
            onClick={() => {
              edit((i) => {
                i.excluded = !i.excluded;
                i.reviewed = true;
              });
              onClose();
            }}
          >
            {item.excluded ? 'Incluir de novo' : 'Excluir item'}
          </Button>
          <Button
            variant="primary"
            disabled={!item.excluded && isUnknown(item)}
            onClick={() => {
              edit((i) => {
                i.reviewed = true;
              });
              onClose();
            }}
          >
            Confirmar item
          </Button>
        </>
      }
    >
      <div className="stack">
        <div>
          <p className="muted">No plano ({meal.name} · {option.label})</p>
          <p className="strong">{item.name}</p>
          <p className="muted num">
            {item.free ? 'à vontade' : `${fmtTrim(item.grams ?? 0)} ${item.unit}`}
            {item.qty ? ` · ${item.qty}` : ''}
          </p>
        </div>

        {item.alert && <Notice tone="warn">{item.alert}</Notice>}

        <div className="stack stack--tight">
          <div className="row row--spread">
            <p className="field__label">Casado com</p>
            <Badge tone={STATUS_TONE[item.status]}>{STATUS_LABEL[item.status]}</Badge>
          </div>
          {item.per100g ? (
            <div>
              <p className="strong">{item.matchedName}</p>
              <p className="muted num">
                {item.per100g.k == null ? 'sem dado' : `${fmt(item.per100g.k)} kcal`} · P {item.per100g.p == null ? '—' : fmtTrim(item.per100g.p)} · C {item.per100g.c == null ? '—' : fmtTrim(item.per100g.c)} · G {item.per100g.f == null ? '—' : fmtTrim(item.per100g.f)} /100 g
              </p>
            </div>
          ) : (
            <Notice tone="warn">Sem valores nutricionais. Escolha na base, preencha o rótulo ou deduza pela diferença.</Notice>
          )}
          {item.status === 'check' && item.query !== item.name && <p className="muted">Casado pela busca "{item.query}".</p>}
        </div>

        {myDerived && (
          <div className="stack stack--tight">
            {myDerived.ok ? (
              <>
                <Notice tone="info">
                  Deduzido pela diferença contra o PDF: {fmt(myDerived.derived.per100g.k ?? 0)} kcal · P {fmtTrim(myDerived.derived.per100g.p ?? 0)} · C {fmtTrim(myDerived.derived.per100g.c ?? 0)} · G {fmtTrim(myDerived.derived.per100g.f ?? 0)} por 100 g. Confira com o rótulo se puder.
                </Notice>
                <Button block onClick={() => void useDerived()}>
                  Usar valores deduzidos
                </Button>
              </>
            ) : (
              <Notice tone="warn">{myDerived.reason}</Notice>
            )}
          </div>
        )}

        {item.candidates.length > 0 && (
          <div className="stack stack--tight">
            <p className="field__label">Outras opções da base</p>
            <div className="chip-row">
              {item.candidates.map((c) => (
                <Chip key={c.food.key} selected={item.key === c.food.key} onClick={() => choose(c.food.key, c.food.name, c.food.per100g)}>
                  {c.food.name}
                </Chip>
              ))}
            </div>
          </div>
        )}

        <Button block onClick={() => setPicker(true)}>
          Buscar outro alimento
        </Button>
        <Button block onClick={() => setLabel(true)}>
          Preencher pelo rótulo
        </Button>

        {!item.free && (
          <NumberInput
            label="Quantidade no plano"
            unit={item.unit}
            value={item.grams}
            onChange={(g) =>
              edit((i) => {
                if (g && g > 0) i.grams = g;
              })
            }
          />
        )}
        <Chip
          selected={item.free}
          onClick={() =>
            edit((i) => {
              i.free = !i.free;
              if (i.free) i.grams = null;
              else i.grams = i.grams ?? 100;
            })
          }
        >
          À vontade (não entra na soma)
        </Chip>

        {item.subs && (
          <div className="stack stack--tight">
            <p className="field__label">Substituições prescritas ({item.subs.alternatives.length})</p>
            <p className="muted">Base de {fmtTrim(item.subs.baseGrams)} g. Guardadas como vieram.</p>
            {item.subs.alternatives.map((a) => (
              <div className="list-item" key={a.name}>
                <div className="grow">
                  <p className="clamp-2">{a.name}</p>
                  <p className="muted num">{a.grams == null ? '' : `${fmtTrim(a.grams)} ${a.unit}`}{a.qty ? ` · ${a.qty}` : ''}</p>
                </div>
                {a.status === 'ok' || a.status === 'check' ? <Badge tone="accent">na base</Badge> : <Badge tone="warn">{a.status === 'label' ? 'marca' : 'sem base'}</Badge>}
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomSheet open={picker} title="Buscar alimento" onClose={() => setPicker(false)}>
        <FoodPicker
          hideRecipes
          onPick={(f: FoodRef) => {
            choose(f.key, f.name, f.per100g);
            setPicker(false);
          }}
          onCreateFood={() => setLabel(true)}
        />
      </BottomSheet>
      <CustomFoodSheet
        open={label}
        prefillName={item.name}
        onClose={() => setLabel(false)}
        onSaved={(f) => {
          choose(f.key, f.name, f.per100g);
          setPicker(false);
        }}
      />
    </BottomSheet>
  );
}
