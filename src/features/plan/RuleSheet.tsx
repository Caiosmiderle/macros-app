import { setDayItems } from '../../db/planRepo';
import type { DayItem, PlanMeal, PlanRule } from '../../db/schemas';
import { fmt, fmtSigned } from '../../lib/format';
import { unscaleDayItems } from '../../plan/redistribute';
import { applyRule } from '../../plan/rules';
import { itemsTotals } from '../../plan/totals';
import { BottomSheet, Notice, useSnackbar } from '../../ui';

interface Props {
  date: string;
  meal: PlanMeal;
  optionId: string;
  items: DayItem[];
  /** Itens na base do plano e o fator de redistribuição do dia (o que se vê = base × fator). */
  baseItems?: DayItem[];
  factor?: number;
  /** Itens do dia antes da regra (null = os do plano), para o "Desfazer". */
  previous: DayItem[] | null;
  rule: PlanRule | null;
  onClose: () => void;
}

/** Regra da nutricionista aplicável com 1 toque (vale só para o dia). */
export function RuleSheet({ date, meal, optionId, items, baseItems = items, factor = 1, previous, rule, onClose }: Props) {
  const snack = useSnackbar();
  if (!rule) return null;
  const before = itemsTotals(items).kcal;

  return (
    <BottomSheet open title="Regra da nutricionista" onClose={onClose} auto>
      <div className="stack">
        <Notice tone="info">{rule.text}</Notice>
        <p className="field__label">Escolha uma opção (vale só hoje)</p>
        <div>
          {rule.addChoices.map((c, idx) => {
            const after = itemsTotals(applyRule(items, rule, idx)).kcal;
            const semValores = c.items.some((i) => i.per100g == null);
            return (
              <button
                type="button"
                key={c.label}
                className="list-btn"
                onClick={async () => {
                  await setDayItems(date, meal, optionId, unscaleDayItems(applyRule(items, rule, idx), baseItems, factor));
                  onClose();
                  snack.show({ message: `Regra aplicada hoje: ${c.label}`, actionLabel: 'Desfazer', onAction: () => void setDayItems(date, meal, optionId, previous) });
                }}
              >
                <div className="grow">
                  <p className="strong">{c.label}</p>
                  <p className="muted num">
                    {fmt(after)} kcal na refeição ({fmtSigned(after - before)})
                  </p>
                  {semValores && <p className="muted">Este alimento está sem valores na base: o total pode ficar abaixo do real.</p>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
}
