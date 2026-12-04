import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, UserRound } from 'lucide-react';
import { removeEntry, restoreEntry, setDayComplete } from '../db/diaryRepo';
import type { DiaryEntry, Meal } from '../db/schemas';
import { addDays, todayISO } from '../domain/dates';
import { dayTotals, remaining } from '../domain/diary';
import { fiberTarget, waterTarget } from '../domain/targets';
import { formatDateLong, fmt } from '../lib/format';
import { useProfileData } from '../lib/useProfileData';
import { AnimatedNumber, Bar, Button, Card, Chip, EmptyState, Notice, Ring, Tabs, useSnackbar } from '../ui';
import { dayRedistribution, resolveDayMeal, useActivePlan, useDayMeals } from '../db/planRepo';
import { itemsTotals } from '../plan/totals';
import { PlannedMealCard } from '../features/plan/PlannedMealCard';
import { AddFoodSheet } from '../features/diary/AddFoodSheet';
import { EntryEditSheet } from '../features/diary/EntryEditSheet';
import { MealCard } from '../features/diary/MealCard';
import { useDay, useMeals } from '../features/diary/useDiary';
import { WaterCard } from '../features/diary/WaterCard';
import { WeekView } from '../features/diary/WeekView';

type View = 'day' | 'week';

export function Today() {
  const [day, setDay] = useState(todayISO());
  const [view, setView] = useState<View>('day');
  const [addTo, setAddTo] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<DiaryEntry | null>(null);
  const { loading, profile, calc } = useProfileData();
  const data = useDay(day);
  const { plan } = useActivePlan();
  const dayMeals = useDayMeals(day);
  const meals = useMeals();
  const navigate = useNavigate();
  const snack = useSnackbar();
  async function deleteEntry(e: DiaryEntry) {
    const removed = await removeEntry(e.id as number);
    if (removed) snack.show({ message: `${removed.name} removido.`, actionLabel: 'Desfazer', onAction: () => void restoreEntry(removed) });
  }
  const isToday = day === todayISO();
  const label = formatDateLong(day);

  const entries = data?.entries ?? [];
  const eaten = dayTotals(entries);
  const target = calc ? { kcal: calc.pace.target, proteinG: calc.macros.proteinG, carbG: calc.macros.carbG, fatG: calc.macros.fatG } : null;
  const left = target ? remaining(target, eaten) : null;
  const known = new Set(meals.map((m) => m.id));
  const orphans = entries.filter((e) => !known.has(e.mealId));
  const redist = plan ? dayRedistribution(plan, dayMeals, eaten.kcal) : null;
  const plannedKcal =
    plan && redist
      ? plan.meals.reduce((s, pm) => {
          const r = resolveDayMeal(pm, dayMeals.get(pm.id), redist.factor);
          return r.skipped ? s : s + itemsTotals(r.items).kcal;
        }, 0)
      : 0;
  const pct = redist ? Math.round((redist.factor - 1) * 100) : 0;

  return (
    <>
      <div className="day-selector">
        <Button variant="ghost" icon={ChevronLeft} aria-label="Dia anterior" onClick={() => setDay(addDays(day, -1))} />
        <div className="day-selector__label">
          <h1 className="page-head__title">{isToday ? 'Hoje' : label.split(',')[0]}</h1>
          <p className="muted">{label}</p>
        </div>
        <Button variant="ghost" icon={ChevronRight} aria-label="Próximo dia" onClick={() => setDay(addDays(day, 1))} />
      </div>

      <Tabs<View>
        ariaLabel="Visão"
        value={view}
        onChange={setView}
        options={[
          { value: 'day', label: 'Dia' },
          { value: 'week', label: 'Semana' },
        ]}
      />

      {view === 'week' && <WeekView endDate={day} target={target ? { kcal: target.kcal, proteinG: target.proteinG } : null} />}

      {view === 'day' && (
        <>
          {!loading && !profile && (
            <Card>
              <EmptyState
                icon={UserRound}
                title="Defina seu perfil"
                text="Com ele o diário mostra metas de kcal e macros. Você já pode registrar refeições."
                action={
                  <Button variant="primary" size="lg" onClick={() => navigate('/perfil')}>
                    Abrir perfil
                  </Button>
                }
              />
            </Card>
          )}

          {target && left && (
            <Card>
              <div className="stack stack--loose">
                <Ring value={eaten.kcal} max={target.kcal} ariaLabel={`${fmt(eaten.kcal)} de ${fmt(target.kcal)} kcal`}>
                  <span className="big-num num">
                    <AnimatedNumber value={Math.abs(left.kcal)} />
                  </span>
                  <span className="muted">{left.kcal >= 0 ? 'kcal restantes' : 'kcal acima da meta'}</span>
                </Ring>
                <div className={plan ? 'grid-3' : 'grid-2'}>
                  <div className="macro-stat">
                    <span className="macro-stat__name">Meta</span>
                    <span className="strong num">{fmt(target.kcal)}</span>
                  </div>
                  {plan && (
                    <div className="macro-stat">
                      <span className="macro-stat__name">Planejado</span>
                      <span className="strong num">{fmt(plannedKcal)}</span>
                    </div>
                  )}
                  <div className="macro-stat">
                    <span className="macro-stat__name">Comido</span>
                    <span className="strong num">{fmt(eaten.kcal)}</span>
                  </div>
                </div>
                <div className="stack">
                  <Bar kind="protein" label="Proteína" value={eaten.proteinG} max={target.proteinG} />
                  <Bar kind="carb" label="Carboidrato" value={eaten.carbG} max={target.carbG} />
                  <Bar kind="fat" label="Gordura" value={eaten.fatG} max={target.fatG} />
                  <Bar kind="fiber" label="Fibra" value={eaten.fiberG} max={fiberTarget(target.kcal)} />
                </div>
                {eaten.missing.length > 0 && <Notice tone="warn">Algum alimento não tem dado de {eaten.missing.join(', ')}. O total pode estar um pouco abaixo do real.</Notice>}
                <div className="stack">
                  <Chip selected={!!data?.complete} onClick={() => void setDayComplete(day, !data?.complete)}>
                    {data?.complete ? 'Dia completo' : 'Marcar dia como completo'}
                  </Chip>
                  <span className="muted">Só dias completos entram no gasto real estimado.</span>
                </div>
              </div>
            </Card>
          )}

          {!target && entries.length > 0 && (
            <Card>
              <p className="muted">Comido no dia</p>
              <p className="big-num num">{fmt(eaten.kcal)}<span className="muted"> kcal</span></p>
            </Card>
          )}

          {plan && redist && redist.pendingMeals > 0 && pct !== 0 && (
            <Notice tone="info">
              Redistribuição do dia: as refeições que faltam estão {pct > 0 ? '+' : '−'}
              {Math.abs(pct)}% nas quantidades para fechar as {fmt(redist.budget)} kcal da dieta (já registrado: {fmt(redist.consumed)} kcal
              {redist.skippedMeals > 0 ? `, ${redist.skippedMeals} ${redist.skippedMeals === 1 ? 'refeição pulada' : 'refeições puladas'}` : ''}).
              {Math.abs(redist.leftover) >= 50
                ? ` ${redist.leftover > 0 ? 'Sobram' : 'Passam'} ${fmt(Math.abs(redist.leftover))} kcal que não dá para encaixar sem exagerar nas porções.`
                : ''}
            </Notice>
          )}

          {meals.map((m) => {
            const pm = plan?.meals.find((x) => x.id === m.id);
            const list = entries.filter((e) => e.mealId === m.id);
            return pm ? (
              <PlannedMealCard key={m.id} plan={plan!} meal={pm} date={day} dm={dayMeals.get(m.id)} entries={list} redist={redist!} onAdd={() => setAddTo(m)} onEditEntry={setEditing} />
            ) : (
              <MealCard key={m.id} title={m.name} time={m.time} entries={list} onAdd={() => setAddTo(m)} onEdit={setEditing} onDelete={deleteEntry} />
            );
          })}
          {orphans.length > 0 && <MealCard title="Outras refeições" entries={orphans} onEdit={setEditing} onDelete={deleteEntry} />}

          <WaterCard date={day} ml={data?.waterMl ?? 0} target={profile ? waterTarget(profile.weightKg) : 2500} />
        </>
      )}

      <AddFoodSheet meal={addTo} date={day} onClose={() => setAddTo(null)} />
      <EntryEditSheet entry={editing} meals={meals} onClose={() => setEditing(null)} />
    </>
  );
}
