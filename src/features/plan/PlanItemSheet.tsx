import { useEffect, useState } from 'react';
import { updatePlan } from '../../db/planRepo';
import type { Plan, PlanItem } from '../../db/schemas';
import { fmt, fmtTrim } from '../../lib/format';
import { itemMacros } from '../../plan/totals';
import { BottomSheet, Button, Notice, NumberInput, useSnackbar } from '../../ui';

interface Props {
  plan: Plan;
  at: { mealId: string; optionId: string; itemId: string } | null;
  onClose: () => void;
}

/** Edita a quantidade de um item do plano (vale sempre) ou remove o item. */
export function PlanItemSheet({ plan, at, onClose }: Props) {
  const item = at ? plan.meals.find((m) => m.id === at.mealId)?.options.find((o) => o.id === at.optionId)?.items.find((i) => i.id === at.itemId) : undefined;
  const [grams, setGrams] = useState<number | null>(item?.grams ?? null);
  const snack = useSnackbar();

  useEffect(() => setGrams(item?.grams ?? null), [item?.id, item?.grams]);

  if (!at || !item) return null;

  const mutate = async (fn: (items: PlanItem[]) => PlanItem[]) => {
    const next: Plan = {
      ...plan,
      meals: plan.meals.map((m) =>
        m.id !== at.mealId ? m : { ...m, options: m.options.map((o) => (o.id !== at.optionId ? o : { ...o, items: fn(o.items) })) },
      ),
    };
    await updatePlan(next);
  };

  async function save() {
    if (!grams || grams <= 0) return;
    await mutate((items) => items.map((i) => (i.id === item!.id ? { ...i, grams, qty: null } : i)));
    onClose();
  }

  async function remove() {
    const before = plan;
    await mutate((items) => items.filter((i) => i.id !== item!.id));
    onClose();
    snack.show({ message: `${item!.name} removido do plano.`, actionLabel: 'Desfazer', onAction: () => void updatePlan(before) });
  }

  const m = itemMacros({ ...item, grams: grams ?? 0 });
  return (
    <BottomSheet
      open
      title="Editar item do plano"
      onClose={onClose}
      footer={
        <>
          <Button variant="danger" onClick={() => void remove()}>
            Remover
          </Button>
          <Button variant="primary" disabled={!item.free && (!grams || grams <= 0)} onClick={() => void save()}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="stack">
        <div>
          <p className="strong">{item.name}</p>
          <p className="muted num">
            {item.matchedName ?? 'sem valores nutricionais'}
            {item.qty ? ` · prescrito: ${item.qty}` : ''}
          </p>
        </div>
        {item.alert && <Notice tone="warn">{item.alert}</Notice>}
        {item.free ? (
          <Notice tone="info">Item "à vontade": não entra na soma.</Notice>
        ) : (
          <>
            <NumberInput label="Quantidade" unit={item.unit} value={grams} onChange={setGrams} hint="A mudança vale sempre que esta refeição aparece no plano. A medida caseira original deixa de ser exibida." />
            <div className="preview" aria-label="Valores desta quantidade">
              <div><p className="preview__label">kcal</p><p className="preview__value num">{fmt(m.kcal)}</p></div>
              <div><p className="preview__label">Proteína</p><p className="preview__value num">{fmt(m.proteinG, 1)}</p></div>
              <div><p className="preview__label">Carbo</p><p className="preview__value num">{fmt(m.carbG, 1)}</p></div>
              <div><p className="preview__label">Gordura</p><p className="preview__value num">{fmt(m.fatG, 1)}</p></div>
            </div>
            <p className="muted">Original: {fmtTrim(item.grams ?? 0)} {item.unit}</p>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
