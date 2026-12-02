import { useEffect, useState } from 'react';
import { removeEntry, restoreEntry, updateEntry } from '../../db/diaryRepo';
import type { DiaryEntry, Meal } from '../../db/schemas';
import type { FoodRef } from '../../data/foods';
import { getFood } from '../../data/foods';
import { BottomSheet, Button, Select, useSnackbar } from '../../ui';
import { PortionForm, selectedMeasure, type PortionState } from './PortionForm';
import { measureText } from '../../domain/measures';

interface Props {
  entry: DiaryEntry | null;
  meals: Meal[];
  onClose: () => void;
}

/** Editar quantidade/refeição de um item do diário, ou removê-lo (com desfazer). */
export function EntryEditSheet({ entry, meals, onClose }: Props) {
  const [food, setFood] = useState<FoodRef | null>(null);
  const [portion, setPortion] = useState<PortionState>({ grams: null, measureIdx: null, qty: 1 });
  const [mealId, setMealId] = useState('');
  const snack = useSnackbar();

  useEffect(() => {
    if (!entry) return;
    setMealId(entry.mealId);
    setPortion({ grams: entry.grams, measureIdx: null, qty: 1 });
    // Usa o alimento atual (para ter as medidas caseiras); se sumiu, o snapshot do registro.
    void getFood(entry.key).then((f) =>
      setFood(
        f
          ? { ...f, per100g: entry.per100g }
          : { key: entry.key, name: entry.name, per100g: entry.per100g, group: '', brand: null, measures: [], source: 'custom' },
      ),
    );
  }, [entry]);

  if (!entry) return null;

  async function save() {
    if (!entry || !food || !portion.grams || portion.grams <= 0) return;
    const m = selectedMeasure(food, portion);
    await updateEntry(entry.id as number, { grams: portion.grams, qtyText: m ? measureText(m.m, m.qty) : null, mealId });
    onClose();
  }

  async function remove() {
    if (!entry) return;
    const removed = await removeEntry(entry.id as number);
    onClose();
    if (removed) snack.show({ message: `${removed.name} removido.`, actionLabel: 'Desfazer', onAction: () => void restoreEntry(removed) });
  }

  const orphan = !meals.some((m) => m.id === entry.mealId);
  const options = [...meals.map((m) => ({ value: m.id, label: `${m.time} · ${m.name}` })), ...(orphan ? [{ value: entry.mealId, label: 'Outras refeições' }] : [])];

  return (
    <BottomSheet
      open
      title="Editar item"
      onClose={onClose}
      footer={
        <>
          <Button variant="danger" onClick={() => void remove()}>
            Remover
          </Button>
          <Button variant="primary" disabled={!portion.grams || portion.grams <= 0} onClick={() => void save()}>
            Salvar
          </Button>
        </>
      }
    >
      {food && (
        <div className="stack">
          <PortionForm food={food} value={portion} onChange={setPortion} />
          <Select label="Refeição" value={mealId} options={options} onChange={setMealId} />
        </div>
      )}
    </BottomSheet>
  );
}
