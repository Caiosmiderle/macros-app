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
import { Badge, Button, Card, CardTitle, Chip, EmptyState, Notice, PageHeader, Tabs } from '../../ui';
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
  const weights = useLiveQuery(() => db.weights.orderBy('date').toArray(), []) ?? [];

  const first = weights[0]?.date ?? today;
  const from = range >= 3650 ? first : addDays(today, -range);
  const inRange = weights.filter((w) => w.date >= from);
  const ma = useMemo(() => movingAverage(weights, 7), [weights]);
  const old = bodyComps.filter((b) => daysBetween(b.date, today) >= BODY_COMP_MAX_AGE_DAYS && b.date >= from);
  const daily = useDaily(addDays(today, -(span - 1)), today);

  const advice = profile ? trendAdvice({ weights, weeklyPacePct: profile.weeklyPacePct, weightKg: profile.weightKg, today }) : null;
  const last = weights[weights.length - 1];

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
                    {{ insufficient: 'sem dados', 'on-track': 'no alvo', slow: 'devagar', fast: 'rápido', gaining: 'subindo', maintaining: 'estável' }[advice.level]}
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
                      <Badge tone={stale ? 'warn' : 'accent'}>{stale ? 'desatualizado' : 'recente'}</Badge>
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
      <WeighInSheet open={weighOpen} onClose={() => setWeighOpen(false)} />
    </>
  );
}
