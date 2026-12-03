import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Scale } from 'lucide-react';
import { db } from '../../db/db';
import { addDays, daysBetween, todayISO } from '../../domain/dates';
import { movingAverage } from '../../domain/trend';
import { trendAdvice } from '../../domain/trendAdvice';
import { BODY_COMP_MAX_AGE_DAYS } from '../../domain/energy';
import { fmt, fmtTrim, formatDateShort } from '../../lib/format';
import { useProfileData } from '../../lib/useProfileData';
import { goalOf, signedPace } from '../../domain/goal';
import { adherenceLevel, macroShare, type HeatCell } from '../../domain/consistency';
import { Badge, Button, Card, CardTitle, Chip, Donut, EmptyState, HeatCalendar, Notice, PageHeader, Tabs } from '../../ui';
import { BarChart } from './BarChart';
import { LineChart } from './LineChart';
import { RealExpenditureCard } from './RealExpenditureCard';
import { WeighInSheet } from './WeighInSheet';
import { useDaily } from './progressData';

type Tab = 'peso' | 'kcal' | 'proteina';
const RANGES = [{ v: 30, l: '30 dias' }, { v: 90, l: '90 dias' }, { v: 180, l: '6 meses' }, { v: 3650, l: 'Tudo' }];

export function ProgressPage() {
  const [tab, setTab] = useState<Tab>('peso');
  const [range, setRange] = useState(90);
  const [span, setSpan] = useState(14);
  const [weighOpen, setWeighOpen] = useState(false);
  const navigate = useNavigate();
  const today = todayISO();
  const { profile, calc, bodyComps } = useProfileData();
  const allWeights = useLiveQuery(() => db.weights.orderBy('date').toArray(), []) ?? [];
  const weights = useMemo(() => allWeights.filter((w) => !w.atypical), [allWeights]);
  const atypical = allWeights.filter((w) => w.atypical);

  const first = allWeights[0]?.date ?? today;
  const from = range >= 3650 ? first : addDays(today, -range);
  const inRange = weights.filter((w) => w.date >= from);
  const atypicalInRange = atypical.filter((w) => w.date >= from);
  const ma = useMemo(() => movingAverage(weights, 7), [weights]);
  const old = bodyComps.filter((b) => daysBetween(b.date, today) >= BODY_COMP_MAX_AGE_DAYS && b.date >= from);
  const daily = useDaily(addDays(today, -(span - 1)), today);
  const heat = useDaily(addDays(today, -34), today); // 5 semanas

  const advice = profile ? trendAdvice({ weights, weeklyPacePct: signedPace(goalOf(profile), profile.weeklyPacePct), weightKg: profile.weightKg, today }) : null;
  const last = allWeights[allWeights.length - 1];

  return (
    <>
      <PageHeader title="Progresso" action={<Button variant="secondary" icon={Scale} aria-label="Registrar peso" onClick={() => setWeighOpen(true)} />} />
      <Tabs<Tab>
        ariaLabel="Gráficos"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'peso', label: 'Peso' },
          { value: 'kcal', label: 'Calorias' },
          { value: 'proteina', label: 'Proteína' },
        ]}
      />

      {tab === 'peso' && (
        <>
          <Card>
            <div className="stack">
              <div className="row row--spread">
                <div>
                  <p className="muted">Peso mais recente</p>
                  <p className="big-num num">{last ? fmtTrim(last.weightKg, 1) : '—'}<span className="muted"> kg</span></p>
                </div>
                <div className="align-right">
                  <p className="muted">{last ? formatDateShort(last.date) : ''}</p>
                  {last?.atypical && <Badge tone="warn">atípica · fora da tendência</Badge>}
                </div>
              </div>
              <div className="chip-row">
                {RANGES.map((r) => (
                  <Chip key={r.v} selected={range === r.v} onClick={() => setRange(r.v)}>
                    {r.l}
                  </Chip>
                ))}
              </div>
              {inRange.length < 2 ? (
                <EmptyState icon={Scale} title="Poucas pesagens" text="Registre seu peso algumas vezes para ver o gráfico e a tendência." action={<Button variant="primary" onClick={() => setWeighOpen(true)}>Registrar peso</Button>} />
              ) : (
                <LineChart
                  title="Peso e média móvel de 7 dias"
                  from={from}
                  to={today}
                  format={(v) => fmtTrim(v, 1)}
                  unit="kg"
                  series={[
                    { name: 'Peso do dia', tone: 'text', kind: 'dots', points: inRange.map((w) => ({ date: w.date, value: w.weightKg })) },
                    { name: 'Média de 7 dias', tone: 'accent', kind: 'line', points: ma.filter((m) => m.date >= from).map((m) => ({ date: m.date, value: m.avg })) },
                    ...(atypicalInRange.length ? [{ name: 'Pesagem atípica (fora da tendência)', tone: 'muted' as const, kind: 'hollow' as const, points: atypicalInRange.map((w) => ({ date: w.date, value: w.weightKg })) }] : []),
                    ...(old.length ? [{ name: 'Bioimpedância antiga (desatualizado)', tone: 'muted' as const, kind: 'hollow' as const, points: old.map((b) => ({ date: b.date, value: b.weightKg })) }] : []),
                  ]}
                />
              )}
            </div>
          </Card>

          {advice && (
            <Card>
              <div className="stack">
                <div className="row row--spread">
                  <CardTitle>Tendência</CardTitle>
                  <Badge tone={advice.level === 'on-track' || advice.level === 'maintaining' ? 'accent' : advice.level === 'insufficient' ? 'neutral' : 'warn'}>
                    {{ insufficient: 'sem dados', 'on-track': 'no alvo', slow: 'devagar', fast: 'rápido', gaining: 'subindo', maintaining: 'estável', losing: 'caindo' }[advice.level]}
                  </Badge>
                </div>
                {advice.trendKgPerWeek != null && (
                  <p className="num">
                    <strong>{fmt(advice.trendKgPerWeek, 2)} kg/sem</strong> <span className="muted">(planejado {fmt(-advice.plannedKgPerWeek, 2)})</span>
                  </p>
                )}
                <p>{advice.message}</p>
                {advice.suggestKcalDelta != null && (
                  <Button block onClick={() => navigate('/perfil')}>
                    Ajustar no Perfil
                  </Button>
                )}
              </div>
            </Card>
          )}

          {profile && calc && <RealExpenditureCard profile={profile} calc={calc} />}

          {bodyComps.length > 0 && (
            <Card>
              <div className="stack">
                <CardTitle hint="Balança de consumidor: erro alto (hidratação, horário, refeição). A tendência pesa mais que o valor absoluto. Compare só medições do mesmo aparelho.">Bioimpedância</CardTitle>
                {bodyComps.map((b) => {
                  const stale = daysBetween(b.date, today) >= BODY_COMP_MAX_AGE_DAYS;
                  return (
                    <div className="list-item" key={b.id}>
                      <div className="grow">
                        <p className="strong num">{fmtTrim(b.weightKg, 1)} kg{b.bodyFatPct != null ? ` · ${fmtTrim(b.bodyFatPct, 1)}% gordura` : ''}</p>
                        <p className="muted num">{formatDateShort(b.date)}{b.device ? ` · ${b.device}` : ''}</p>
                      </div>
                      {b.atypical ? <Badge tone="warn">atípica</Badge> : <Badge tone={stale ? 'warn' : 'accent'}>{stale ? 'desatualizado' : 'recente'}</Badge>}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}

      {tab !== 'peso' && (
        <Card>
          <div className="stack">
            <div className="chip-row">
              {[7, 14, 30].map((n) => (
                <Chip key={n} selected={span === n} onClick={() => setSpan(n)}>
                  {n} dias
                </Chip>
              ))}
            </div>
            {!daily ? null : daily.every((d) => !d.totals) ? (
              <EmptyState icon={Scale} title="Sem registros" text="Registre refeições no diário para ver os gráficos." />
            ) : (
              <>
                {!calc && <Notice tone="info">Defina seu perfil para ver a meta no gráfico.</Notice>}
                {tab === 'kcal' ? (
                  <BarChart title="Calorias por dia" tone="accent" unit="kcal" bars={daily.map((d) => ({ date: d.date, value: d.totals ? d.totals.kcal : null }))} target={calc ? calc.pace.target : null} targetLabel={calc ? `meta ${fmt(calc.pace.target)}` : ''} format={(v) => fmt(v)} />
                ) : (
                  <BarChart title="Proteína por dia" tone="protein" unit="g" bars={daily.map((d) => ({ date: d.date, value: d.totals ? d.totals.proteinG : null }))} target={calc ? calc.macros.proteinG : null} targetLabel={calc ? `meta ${fmt(calc.macros.proteinG)} g` : ''} format={(v) => fmt(v)} />
                )}
                <p className="muted">Dias sem registro ficam vazios (não contam como zero).</p>
              </>
            )}
          </div>
        </Card>
      )}
      {tab === 'kcal' && daily && daily.some((d) => d.totals) && <MacroDonutCard days={daily} span={span} />}
      {tab === 'kcal' && heat && <ConsistencyCard days={heat} target={calc ? calc.pace.target : null} />}
      <WeighInSheet open={weighOpen} onClose={() => setWeighOpen(false)} />
    </>
  );
}

/** De onde vêm as calorias: média dos dias registrados no período, por macro (4/4/9). */
function MacroDonutCard({ days, span }: { days: ReturnType<typeof useDaily> & object; span: number }) {
  const logged = days.filter((d) => d.totals);
  const n = logged.length;
  const avg = {
    proteinG: logged.reduce((a, d) => a + (d.totals?.proteinG ?? 0), 0) / n,
    carbG: logged.reduce((a, d) => a + (d.totals?.carbG ?? 0), 0) / n,
    fatG: logged.reduce((a, d) => a + (d.totals?.fatG ?? 0), 0) / n,
  };
  const share = macroShare(avg);
  if (!share) return null;
  const rows = [
    { tone: 'protein' as const, label: 'Proteína', pct: share.proteinPct, g: avg.proteinG },
    { tone: 'carb' as const, label: 'Carboidrato', pct: share.carbPct, g: avg.carbG },
    { tone: 'fat' as const, label: 'Gordura', pct: share.fatPct, g: avg.fatG },
  ];
  return (
    <Card>
      <div className="stack">
        <CardTitle hint={`Média de ${n} dia(s) registrado(s) nos últimos ${span} dias. Calculado com 4 kcal/g de proteína e carboidrato e 9 kcal/g de gordura.`}>De onde vêm as calorias</CardTitle>
        <div className="row">
          <Donut segments={rows.map((r) => ({ tone: r.tone, pct: r.pct, label: r.label }))} ariaLabel={rows.map((r) => `${r.label} ${r.pct}%`).join(', ')}>
            <span className="mid-num num">{fmt(share.kcal)}</span>
            <span className="muted">kcal/dia</span>
          </Donut>
          <div className="stack stack--tight grow">
            {rows.map((r) => (
              <p key={r.tone} className="num">
                <span className={`macro-stat__dot macro-stat--${r.tone} dot-inline`} />
                {r.label}: <strong>{r.pct}%</strong> <span className="muted">· {fmt(r.g)} g</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

/** Constância das últimas 5 semanas: um quadrado por dia, mais escuro quanto mais perto da meta. */
function ConsistencyCard({ days, target }: { days: NonNullable<ReturnType<typeof useDaily>>; target: number | null }) {
  const cells: HeatCell[] = days.map((d) => ({ date: d.date, level: adherenceLevel(d.totals ? d.totals.kcal : null, target), day: Number(d.date.slice(8, 10)) }));
  const onTarget = cells.filter((c) => c.level === 2).length;
  const logged = cells.filter((c) => c.level > 0).length;
  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Cada quadrado é um dia. Dia sem registro fica vazio, não conta como falha.">Constância</CardTitle>
        <p className="num">
          <strong>{onTarget}</strong> dia(s) dentro de ±10% da meta · {logged} registrado(s) em {cells.length}
        </p>
        <HeatCalendar cells={cells} ariaLabel={`Constância dos últimos ${cells.length} dias: ${onTarget} dentro da meta, ${logged} registrados`} />
        <div className="heat-legend">
          <span><span className="heat-legend__swatch heat__cell--0" />sem registro</span>
          <span><span className="heat-legend__swatch heat__cell--1" />registrou</span>
          <span><span className="heat-legend__swatch heat__cell--2" />na meta</span>
        </div>
        {target == null && <Notice tone="info">Defina seu perfil para ver quais dias ficaram na meta.</Notice>}
      </div>
    </Card>
  );
}
