import { useState } from 'react';
import { ArrowDown, ArrowLeftRight, ArrowUp, ChevronLeft, ChevronRight, ClipboardList, ListOrdered, Pencil, Plus, Scale, Star, Trash2 } from 'lucide-react';
import { deleteActivePlan, restorePlan, savePlan, updatePlan, useActivePlan } from '../../db/planRepo';
import { getSetting } from '../../db/settings';
import { addMeal, addOption, createEmptyPlan, moveItem, moveOption } from '../../plan/ops';
import type { Plan, PlanMeal } from '../../db/schemas';
import { fmt, fmtSigned, fmtTrim } from '../../lib/format';
import { useProfileData } from '../../lib/useProfileData';
import { compareToPdf } from '../../plan/validate';
import { planSummaryText } from '../../plan/text';
import { dayTotalFor, defaultOption, itemMacros, optionTotals } from '../../plan/totals';
import { AnimatedNumber, SwipeRow, Badge, Bar, Button, Card, CardTitle, Chip, Collapsible, CopyButton, EmptyState, HoldButton, Notice, PageHeader, useSnackbar } from '../../ui';
import { FitSheet, MealEditSheet } from './PlanBuilderSheets';
import { replaceInPlan } from '../../plan/swapApply';
import { SubstituteSheet } from './SubstituteSheet';
import type { PlanItem } from '../../db/schemas';
import { AddToOptionSheet } from './AddToOptionSheet';
import { ImportAIButton } from './ImportAIButton';
import { ImportButton } from './ImportButton';
import { PlanItemSheet } from './PlanItemSheet';

export function PlanPage() {
  const { loading, plan } = useActivePlan();
  const { calc } = useProfileData();
  const snack = useSnackbar();
  const [editing, setEditing] = useState<{ mealId: string; optionId: string; itemId: string } | null>(null);
  const [adding, setAdding] = useState<{ mealId: string; optionId: string } | null>(null);
  const [mealEdit, setMealEdit] = useState<{ mealId: string; optionId: string } | null>(null);
  const [fitOpen, setFitOpen] = useState(false);
  const [swapping, setSwapping] = useState<{ mealId: string; optionId: string; item: PlanItem } | null>(null);
  const [focus, setFocus] = useState<Record<string, string>>({});

  if (!loading && !plan) {
    return (
      <>
        <PageHeader title="Plano" />
        <Card>
          <EmptyState
            icon={ClipboardList}
            title="Monte ou importe seu plano"
            text="Crie um plano do zero (refeições, opções e itens, com macros ao vivo) ou importe um que você já tem: você revisa item por item antes de salvar."
            action={
              <div className="stack">
                <ImportButton />
                <ImportAIButton />
                <Button
                  size="lg"
                  block
                  icon={Plus}
                  onClick={async () => {
                    const meals = await getSetting('meals');
                    await savePlan(createEmptyPlan('Meu plano', meals));
                  }}
                >
                  Criar plano do zero
                </Button>
              </div>
            }
          />
        </Card>
      </>
    );
  }
  if (!plan) return null;

  const total = dayTotalFor(plan);
  const target = calc?.pace.target ?? null;

  return (
    <>
      <PageHeader title="Plano" subtitle={plan.name} action={<CopyButton getText={() => planSummaryText(plan)} label="Copiar" variant="secondary" />} />

      <Card>
        <div className="stack">
          <div>
            <p className="muted">Total do dia (combinação padrão)</p>
            <p className="big-num num">
              <AnimatedNumber value={total.kcal} />
              <span className="muted"> kcal</span>
            </p>
          </div>
          <p className="muted num">
            P {fmt(total.proteinG)} g · C {fmt(total.carbG)} g · G {fmt(total.fatG)} g
          </p>
          {target != null && calc && (
            <>
              <p className="num">
                Meta {fmt(target)} kcal · diferença <strong>{fmtSigned(total.kcal - target)} kcal</strong>
              </p>
              <div className="stack">
                <Bar kind="protein" label="Proteína" value={total.proteinG} max={calc.macros.proteinG} />
                <Bar kind="carb" label="Carboidrato" value={total.carbG} max={calc.macros.carbG} />
                <Bar kind="fat" label="Gordura" value={total.fatG} max={calc.macros.fatG} />
              </div>
              <Button icon={Scale} block onClick={() => setFitOpen(true)}>
                Ajustar quantidades à meta
              </Button>
            </>
          )}
          {total.missing.length > 0 && <Notice tone="warn">Algum item não tem dado de {total.missing.join(', ')}.</Notice>}
        </div>
      </Card>

      {plan.meals.map((m) => (
        <MealPanel
          key={m.id}
          plan={plan}
          meal={m}
          focusOption={focus[m.id]}
          onEditMeal={(optionId) => setMealEdit({ mealId: m.id, optionId })}
          onNewOption={async (optionId) => {
            const r = addOption(plan, m.id);
            await updatePlan(r.plan);
            setFocus((f) => ({ ...f, [m.id]: r.optionId }));
            void optionId;
          }}
          onSwapItem={(optionId, item) => setSwapping({ mealId: m.id, optionId, item })}
          onEditItem={(optionId, itemId) => setEditing({ mealId: m.id, optionId, itemId })}
          onAddItem={(optionId) => setAdding({ mealId: m.id, optionId })}
        />
      ))}

      <Button
        icon={Plus}
        block
        onClick={async () => {
          await updatePlan(addMeal(plan, 'Nova refeição', '15:00'));
        }}
      >
        Adicionar refeição
      </Button>

      <Card>
        <div className="stack">
          <CardTitle hint="Importar de novo substitui o plano ativo (o anterior fica guardado no backup até você excluir).">Gerenciar plano</CardTitle>
          <ImportButton label="Importar outro plano" variant="secondary" />
          <ImportAIButton />
          <HoldButton
            icon={Trash2}
            label="Segure para excluir o plano"
            hint="Segure o botão por 1 segundo para excluir"
            onComplete={async () => {
              const snap = await deleteActivePlan();
              if (snap) snack.show({ message: 'Plano excluído. O diário registrado foi mantido.', actionLabel: 'Desfazer', onAction: () => void restorePlan(snap), duration: 8000 });
            }}
          />
        </div>
      </Card>

      <SubstituteSheet
        item={swapping?.item ?? null}
        defaultScope="always"
        allowDay={false}
        onSwap={async (swapped) => {
          if (!swapping) return;
          const before = plan;
          await updatePlan(replaceInPlan(plan, swapping.mealId, swapping.optionId, swapping.item.id, swapped));
          snack.show({ message: `Trocado: ${swapping.item.name} → ${swapped.name}`, actionLabel: 'Desfazer', duration: 6000, onAction: () => void updatePlan(before) });
        }}
        onClose={() => setSwapping(null)}
      />
      <PlanItemSheet plan={plan} at={editing} onClose={() => setEditing(null)} />
      <AddToOptionSheet plan={plan} at={adding} onClose={() => setAdding(null)} />
      <MealEditSheet plan={plan} at={mealEdit} onClose={() => setMealEdit(null)} onOptionCreated={(mealId, optionId) => setFocus((f) => ({ ...f, [mealId]: optionId }))} />
      <FitSheet plan={plan} target={target} open={fitOpen} onClose={() => setFitOpen(false)} />
    </>
  );
}

function MealPanel({
  plan,
  meal,
  focusOption,
  onEditMeal,
  onNewOption,
  onSwapItem,
  onEditItem,
  onAddItem,
}: {
  plan: Plan;
  meal: PlanMeal;
  focusOption?: string;
  onEditMeal: (optionId: string) => void;
  onNewOption: (optionId: string) => void;
  onSwapItem: (optionId: string, item: PlanItem) => void;
  onEditItem: (optionId: string, itemId: string) => void;
  onAddItem: (optionId: string) => void;
}) {
  const [optionId, setOptionId] = useState(meal.defaultOptionId);
  const [sorting, setSorting] = useState<Plan | null>(null); // plano de antes de começar a reordenar (para desfazer)
  const snack = useSnackbar();
  const wanted = focusOption && meal.options.some((o) => o.id === focusOption) ? focusOption : optionId;
  const opt = meal.options.find((o) => o.id === wanted) ?? defaultOption(meal);
  const def = defaultOption(meal);
  const t = optionTotals(opt);
  const cmp = opt.pdf ? compareToPdf(t, opt.pdf) : null;

  async function setDefault() {
    await updatePlan({ ...plan, meals: plan.meals.map((m) => (m.id === meal.id ? { ...m, defaultOptionId: opt.id } : m)) });
  }

  return (
    <Card>
      <Collapsible
        label={`${meal.name}: ${Math.round(optionTotals(def).kcal)} kcal`}
        header={
          <div className="meal-head">
            <div>
              <p className="muted num">{meal.time}</p>
              <h2 className="meal-head__name">{meal.name}</h2>
            </div>
            <p className="mid-num num">
              {fmt(optionTotals(def).kcal)}
              <span className="muted"> kcal</span>
            </p>
          </div>
        }
      >
        <div className="stack spacer-top">
          <div className="chip-row">
            {meal.options.map((o) => (
              <Chip key={o.id} selected={o.id === opt.id} onClick={() => setOptionId(o.id)}>
                {o.id === meal.defaultOptionId ? '★ ' : ''}
                {o.label}
              </Chip>
            ))}
            <Chip onClick={() => onNewOption(opt.id)}>+ Nova opção</Chip>
          </div>
          {sorting && (
            <div className="sort-bar" role="group" aria-label="Reordenar">
              {meal.options.length > 1 && (
                <>
                  <Button variant="quiet" icon={ChevronLeft} aria-label={`Mover ${opt.label} para antes`} disabled={meal.options[0].id === opt.id} onClick={() => void updatePlan(moveOption(plan, meal.id, opt.id, -1))} />
                  <Button variant="quiet" icon={ChevronRight} aria-label={`Mover ${opt.label} para depois`} disabled={meal.options[meal.options.length - 1].id === opt.id} onClick={() => void updatePlan(moveOption(plan, meal.id, opt.id, 1))} />
                </>
              )}
              <span className="muted grow">Reordenando</span>
              <Button
                variant="quiet"
                onClick={() => {
                  const before = sorting;
                  setSorting(null);
                  snack.show({ message: 'Ordem salva.', actionLabel: 'Desfazer', duration: 6000, onAction: () => void updatePlan(before) });
                }}
              >
                Concluir
              </Button>
            </div>
          )}
          {opt.items.length === 0 && <Notice tone="info">Esta opção está vazia. Toque em "Adicionar item".</Notice>}

          <div>
            {opt.items.map((it) => {
              const m = itemMacros(it);
              const canSwap = !sorting && !it.free && it.grams != null;
              const row = (
                <div className="list-item">
                <button type="button" className="list-btn grow" onClick={() => onEditItem(opt.id, it.id)} aria-label={`Editar ${it.name}`}>
                  <div className="grow">
                    <p className="strong clamp-2">{it.name}</p>
                    <p className="muted num clamp-2">
                      {it.free ? 'à vontade' : `${fmtTrim(it.grams ?? 0)} ${it.unit}`}
                      {it.qty ? ` · ${it.qty}` : ''}
                    </p>
                    {it.alert && <Badge tone="warn">confirmar com a nutricionista</Badge>}
                    {!it.free && it.per100g == null && <Badge tone="error">sem valores</Badge>}
                  </div>
                  <p className="strong num">{it.free ? '' : `${fmt(m.kcal)} kcal`}</p>
                </button>
                {sorting ? (
                  <div className="sort-btns">
                    <Button variant="quiet" icon={ArrowUp} aria-label={`Subir ${it.name}`} disabled={opt.items[0].id === it.id} onClick={() => void updatePlan(moveItem(plan, meal.id, opt.id, it.id, -1))} />
                    <Button variant="quiet" icon={ArrowDown} aria-label={`Descer ${it.name}`} disabled={opt.items[opt.items.length - 1].id === it.id} onClick={() => void updatePlan(moveItem(plan, meal.id, opt.id, it.id, 1))} />
                  </div>
                ) : (
                  <Button variant="quiet" icon={ArrowLeftRight} aria-label={`Substituir ${it.name}`} disabled={it.free || it.grams == null} onClick={() => onSwapItem(opt.id, it)} />
                )}
                </div>
              );
              return canSwap ? (
                <SwipeRow key={it.id} actionLabel="Trocar" tone="accent" onAction={() => onSwapItem(opt.id, it)}>
                  {row}
                </SwipeRow>
              ) : (
                <div key={it.id}>{row}</div>
              );
            })}
          </div>

          <p className="meal-macros num">
            <span>{fmt(t.kcal)} kcal</span>
            <span>P {fmt(t.proteinG)} g</span>
            <span>C {fmt(t.carbG)} g</span>
            <span>G {fmt(t.fatG)} g</span>
          </p>
          {cmp && <Badge tone={cmp.hasAlert ? 'warn' : 'accent'}>{cmp.hasAlert ? 'difere do PDF' : 'confere com o PDF'}</Badge>}

          <div className="row row--wrap">
            <Button icon={Plus} onClick={() => onAddItem(opt.id)}>
              Adicionar item
            </Button>
            {(opt.items.length > 1 || meal.options.length > 1) && !sorting && (
              <Button icon={ListOrdered} onClick={() => setSorting(plan)}>
                Reordenar
              </Button>
            )}
            {meal.options.length > 1 && (
              <Button icon={Star} disabled={opt.id === meal.defaultOptionId} onClick={() => void setDefault()}>
                {opt.id === meal.defaultOptionId ? 'É a padrão' : 'Tornar padrão'}
              </Button>
            )}
          </div>
          <Button icon={Pencil} block onClick={() => onEditMeal(opt.id)}>
            Editar refeição e opção
          </Button>

          {meal.note && <Notice tone="info">{meal.note}</Notice>}
        </div>
      </Collapsible>
    </Card>
  );
}
