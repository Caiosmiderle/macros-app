import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/db';
import { WorkoutSchema, type Workout } from '../../db/schemas';
import { addDays, todayISO } from '../../domain/dates';
import { workoutNetKcal } from '../../domain/energy';
import type { ProfileCalc } from '../../domain/profileCalc';
import { fmt, formatDateShort } from '../../lib/format';
import { Badge, BottomSheet, Button, Card, CardTitle, DateInput, EmptyState, NumberInput, Select, useSnackbar } from '../../ui';
import { Dumbbell } from 'lucide-react';
import { forgetRemovedAppWorkout, rememberRemovedAppWorkout } from '../../native/appWorkouts';

const TYPES = ['Musculação', 'Corrida', 'Esteira', 'Bike', 'Caminhada', 'Outro'];
const DISTANCE_TYPES = ['Corrida', 'Esteira', 'Bike', 'Caminhada'];

export function WorkoutsCard({ workouts, calc, weightKg }: { workouts: Workout[]; calc: ProfileCalc | null; weightKg: number | null }) {
  const [open, setOpen] = useState(false);
  const snack = useSnackbar();
  const recent = workouts.slice(0, 5);

  async function remove(w: Workout) {
    await db.workouts.delete(w.id as number);
    if (w.externalId) rememberRemovedAppWorkout(w.externalId); // não volta na próxima sincronização
    snack.show({
      message: 'Treino removido.',
      actionLabel: 'Desfazer',
      onAction: () => {
        if (w.externalId) forgetRemovedAppWorkout(w.externalId);
        void db.workouts.put(w);
      },
    });
  }

  return (
    <Card>
      <div className="stack">
        <div className="row row--spread">
          <CardTitle hint={calc ? `${calc.training.sessionsInWindow} treinos nos últimos ${calc.training.windowDays} dias` : 'Entram no gasto total'}>
            Treinos
          </CardTitle>
          {calc && (
            <div className="align-right">
              <p className="mid-num num">{fmt(calc.training.avgPerDay)}</p>
              <p className="muted">kcal líquidas/dia</p>
            </div>
          )}
        </div>

        {recent.length === 0 ? (
          <EmptyState icon={Dumbbell} title="Nenhum treino" text="Registre seus treinos para o gasto total considerar o exercício." />
        ) : (
          <div>
            {recent.map((w) => {
              const net = calc && weightKg ? workoutNetKcal(w, weightKg, calc.basal.bmr) : null;
              return (
                <div className="list-item" key={w.id}>
                  <div className="grow">
                    <p className="strong">{w.type}</p>
                    <p className="muted num">
                      {formatDateShort(w.date)} · {fmt(w.durationMin)} min
                      {w.distanceKm ? ` · ${fmt(w.distanceKm, 2)} km` : ''}
                    </p>
                  </div>
                  <div className="align-right">
                    <p className="strong num">{w.kcalBand != null ? `${fmt(w.kcalBand)} kcal` : net != null ? `~${fmt(net)} kcal` : 'sem kcal'}</p>
                    {w.source === 'band' ? (
                      <Badge>pulseira</Badge>
                    ) : w.source === 'app' ? (
                      <Badge>{w.externalId?.startsWith('anilha:') ? 'Anilha' : 'CRUNNING'}</Badge>
                    ) : (
                      <Badge tone="accent">manual</Badge>
                    )}
                  </div>
                  <Button variant="quiet" icon={Trash2} aria-label={`Remover treino de ${formatDateShort(w.date)}`} onClick={() => void remove(w)} />
                </div>
              );
            })}
          </div>
        )}

        <Button icon={Plus} block onClick={() => setOpen(true)}>
          Registrar treino
        </Button>
      </div>
      <WorkoutSheet open={open} onClose={() => setOpen(false)} />
    </Card>
  );
}

function WorkoutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [date, setDate] = useState(todayISO());
  const [type, setType] = useState('Musculação');
  const [duration, setDuration] = useState<number | null>(null);
  const [kcal, setKcal] = useState<number | null>(null);
  const [km, setKm] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const snack = useSnackbar();

  async function save() {
    const candidate = {
      date,
      type,
      durationMin: duration ?? 0,
      kcalBand: kcal,
      distanceKm: DISTANCE_TYPES.includes(type) ? km : null,
      source: 'manual' as const,
    };
    const r = WorkoutSchema.safeParse(candidate);
    if (!r.success || date > addDays(todayISO(), 0)) {
      setError(date > todayISO() ? 'A data não pode ser futura.' : 'Informe a duração em minutos.');
      return;
    }
    await db.workouts.add(r.data);
    setError(null);
    setDuration(null);
    setKcal(null);
    setKm(null);
    onClose();
    snack.show({ message: 'Treino registrado.' });
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Registrar treino"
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
        <DateInput label="Data" value={date} onChange={setDate} />
        <Select label="Tipo" value={type} onChange={setType} options={TYPES.map((t) => ({ value: t, label: t }))} />
        <NumberInput label="Duração" unit="min" value={duration} onChange={setDuration} error={error} />
        <NumberInput label="kcal da pulseira (opcional)" unit="kcal" value={kcal} onChange={setKcal} hint="A kcal da pulseira inclui o basal; o app desconta isso." />
        {DISTANCE_TYPES.includes(type) && (
          <NumberInput label="Distância (opcional)" unit="km" value={km} onChange={setKm} hint="Sem kcal, o app estima ~1 kcal por kg por km." />
        )}
      </div>
    </BottomSheet>
  );
}
