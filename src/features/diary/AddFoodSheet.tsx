import { useEffect, useState } from 'react';
import { lastPortion, addEntry, removeEntry, type RecentFood } from '../../db/diaryRepo';
import { getFood, type FoodRef } from '../../data/foods';
import type { Meal } from '../../db/schemas';
import { macrosFor } from '../../domain/nutrition';
import { BottomSheet, Button, useSnackbar } from '../../ui';
import { CustomFoodSheet } from './CustomFoodSheet';
import { FoodPicker } from './FoodPicker';
import { initialPortion, PortionForm, selectedMeasure, type PortionState } from './PortionForm';
import { RecipeSheet } from './RecipeSheet';
import { BarcodeSheet } from '../barcode/BarcodeSheet';

interface Props {
  meal: Meal | null;
  date: string;
  onClose: () => void;
}

/** Máx. 3 toques: "+ Adicionar" → toque no alimento (recentes/busca) → "Adicionar". */
export function AddFoodSheet({ meal, date, onClose }: Props) {
  const [food, setFood] = useState<FoodRef | null>(null);
  const [portion, setPortion] = useState<PortionState>({ grams: 100, measureIdx: null, qty: 1 });
  const [customOpen, setCustomOpen] = useState(false);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [recipe, setRecipe] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const snack = useSnackbar();

  useEffect(() => {
    if (!meal) {
      setFood(null);
    }
  }, [meal]);

  async function choose(f: FoodRef) {
    const last = await lastPortion(f.key);
    setPortion(initialPortion(f, last));
    setFood(f);
  }

  async function quickAdd(r: RecentFood) {
    if (!meal) return;
    const f = await getFood(r.key);
    if (!f) {
      snack.show({ message: 'Esse alimento não existe mais.' });
      return;
    }
    const id = await addEntry({ food: f, date, mealId: meal.id, grams: r.lastGrams });
    snack.show({ message: `${f.name} · ${Math.round(macrosFor(f.per100g, r.lastGrams).kcal)} kcal`, actionLabel: 'Desfazer', onAction: () => void removeEntry(id) });
    setFood(null);
    onClose();
  }

  async function confirm() {
    if (!food || !meal || !portion.grams || portion.grams <= 0) return;
    const id = await addEntry({ food, date, mealId: meal.id, grams: portion.grams, measure: selectedMeasure(food, portion) });
    const kcal = Math.round(macrosFor(food.per100g, portion.grams).kcal);
    snack.show({ message: `${food.name} · ${kcal} kcal`, actionLabel: 'Desfazer', onAction: () => void removeEntry(id) });
    setFood(null);
    onClose();
  }

  return (
    <>
      <BottomSheet
        open={!!meal}
        title={food ? 'Quanto você comeu?' : `Adicionar em ${meal?.name ?? ''}`}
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
        {food ? (
          <PortionForm food={food} value={portion} onChange={setPortion} />
        ) : (
          <FoodPicker
            onPick={(f) => void choose(f)}
            onQuickAdd={(r) => void quickAdd(r)}
            onBarcode={() => setBarcodeOpen(true)}
            onCreateFood={() => setCustomOpen(true)}
            onNewRecipe={() => setRecipe({ open: true, id: null })}
            onEditRecipe={(id) => setRecipe({ open: true, id })}
          />
        )}
      </BottomSheet>
      <BarcodeSheet open={barcodeOpen} onClose={() => setBarcodeOpen(false)} onFood={(f) => void choose(f)} />
      <CustomFoodSheet open={customOpen} onClose={() => setCustomOpen(false)} onSaved={(f) => void choose(f)} />
      <RecipeSheet open={recipe.open} recipeId={recipe.id} onClose={() => setRecipe({ open: false, id: null })} />
    </>
  );
}
