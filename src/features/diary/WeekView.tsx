import { addDays } from '../../domain/dates';
import { dayTotals } from '../../domain/diary';
import { weeklySummary } from '../../domain/weekly';
import { fmt } from '../../lib/format';
import { Bar, Card, CardTitle, EmptyState, Notice, Sparkline } from '../../ui';
import { useRange } from './useDiary';
import { CalendarDays } from 'lucide-react';

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const dayLabel = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${String(d).padStart(2, '0')}`;
};

export function WeekView({ endDate, target }: { endDate: string; target: { kcal: number; proteinG: number } | null }) {
  const from = addDays(endDate, -6);
  const entries = useRange(from, endDate);
  if (!entries) return null;

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(from, i);
    const list = entries.filter((e) => e.date === date);
    return { date, totals: list.length ? dayTotals(list) : null };
  });
  const summary = target ? weeklySummary(days, target) : null;

  return (
    <>
      <Card>
        <div className="stack">
          <CardTitle hint={`Últimos 7 dias até ${dayLabel(endDate)}. Dias sem registro não entram nas médias.`}>Resumo da semana</CardTitle>
          {!target && <Notice tone="info">Defina seu perfil para comparar com a meta.</Notice>}
          {summary && summary.loggedDays === 0 && <EmptyState icon={CalendarDays} title="Sem registros" text="Registre refeições no diário para ver a aderência da semana." />}
          {summary && summary.avg && (
            <>
              <div className="grid-2">
                <div className="macro-stat">
                  <span className="macro-stat__name">Aderência kcal</span>
                  <span className="mid-num num">{fmt(summary.kcalAdherencePct ?? 0)}%</span>
                  <span className="muted">dias com ±10% da meta</span>
                </div>
                <div className="macro-stat macro-stat--protein">
                  <span className="macro-stat__name"><span className="macro-stat__dot" />Aderência proteína</span>
                  <span className="mid-num num">{fmt(summary.proteinAdherencePct ?? 0)}%</span>
                  <span className="muted">dias com 90%+ da meta</span>
                </div>
              </div>
              <Sparkline
                values={days.map((d) => d.totals?.kcal ?? null)}
                reference={target?.kcal}
                ariaLabel={`kcal por dia nos últimos 7 dias, linha tracejada na meta de ${fmt(target?.kcal ?? 0)}`}
              />
              <p className="muted num">
                Média em {summary.loggedDays} dia(s): {fmt(summary.avg.kcal)} kcal · P {fmt(summary.avg.proteinG)} g · C {fmt(summary.avg.carbG)} g · G {fmt(summary.avg.fatG)} g
              </p>
            </>
          )}
        </div>
      </Card>

      <Card>
        <div className="stack">
          <CardTitle>Dia a dia</CardTitle>
          {days.map((d) => (
            <div className="week-row" key={d.date}>
              <span className="week-row__day num">{dayLabel(d.date)}</span>
              {d.totals && target ? (
                <Bar kind="kcal" label="kcal" value={d.totals.kcal} max={target.kcal} unit="kcal" />
              ) : (
                <span className="muted">{d.totals ? `${fmt(d.totals.kcal)} kcal` : 'sem registro'}</span>
              )}
              <span className="muted num">{d.totals ? `P ${fmt(d.totals.proteinG)}` : ''}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
