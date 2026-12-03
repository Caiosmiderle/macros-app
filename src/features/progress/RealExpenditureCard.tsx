import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { todayISO } from '../../domain/dates';
import { estimateRealExpenditure, suggestBaseFactor } from '../../domain/realExpenditure';
import type { ProfileCalc } from '../../domain/profileCalc';
import type { Profile } from '../../db/schemas';
import { fmt, fmtSigned } from '../../lib/format';
import { Badge, BottomSheet, Button, Card, CardTitle, Notice, useSnackbar } from '../../ui';
import { toDayLogs, useDaily } from './progressData';
import { addDays } from '../../domain/dates';

/** Gasto real por balanço de energia (14 dias de diário completo + pesagens), ao lado do gasto teórico. */
export function RealExpenditureCard({ profile, calc }: { profile: Profile; calc: ProfileCalc }) {
  const today = todayISO();
  const from = addDays(today, -20);
  const days = useDaily(from, today);
  const weights = (useLiveQuery(() => db.weights.toArray(), []) ?? []).filter((w) => !w.atypical);
  const [open, setOpen] = useState(false);
  const snack = useSnackbar();
  if (!days) return null;

  const logs = toDayLogs(days);
  const r = estimateRealExpenditure(logs, weights, { endDate: today });
  const complete = logs.filter((l) => l.complete && l.date >= addDays(today, -13)).length;

  if (!r.ok) {
    return (
      <Card>
        <div className="stack">
          <CardTitle hint="Compara quanto você comeu com a variação da tendência de peso.">Gasto real estimado</CardTitle>
          <div className="row row--spread">
            <p className="muted">Dias completos nos últimos 14</p>
            <Badge tone={complete >= 12 ? 'accent' : 'warn'}>{complete} de 14</Badge>
          </div>
          <Notice tone="info">{r.reason}</Notice>
          <p className="muted">Marque o dia como completo na tela Hoje quando registrar tudo que comeu.</p>
        </div>
      </Card>
    );
  }

  const theoretical = calc.expenditure.total;
  const factor = suggestBaseFactor({ realTdee: r.realTdee, bmr: calc.basal.bmr, avgNetTrainingPerDay: calc.training.avgPerDay, trainingDiscount: profile.trainingDiscount });
  const clamped = Math.min(1.6, Math.max(1.0, factor));

  return (
    <Card>
      <div className="stack">
        <CardTitle hint={`Média de ${r.completeDays} dias completos e tendência de peso (${fmtSigned(r.trendKgPerWeek, 2)} kg/sem).`}>Gasto real estimado</CardTitle>
        <div className="grid-2">
          <div className="macro-stat">
            <span className="macro-stat__name">Real</span>
            <span className="mid-num num">{fmt(r.realTdee)}</span>
          </div>
          <div className="macro-stat">
            <span className="macro-stat__name">Teórico</span>
            <span className="mid-num num">{fmt(theoretical)}</span>
          </div>
        </div>
        <p className="num">
          Diferença: <strong>{fmtSigned(r.realTdee - theoretical)} kcal/dia</strong> · você comeu em média {fmt(r.avgIntake)} kcal
        </p>
        {Math.abs(r.realTdee - theoretical) > 150 ? (
          <Button block onClick={() => setOpen(true)}>
            Propor corrigir o fator base
          </Button>
        ) : (
          <Notice tone="info">O gasto teórico está perto do real. Não precisa corrigir.</Notice>
        )}
        {factor !== clamped && <Notice tone="warn">O fator sugerido ({fmt(factor, 2)}) fica fora da faixa 1,0 a 1,6: confira o diário e as pesagens antes de aplicar.</Notice>}
      </div>
      <BottomSheet
        open={open}
        auto
        title="Corrigir fator base?"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancelar</Button>
            <Button
              variant="primary"
              onClick={async () => {
                const before = profile.baseFactor;
                const f = Math.round(clamped * 100) / 100;
                await db.profile.put({ ...profile, baseFactor: f, updatedAt: new Date().toISOString() });
                setOpen(false);
                snack.show({ message: `Fator base: ${fmt(before, 2)} → ${fmt(f, 2)}.`, actionLabel: 'Desfazer', duration: 8000, onAction: () => void db.profile.put({ ...profile, baseFactor: before, updatedAt: new Date().toISOString() }) });
              }}
            >
              Aplicar
            </Button>
          </>
        }
      >
        <div className="stack">
          <p>
            Hoje o fator base é <strong className="num">{fmt(profile.baseFactor, 2)}</strong>. Para o gasto teórico bater com o real ({fmt(r.realTdee)} kcal), o fator seria <strong className="num">{fmt(clamped, 2)}</strong>.
          </p>
          <Notice tone="info">Isso muda sua meta de calorias e macros. Dá para desfazer logo depois.</Notice>
        </div>
      </BottomSheet>
    </Card>
  );
}
