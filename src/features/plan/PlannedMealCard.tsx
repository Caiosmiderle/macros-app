import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { eatMeal, resolveDayMeal, setDayOption, uneatMeal } from '../../db/planRepo';
import type { DayMeal, DiaryEntry, PlanMeal } from '../../db/schemas';
import { dayTotals, entryMacros } from '../../domain/diary';
import { fmt, fmtSigned, fmtTrim } from '../../lib/format';
import { itemMacros, itemsTotals } from '../../plan/totals';
import { Badge, Button, Card, Chip, Notice, useSnackbar } from '../../ui';
import { DayItemSheet } from './DayItemSheet';
import { RuleSheet } from './RuleSheet';

interface Props {
  meal: PlanMeal;
  date: string;
  dm: DayMeal | undefined;
  /** Registros do diário nesta refeição e dia. */
  entries: DiaryEntry[];
  onAdd: () => void;
  onEditEntry: (e: DiaryEntry) => void;
}

/** Refeição do plano no Hoje: opção do dia em 1 toque, itens, "Comi" e planejado × registrado sempre visíveis. */
export function PlannedMealCard({ meal, date, dm, entries, onAdd, onEditEntry }: Props) {
  const r = resolveDayMeal(meal, dm);
  const snack = useSnackbar();
  const [editItem, setEditItem] = useState<string | null>(null);
  const [rule, setRule] = useState<string | null>(null);

  const planned = itemsTotals(r.items);
  const logged = dayTotals(entries);
  const extras = entries.filter((e) => e.source !== 'plan');
  const applicable = meal.rules.filter((x) => x.removeItemIds.some((id) => r.items.some((i) => i.itemId === id)));
  const delta = logged.kcal - planned.kcal;

  async function toggleEaten() {
    if (r.eaten) {
      await uneatMeal(date, meal);
      return;
    }
    await eatMeal(date, meal);
    snack.show({ message: `${meal.name} registrada.`, actionLabel: 'Desfazer', onAction: () => void uneatMeal(date, meal) });
  }

  return (
    <Card aria-label={meal.name}>
      <div className="stack">
        <div className="meal-head">
          <div>
            <p className="muted num">{meal.time}</p>
            <h2 className="meal-head__name">{meal.name}</h2>
          </div>
          <div className="align-right">
            <p className="mid-num num">
              {fmt(planned.kcal)}
              <span className="muted"> kcal</span>
            </p>
            <p className="muted">planejado</p>
          </div>
        </div>

        {meal.options.length > 1 && (
          <div className="chip-row" role="group" aria-label={`Opção de ${meal.name}`}>
            {meal.options.map((o) => (
              <Chip key={o.id} selected={o.id === r.optionId} disabled={r.eaten} onClick={() => void setDayOption(date, meal, o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
        )}

        <div>
          {r.items.map((it) => {
            const m = itemMacros(it);
            const canEdit = !r.eaten && !it.free && it.grams != null;
            return (
              <button type="button" key={it.itemId} className="list-btn" disabled={!canEdit} onClick={() => setEditItem(it.itemId)} aria-label={`Ajustar ${it.name} só hoje`}>
                <div className="grow">
                  <p className="strong clamp-2">{it.name}</p>
                  <p className="muted num clamp-2">
                    {it.free ? 'à vontade' : `${fmtTrim(it.grams ?? 0)} ${it.unit}`}
                    {it.qty ? ` · ${it.qty}` : ''}
                  </p>
                  {!it.free && it.per100g == null && <Badge tone="error">sem valores</Badge>}
                  {it.extra && <Badge tone="accent">regra aplicada</Badge>}
                </div>
                <p className="strong num">{it.free ? '' : `${fmt(m.kcal)} kcal`}</p>
              </button>
            );
          })}
        </div>

        {r.adjusted && !r.eaten && <Badge tone="accent">ajustado para hoje</Badge>}

        {!r.eaten &&
          applicable.map((x) => (
            <Button key={x.id} block onClick={() => setRule(x.id)}>
              Regra: {x.text.length > 46 ? `${x.text.slice(0, 44)}…` : x.text}
            </Button>
          ))}

        <p className="meal-macros num" aria-label="Planejado e registrado">
          <span>
            Planejado <strong>{fmt(planned.kcal)}</strong>
          </span>
          <span>
            Registrado <strong>{fmt(logged.kcal)}</strong> kcal
          </span>
          {entries.length > 0 && Math.abs(delta) >= 1 && <span>({fmtSigned(delta)})</span>}
        </p>
        {planned.missing.length > 0 && <Notice tone="warn">Algum item sem dado de {planned.missing.join(', ')}: o planejado pode estar abaixo do real.</Notice>}

        <Button variant={r.eaten ? 'primary' : 'secondary'} size="lg" block icon={r.eaten ? Check : undefined} aria-pressed={r.eaten} onClick={() => void toggleEaten()}>
          {r.eaten ? 'Comi · toque para desfazer' : 'Comi'}
        </Button>

        {extras.length > 0 && (
          <div>
            <p className="muted">Fora do plano</p>
            {extras.map((e) => (
              <button type="button" key={e.id} className="list-btn" onClick={() => onEditEntry(e)} aria-label={`Editar ${e.name}`}>
                <div className="grow">
                  <p className="strong clamp-2">{e.name}</p>
                  <p className="muted num">{e.qtyText ? `${e.qtyText} · ` : ''}{fmtTrim(e.grams)} g</p>
                </div>
                <p className="strong num">{fmt(entryMacros(e).kcal)} kcal</p>
              </button>
            ))}
          </div>
        )}

        <Button icon={Plus} block onClick={onAdd}>
          Adicionar fora do plano
        </Button>
      </div>

      <DayItemSheet date={date} meal={meal} optionId={r.optionId} items={r.items} adjusted={r.adjusted} itemId={editItem} onClose={() => setEditItem(null)} />
      <RuleSheet
        date={date}
        meal={meal}
        optionId={r.optionId}
        items={r.items}
        previous={dm?.items ?? null}
        rule={meal.rules.find((x) => x.id === rule) ?? null}
        onClose={() => setRule(null)}
      />
    </Card>
  );
}
