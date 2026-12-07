import { useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, UserRound } from 'lucide-react';
import { removeEntry, restoreEntry, setDayComplete } from '../db/diaryRepo';
import type { DiaryEntry, Meal } from '../db/schemas';
import { addDays, todayISO } from '../domain/dates';
import { dayTotals, remaining } from '../domain/diary';
import { fiberTarget, waterTarget } from '../domain/targets';
import { formatDateLong, fmt } from '../lib/format';
import { useProfileData } from '../lib/useProfileData';
import { AnimatedNumber, Bar, Button, Card, Chip, EmptyState, MacroRings, Notice, Tabs, useSnackbar } from '../ui';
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
      <header className="day-selector">
        <div className="day-selector__label">
          <h1 className="page-head__title">{isToday ? 'Hoje' : label.split(',')[0]}</h1>
          <p className="page-head__sub">{label}</p>
        </div>
        <div className="day-selector__nav">
          {!isToday && (
            <Button variant="secondary" className="day-selector__today" onClick={() => setDay(todayISO())}>
              Hoje
            </Button>
          )}
          <Button variant="secondary" icon={ChevronLeft} aria-label="Dia anterior" onClick={() => setDay(addDays(day, -1))} />
          <Button variant="secondary" icon={ChevronRight} aria-label="Próximo dia" onClick={() => setDay(addDays(day, 1))} />
        </div>
      </header>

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
                {/* Anéis de fora para dentro: kcal, proteína, carboidrato e gordura; os números ficam ao lado */}
                <div className="today-hero">
                  <MacroRings
                    ariaLabel={`${fmt(eaten.kcal)} de ${fmt(target.kcal)} kcal; proteína ${fmt(eaten.proteinG)} de ${fmt(target.proteinG)} g; carboidrato ${fmt(eaten.carbG)} de ${fmt(target.carbG)} g; gordura ${fmt(eaten.fatG)} de ${fmt(target.fatG)} g`}
                    rings={[
                      { label: 'Calorias', value: eaten.kcal, max: target.kcal, color: 'var(--c-kcal)' },
                      { label: 'Proteína', value: eaten.proteinG, max: target.proteinG, color: 'var(--c-protein)' },
                      { label: 'Carboidrato', value: eaten.carbG, max: target.carbG, color: 'var(--c-carb)' },
                      { label: 'Gordura', value: eaten.fatG, max: target.fatG, color: 'var(--c-fat)' },
                    ]}
                  />
                  <div className="today-hero__legend">
                    <div>
                      <p className="today-hero__left num">
                        <AnimatedNumber value={Math.abs(left.kcal)} />
                      </p>
                      <p className="muted">{left.kcal >= 0 ? 'kcal restantes' : 'kcal acima da meta'}</p>
                    </div>
                    {(
                      [
                        ['Proteína', eaten.proteinG, target.proteinG, 'var(--c-protein)'],
                        ['Carbo', eaten.carbG, target.carbG, 'var(--c-carb)'],
                        ['Gordura', eaten.fatG, target.fatG, 'var(--c-fat)'],
                      ] as const
                    ).map(([name, value, max, color]) => (
                      <div key={name} className="today-hero__row num">
                        <span className="today-hero__name">
                          <span className="today-hero__dot" style={{ '--dot': color } as CSSProperties} aria-hidden="true" />
                          {name}
                        </span>
                        <span>
                          <strong>{fmt(value)}</strong> <small>/ {fmt(max)} g</small>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <Bar kind="fiber" label="Fibra" value={eaten.fiberG} max={fiberTarget(target.kcal)} />
                <div className="today-stats num">
                  <div>
                    <span>Meta</span>
                    <strong>{fmt(target.kcal)}</strong>
                  </div>
                  {plan && (
                    <div>
                      <span>Planejado</span>
                      <strong>{fmt(plannedKcal)}</strong>
                    </div>
                  )}
                  <div>
                    <span>Comido</span>
                    <strong>{fmt(eaten.kcal)}</strong>
                  </div>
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
