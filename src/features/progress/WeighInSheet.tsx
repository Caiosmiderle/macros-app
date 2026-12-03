import { useState } from 'react';
import { db } from '../../db/db';
import { todayISO } from '../../domain/dates';
import { BottomSheet, Button, CheckRow, DateInput, Notice, NumberInput, useSnackbar } from '../../ui';

/** Registrar peso. Se for de hoje, o perfil passa a usar este peso (as metas acompanham). */
export function WeighInSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [date, setDate] = useState(todayISO());
  const [kg, setKg] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [atypical, setAtypical] = useState(false);
  const snack = useSnackbar();

  async function save() {
    if (!kg || kg < 30 || kg > 300) {
      setError('Informe o peso entre 30 e 300 kg.');
      return;
    }
    if (date > todayISO()) {
      setError('A data não pode ser futura.');
      return;
    }
    await db.weights.put({ date, weightKg: kg, source: 'manual', ...(atypical ? { atypical: true } : {}) });
    if (date === todayISO() && !atypical) {
      const p = await db.profile.get('me');
      if (p) await db.profile.put({ ...p, weightKg: kg, updatedAt: new Date().toISOString() });
    }
    setKg(null);
    setAtypical(false);
    setError(null);
    onClose();
    snack.show({ message: atypical ? 'Peso registrado fora da tendência.' : 'Peso registrado.' });
  }

  return (
    <BottomSheet
      open={open}
      auto
      title="Registrar peso"
      onClose={onClose}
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
        <Notice tone="info">Pese-se de manhã, em jejum, sempre nas mesmas condições. O app lê a tendência (média móvel), não o peso de um dia.</Notice>
        <DateInput label="Data" value={date} onChange={setDate} />
        <NumberInput label="Peso" unit="kg" value={kg} onChange={setKg} error={error} />
        <CheckRow checked={atypical} onChange={setAtypical} label="Pesagem atípica">
          <span>
            <span className="strong">Pesagem atípica</span>
            <span className="muted"> · ainda não evacuei, comi muito antes de pesar, retenção…</span>
          </span>
        </CheckRow>
        {atypical && <Notice tone="info">Fica registrada, mas fora da tendência, do gasto real e das metas (o peso do perfil não muda).</Notice>}
      </div>
    </BottomSheet>
  );
}
