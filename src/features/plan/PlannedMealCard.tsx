import { useState } from 'react';
import { ArrowLeftRight, Check, Plus, SkipForward, Undo2 } from 'lucide-react';
import { eatMeal, resolveDayMeal, setDayItems, setDayOption, skipMeal, uneatMeal, unskipMeal, updatePlan } from '../../db/planRepo';
import type { Redistribution } from '../../plan/redistribute';
import type { DayItem, DayMeal, DiaryEntry, Plan, PlanMeal } from '../../db/schemas';
import { replaceInDayItems, replaceInPlan } from '../../plan/swapApply';
import { useMarmitas } from '../../db/prepRepo';
import { useSetting } from '../../db/settings';
import { fifoPick, freshness } from '../../prep/shelf';
import { dayLabel } from '../../lib/format';
import { todayISO } from '../../domain/dates';
import { dayTotals, entryMacros } from '../../domain/diary';
import { fmt, fmtSigned, fmtTrim } from '../../lib/format';
import { itemMacros, itemsTotals } from '../../plan/totals';
import { Badge, Button, Card, Chip, Notice, useSnackbar } from '../../ui';
import { DayItemSheet } from './DayItemSheet';
import { RuleSheet } from './RuleSheet';
import { SubstituteSheet, type SwapScope } from './SubstituteSheet';

interface Props {
  plan: Plan;
  meal: PlanMeal;
  date: string;
  dm: DayMeal | undefined;
  /** Registros do diário nesta refeição e dia. */
  entries: DiaryEntry[];
  /** Redistribuição do dia (fator das refeições que faltam). */
  redist: Redistribution;
  onAdd: () => void;
  onEditEntry: (e: DiaryEntry) => void;
}

/** Refeição do plano no Hoje: opção do dia em 1 toque, itens, "Comi" e planejado × registrado sempre visíveis. */
export function PlannedMealCard({ plan, meal, date, dm, entries, redist, onAdd, onEditEntry }: Props) {
  const r = resolveDayMeal(meal, dm, redist.factor);
  const snack = useSnackbar();
  const [editItem, setEditItem] = useState<string | null>(null);
  const [rule, setRule] = useState<string | null>(null);
  const [swapItem, setSwapItem] = useState<DayItem | null>(null);
  const stock = useMarmitas();
  const eligible = useSetting('marmitaSlots');

  const planned = itemsTotals(r.skipped ? [] : r.items);
  const logged = dayTotals(entries);
  const extras = entries.filter((e) => e.source !== 'plan');
  const applicable = meal.rules.filter((x) => x.removeItemIds.some((id) => r.items.some((i) => i.itemId === id)));
  const delta = logged.kcal - planned.kcal;

  async function swap(shown: DayItem, scope: SwapScope) {
    if (!swapItem) return;
    // A tela mostra base × fator do dia; grava-se sempre na base.
    const swapped: DayItem = r.factor === 1 || shown.grams == null || swapItem.fixed ? shown : { ...shown, grams: shown.grams / r.factor };
    const id = swapItem.itemId;
    const prevItems = dm?.items ?? null;
    const was = swapItem.name;
    if (scope === 'day') {
      await setDayItems(date, meal, r.optionId, replaceInDayItems(r.baseItems, id, swapped));
    } else {
      await updatePlan(replaceInPlan(plan, meal.id, r.optionId, id, swapped));
      if (dm?.items) await setDayItems(date, meal, r.optionId, replaceInDayItems(dm.items, id, swapped));
    }
    snack.show({
      message: `Trocado: ${was} → ${swapped.name}`,
      actionLabel: 'Desfazer',
      duration: 6000,
      onAction: () => {
        if (scope === 'always') void updatePlan(plan);
        void setDayItems(date, meal, r.optionId, prevItems);
      },
    });
  }

  async function toggleEaten() {
    if (r.eaten) {
      await uneatMeal(date, meal);
      return;
    }
    await eatMeal(date, meal, redist.factor);
    snack.show({ message: `${meal.name} registrada.`, actionLabel: 'Desfazer', onAction: () => void uneatMeal(date, meal) });
  }

  async function skip() {
    await skipMeal(date, meal);
    snack.show({
      message: redist.pendingMeals > 1 ? `${meal.name} pulada. As kcal dela foram para as próximas refeições.` : `${meal.name} pulada.`,
      actionLabel: 'Desfazer',
      onAction: () => void unskipMeal(date, meal),
    });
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
            <p className="muted">{r.skipped ? 'pulada' : r.factor !== 1 ? 'redistribuído' : 'planejado'}</p>
          </div>
        </div>

        {meal.options.length > 1 && !r.skipped && (
          <div className="chip-row" role="group" aria-label={`Opção de ${meal.name}`}>
            {meal.options.map((o) => (
              <Chip key={o.id} selected={o.id === r.optionId} disabled={r.eaten} onClick={() => void setDayOption(date, meal, o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
        )}

        {r.skipped && (
          <Notice tone="info">
            Refeição pulada. {redist.pendingMeals > 0 ? 'As kcal dela foram redistribuídas nas refeições que faltam.' : 'Não há outra refeição pendente para receber as kcal.'}
          </Notice>
        )}

        {!r.skipped && (
        <div>
          {r.items.map((it) => {
            const m = itemMacros(it);
            const canEdit = !r.eaten && !it.free && it.grams != null;
            return (
              <div className="list-item" key={it.itemId}>
              <button type="button" className="list-btn grow" disabled={!canEdit} onClick={() => setEditItem(it.itemId)} aria-label={`Ajustar ${it.name} só hoje`}>
                <div className="grow">
                  <p className="strong clamp-2">{it.name}</p>
                  <p className="muted num clamp-2">
                    {it.free ? 'à vontade' : it.skipped ? 'não comi hoje' : `${fmtTrim(it.grams ?? 0)} ${it.unit}`}
                    {it.qty && !it.skipped ? ` · ${it.qty}` : ''}
                    {it.fixed && !it.skipped && r.factor !== 1 ? ' · fixo' : ''}
                  </p>
                  {!it.free && it.per100g == null && <Badge tone="error">sem valores</Badge>}
                  {it.extra && <Badge tone="accent">regra aplicada</Badge>}
                </div>
                <p className="strong num">{it.free ? '' : it.skipped ? '—' : `${fmt(m.kcal)} kcal`}</p>
              </button>
              <Button variant="quiet" icon={ArrowLeftRight} aria-label={`Substituir ${it.name}`} disabled={!canEdit || !!it.skipped} onClick={() => setSwapItem(it)} />
              </div>
            );
          })}
        </div>
        )}

        {r.adjusted && !r.eaten && !r.skipped && <Badge tone="accent">ajustado para hoje</Badge>}

        {!r.eaten &&
          !r.skipped &&
          eligible.some((e) => e.mealId === meal.id && e.optionId === r.optionId) &&
          (() => {
            const unit = fifoPick(stock, { mealId: meal.id, optionId: r.optionId }, todayISO());
            if (!unit) return null;
            const f = freshness(unit.expiresAt, todayISO());
            return (
              <Notice tone={f.state === 'vencida' || f.state === 'hoje' ? 'warn' : 'info'}>
                Marmita pronta no estoque · vence {dayLabel(unit.expiresAt)}. O "Comi" baixa do estoque.
              </Notice>
            );
          })()}

        {!r.eaten &&
          !r.skipped &&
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

        {r.skipped ? (
          <Button block icon={Undo2} onClick={() => void unskipMeal(date, meal)}>
            Desfazer pulo
          </Button>
        ) : (
          <>
            <Button variant={r.eaten ? 'primary' : 'secondary'} size="lg" block icon={r.eaten ? Check : undefined} aria-pressed={r.eaten} onClick={() => void toggleEaten()}>
              {r.eaten ? 'Comi · toque para desfazer' : 'Comi'}
            </Button>
            {!r.eaten && (
              <Button variant="ghost" block icon={SkipForward} onClick={() => void skip()}>
                Pular refeição
              </Button>
            )}
          </>
        )}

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

      <SubstituteSheet item={swapItem} defaultScope="day" allowDay allowAlways={!swapItem?.extra} onSwap={(s, scope) => swap(s as DayItem, scope)} onClose={() => setSwapItem(null)} />
      <DayItemSheet date={date} meal={meal} optionId={r.optionId} items={r.items} baseItems={r.baseItems} factor={r.factor} adjusted={r.adjusted} itemId={editItem} onClose={() => setEditItem(null)} />
      <RuleSheet
        date={date}
        meal={meal}
        optionId={r.optionId}
        items={r.items}
        baseItems={r.baseItems}
        factor={r.factor}
        previous={dm?.items ?? null}
        rule={meal.rules.find((x) => x.id === rule) ?? null}
        onClose={() => setRule(null)}
      />
    </Card>
  );
}
