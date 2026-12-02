import { useState } from 'react';
import { updatePlan } from '../../db/planRepo';
import type { Plan, PlanItem } from '../../db/schemas';
import type { FoodRef } from '../../data/foods';
import { BottomSheet, Button, useSnackbar } from '../../ui';
import { CustomFoodSheet } from '../diary/CustomFoodSheet';
import { FoodPicker } from '../diary/FoodPicker';
import { initialPortion, PortionForm, type PortionState } from '../diary/PortionForm';

interface Props {
  plan: Plan;
  at: { mealId: string; optionId: string } | null;
  onClose: () => void;
}

/** Adiciona um alimento a uma opção do plano (vale sempre). */
export function AddToOptionSheet({ plan, at, onClose }: Props) {
  const [food, setFood] = useState<FoodRef | null>(null);
  const [portion, setPortion] = useState<PortionState>({ grams: 100, measureIdx: null, qty: 1 });
  const [custom, setCustom] = useState(false);
  const snack = useSnackbar();

  const choose = (f: FoodRef) => {
    setPortion(initialPortion(f));
    setFood(f);
  };

  async function confirm() {
    if (!food || !at || !portion.grams) return;
    const m = food.measures[portion.measureIdx ?? -1];
    const newItem: PlanItem = {
      id: `u-${Date.now().toString(36)}`,
      name: food.name,
      matchedName: food.name,
      key: food.key,
      per100g: food.per100g,
      grams: portion.grams,
      unit: 'g',
      qty: m ? `${portion.qty} × ${m.name}` : null,
      free: false,
      alert: null,
      subs: null,
    };
    const before = plan;
    await updatePlan({
      ...plan,
      meals: plan.meals.map((x) => (x.id !== at.mealId ? x : { ...x, options: x.options.map((o) => (o.id !== at.optionId ? o : { ...o, items: [...o.items, newItem] })) })),
    });
    setFood(null);
    onClose();
    snack.show({ message: `${food.name} adicionado ao plano.`, actionLabel: 'Desfazer', onAction: () => void updatePlan(before) });
  }

  return (
    <>
      <BottomSheet
        open={!!at}
        title={food ? 'Quanto entra no plano?' : 'Adicionar ao plano'}
        onClose={() => {
          setFood(null);
          onClose();
        }}
        footer={
          food ? (
            <>
              <Button onClick={() => setFood(null)}>Voltar</Button>
              <Button variant="primary" disabled={!portion.grams || portion.grams <= 0} onClick={() => void confirm()}>
                Adicionar
              </Button>
            </>
          ) : undefined
        }
      >
        {food ? <PortionForm food={food} value={portion} onChange={setPortion} /> : <FoodPicker hideRecipes onPick={choose} onCreateFood={() => setCustom(true)} />}
      </BottomSheet>
      <CustomFoodSheet open={custom} onClose={() => setCustom(false)} onSaved={choose} />
    </>
  );
}
