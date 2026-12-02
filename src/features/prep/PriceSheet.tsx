import { useEffect, useState } from 'react';
import { savePrice } from '../../db/prepRepo';
import type { Price } from '../../db/schemas';
import { BottomSheet, Button, Notice, NumberInput, useSnackbar } from '../../ui';

/** Preço por kg e tamanho da embalagem de um ingrediente (opcionais, só neste aparelho). */
export function PriceSheet({ target, current, onClose }: { target: { key: string; name: string } | null; current: Price | undefined; onClose: () => void }) {
  const [price, setPrice] = useState<number | null>(null);
  const [pack, setPack] = useState<number | null>(null);
  const snack = useSnackbar();
  useEffect(() => {
    setPrice(current?.pricePerKg ?? null);
    setPack(current?.packG ?? null);
  }, [current?.key, current?.pricePerKg, current?.packG, target?.key]);
  if (!target) return null;
  return (
    <BottomSheet
      open
      auto
      title="Preço e embalagem"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={async () => {
              await savePrice({ key: target.key, name: target.name, pricePerKg: price && price > 0 ? price : null, packG: pack && pack > 0 ? pack : null });
              onClose();
              snack.show({ message: `${target.name}: salvo.` });
            }}
          >
            Salvar
          </Button>
        </>
      }
    >
      <div className="stack">
        <p className="strong">{target.name}</p>
        <Notice tone="info">Os preços ficam só neste aparelho e valem para o peso CRU. Deixe vazio para esconder o custo deste item.</Notice>
        <NumberInput label="Preço por kg" unit="R$/kg" value={price} onChange={setPrice} />
        <NumberInput label="Embalagem que você compra" unit="g" value={pack} onChange={setPack} hint="Ex.: 5000 para arroz de 5 kg. O app arredonda a compra para embalagens inteiras." />
      </div>
    </BottomSheet>
  );
}
