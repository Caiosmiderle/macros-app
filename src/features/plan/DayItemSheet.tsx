import { useEffect, useState } from 'react';
import { setDayItems } from '../../db/planRepo';
import type { DayItem, PlanMeal } from '../../db/schemas';
import type { FoodRef } from '../../data/foods';
import { NULL_PER100G } from '../../plan/totals';
import { BottomSheet, Button } from '../../ui';
import { unscaleDayItems } from '../../plan/redistribute';
import { PortionForm, type PortionState } from '../diary/PortionForm';

interface Props {
  date: string;
  meal: PlanMeal;
  optionId: string;
  items: DayItem[];
  /** Itens na base do plano e o fator de redistribuição do dia (o que se vê = base × fator). */
  baseItems?: DayItem[];
  factor?: number;
  adjusted: boolean;
  itemId: string | null;
  onClose: () => void;
}

/** Ajusta a quantidade de um item só neste dia (o plano não muda). */
export function DayItemSheet({ date, meal, optionId, items, baseItems = items, factor = 1, adjusted, itemId, onClose }: Props) {
  const item = items.find((i) => i.itemId === itemId);
  const [portion, setPortion] = useState<PortionState>({ grams: item?.grams ?? null, measureIdx: null, qty: 1 });
  useEffect(() => setPortion({ grams: item?.grams ?? null, measureIdx: null, qty: 1 }), [item?.itemId, item?.grams]);
  if (!item || item.free || item.grams == null) return null;

  const food: FoodRef = { key: item.key ?? `item:${item.itemId}`, name: item.name, per100g: item.per100g ?? NULL_PER100G, group: '', brand: null, measures: [], source: 'taco' };

  return (
    <BottomSheet
      open
      title="Ajustar só hoje"
      onClose={onClose}
      footer={
        <>
          {adjusted ? (
            <Button
              onClick={async () => {
                await setDayItems(date, meal, optionId, null);
                onClose();
              }}
            >
              Voltar ao plano
            </Button>
          ) : (
            <Button onClick={onClose}>Cancelar</Button>
          )}
          <Button
            variant="primary"
            disabled={!portion.grams || portion.grams <= 0}
            onClick={async () => {
              const shown = items.map((i) => (i.itemId === item.itemId ? { ...i, grams: portion.grams as number, qty: null } : i));
              await setDayItems(date, meal, optionId, unscaleDayItems(shown, baseItems, factor));
              onClose();
            }}
          >
            Salvar hoje
          </Button>
        </>
      }
    >
      <PortionForm food={food} value={portion} onChange={setPortion} />
    </BottomSheet>
  );
}
