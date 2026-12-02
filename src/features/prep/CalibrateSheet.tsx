import { useState } from 'react';
import { saveYield } from '../../db/prepRepo';
import { calibrateYield } from '../../prep/yields';
import { fmt } from '../../lib/format';
import { BottomSheet, Button, Notice, NumberInput, useSnackbar } from '../../ui';

/** Calibra o rendimento pesando o cru e o cozido do mesmo lote. */
export function CalibrateSheet({ target, onClose }: { target: { key: string; name: string; factor: number } | null; onClose: () => void }) {
  const [raw, setRaw] = useState<number | null>(null);
  const [cooked, setCooked] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const snack = useSnackbar();
  if (!target) return null;

  const preview = raw && cooked && raw > 0 ? cooked / raw : null;
  async function save() {
    const r = calibrateYield(raw ?? 0, cooked ?? 0);
    if (!r.ok) {
      setError(r.reason);
      return;
    }
    await saveYield(target!.key, r.factor);
    setRaw(null);
    setCooked(null);
    setError(null);
    onClose();
    snack.show({ message: `Rendimento de ${target!.name}: ${fmt(r.factor, 2)}× (calibrado).` });
  }

  return (
    <BottomSheet
      open
      auto
      title="Calibrar rendimento"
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
        <p className="strong">{target.name}</p>
        <Notice tone="info">Pese o alimento cru e depois cozido, do mesmo lote. Hoje o app usa {fmt(target.factor, 2)}× (cozido ÷ cru).</Notice>
        <NumberInput label="Peso cru" unit="g" value={raw} onChange={setRaw} />
        <NumberInput label="Peso cozido" unit="g" value={cooked} onChange={setCooked} error={error} />
        {preview && <p className="muted num">Rendimento: {fmt(preview, 2)}×</p>}
      </div>
    </BottomSheet>
  );
}
