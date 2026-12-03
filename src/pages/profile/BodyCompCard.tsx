import { useState } from 'react';
import { Plus, Scale } from 'lucide-react';
import { db } from '../../db/db';
import { BodyCompSchema, type BodyComp } from '../../db/schemas';
import { daysBetween, todayISO } from '../../domain/dates';
import { BODY_COMP_MAX_AGE_DAYS } from '../../domain/energy';
import { fmt, formatDateShort } from '../../lib/format';
import { Badge, BottomSheet, Button, Card, CardTitle, CheckRow, DateInput, EmptyState, Notice, NumberInput, useSnackbar } from '../../ui';

export function BodyCompCard({ bodyComps }: { bodyComps: BodyComp[] }) {
  const [open, setOpen] = useState(false);
  const today = todayISO();
  const shown = bodyComps.slice(0, 4);

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Só medições com menos de 30 dias entram no basal (Katch-McArdle).">Composição corporal</CardTitle>
        <Notice tone="warn">
          Bioimpedância de balança de consumidor tem erro alto (muda com hidratação, horário e refeição). A tendência vale mais que o valor de um dia.
        </Notice>

        {shown.length === 0 ? (
          <EmptyState icon={Scale} title="Sem medições" text="Registre uma medição para o app poder usar Katch-McArdle." />
        ) : (
          <div>
            {shown.map((m) => {
              const age = daysBetween(m.date, today);
              const old = age >= BODY_COMP_MAX_AGE_DAYS;
              return (
                <div className="list-item" key={m.id}>
                  <div className="grow">
                    <p className="strong num">
                      {fmt(m.weightKg, 1)} kg{m.bodyFatPct != null ? ` · ${fmt(m.bodyFatPct, 1)}% gordura` : ''}
                    </p>
                    <p className="muted num">
                      {formatDateShort(m.date)}
                      {m.device ? ` · ${m.device}` : ''}
                    </p>
                  </div>
                  {m.atypical ? <Badge tone="warn">atípica</Badge> : old ? <Badge tone="warn">desatualizado</Badge> : <Badge tone="accent">recente</Badge>}
                </div>
              );
            })}
          </div>
        )}

        <Button icon={Plus} block onClick={() => setOpen(true)}>
          Registrar medição
        </Button>
      </div>
      <BodySheet open={open} onClose={() => setOpen(false)} />
    </Card>
  );
}

function BodySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [date, setDate] = useState(todayISO());
  const [weight, setWeight] = useState<number | null>(null);
  const [fat, setFat] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [atypical, setAtypical] = useState(false);
  const snack = useSnackbar();

  async function save() {
    const r = BodyCompSchema.safeParse({ date, weightKg: weight ?? 0, bodyFatPct: fat, device: 'balança de consumidor', ...(atypical ? { atypical: true } : {}) });
    if (!r.success) {
      setError('Informe o peso (30 a 300 kg) e, se tiver, o % de gordura (1 a 70).');
      return;
    }
    if (date > todayISO()) {
      setError('A data não pode ser futura.');
      return;
    }
    await db.bodyComps.add(r.data);
    await db.weights.put({ date, weightKg: r.data.weightKg, source: 'scale', ...(atypical ? { atypical: true } : {}) });
    setError(null);
    setWeight(null);
    setFat(null);
    setAtypical(false);
    onClose();
    snack.show({ message: 'Medição registrada.' });
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Registrar medição"
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={() => void save()}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="stack">
        <Notice tone="info">Meça no mesmo aparelho, de manhã e em jejum. Só compare medições do mesmo aparelho.</Notice>
        <DateInput label="Data" value={date} onChange={setDate} />
        <NumberInput label="Peso" unit="kg" value={weight} onChange={setWeight} error={error} />
        <NumberInput label="Gordura corporal (opcional)" unit="%" value={fat} onChange={setFat} />
        <CheckRow checked={atypical} onChange={setAtypical} label="Medição atípica">
          <span>
            <span className="strong">Medição atípica</span>
            <span className="muted"> · ainda não evacuei, comi muito antes de medir, retenção…</span>
          </span>
        </CheckRow>
        {atypical && <Notice tone="info">Fica registrada, mas não entra no cálculo do basal nem na tendência de peso.</Notice>}
      </div>
    </BottomSheet>
  );
}
