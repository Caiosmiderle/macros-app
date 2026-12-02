import { useState } from 'react';
import { Camera, Search } from 'lucide-react';
import { db } from '../../db/db';
import { customToRef, type FoodRef } from '../../data/foods';
import { fmt } from '../../lib/format';
import { BottomSheet, Button, Field, Notice, Badge, useSnackbar } from '../../ui';
import { CustomFoodSheet } from '../diary/CustomFoodSheet';
import { isValidGtin, normalizeBarcode } from './ean';
import { lookupBarcode, type OffProduct } from './off';
import { Scanner } from './Scanner';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Alimento pronto (já cadastrado ou recém-salvo) para seguir para a porção. */
  onFood: (f: FoodRef) => void;
}

type Found = { product: OffProduct; missing: string[] };

/** Código de barras → Open Food Facts → você confere/edita os valores → vira alimento seu (funciona offline depois). */
export function BarcodeSheet({ open, onClose, onFood }: Props) {
  const [camera, setCamera] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [found, setFound] = useState<Found | null>(null);
  const [form, setForm] = useState<{ code: string; prefill?: Found['product'] } | null>(null);
  const snack = useSnackbar();

  function reset() {
    setCamera(false);
    setTyped('');
    setMessage(null);
    setFound(null);
    setBusy(false);
  }

  async function handle(raw: string) {
    const code = normalizeBarcode(raw);
    setCamera(false);
    setMessage(null);
    setFound(null);
    if (!isValidGtin(code)) {
      setMessage('Esse código não parece válido (confira os dígitos).');
      return;
    }
    const existing = (await db.customFoods.toArray()).find((f) => f.barcode === code);
    if (existing) {
      snack.show({ message: `${existing.name}: já cadastrado.` });
      onFood(customToRef(existing));
      reset();
      onClose();
      return;
    }
    setBusy(true);
    const r = await lookupBarcode(code);
    setBusy(false);
    if (r.status === 'found') setFound({ product: r.product, missing: r.missing });
    else if (r.status === 'not-found') {
      setMessage('Produto não encontrado no Open Food Facts. Cadastre pelo rótulo.');
      setForm({ code });
    } else if (r.status === 'error') setMessage(r.offline ? 'Sem internet: não dá para consultar agora. Produtos já cadastrados funcionam offline.' : 'Não consegui consultar o Open Food Facts agora. Tente de novo ou cadastre pelo rótulo.');
    else setMessage('Código inválido.');
  }

  const p = found?.product;
  return (
    <>
      <BottomSheet
        open={open}
        title="Código de barras"
        onClose={() => {
          reset();
          onClose();
        }}
      >
        <div className="stack">
          {camera ? (
            <Scanner onCode={(c) => void handle(c)} />
          ) : (
            <Button block size="lg" icon={Camera} onClick={() => setCamera(true)}>
              Abrir câmera
            </Button>
          )}

          <Field label="Ou digite o código" htmlFor="barcode-input" hint="8 a 14 dígitos, embaixo das barras.">
            <div className="row">
              <input id="barcode-input" className="input grow" inputMode="numeric" autoComplete="off" placeholder="7891000100103" value={typed} onChange={(e) => setTyped(e.target.value)} />
              <Button icon={Search} aria-label="Buscar código" disabled={busy || normalizeBarcode(typed).length < 8} onClick={() => void handle(typed)} />
            </div>
          </Field>

          {busy && <p className="muted">Consultando o Open Food Facts…</p>}
          {message && <Notice tone="warn">{message}</Notice>}

          {p && found && (
            <div className="card card--inset stack">
              <div className="row row--spread">
                <p className="strong clamp-2 grow">{p.name}</p>
                <Badge tone="warn">colaborativo</Badge>
              </div>
              {p.brand && <p className="muted">{p.brand}</p>}
              <p className="muted num">
                Por 100 g: {p.kcal == null ? '—' : `${fmt(p.kcal)} kcal`} · P {p.proteinG == null ? '—' : fmt(p.proteinG, 1)} · C {p.carbG == null ? '—' : fmt(p.carbG, 1)} · G {p.fatG == null ? '—' : fmt(p.fatG, 1)}
              </p>
              {found.missing.length > 0 && <Notice tone="warn">Faltam valores na base: {found.missing.join(', ')}. Complete olhando o rótulo.</Notice>}
              <Notice tone="info">O Open Food Facts é feito por voluntários e pode ter erros. Confira com o rótulo na próxima tela antes de salvar.</Notice>
              <Button variant="primary" block onClick={() => setForm({ code: p.code, prefill: p })}>
                Conferir e salvar
              </Button>
            </div>
          )}
        </div>
      </BottomSheet>

      <CustomFoodSheet
        open={!!form}
        barcode={form?.code ?? null}
        origin={form?.prefill ? 'off' : 'label'}
        prefill={form?.prefill ? { name: form.prefill.name, brand: form.prefill.brand ?? '', k: form.prefill.kcal, p: form.prefill.proteinG, c: form.prefill.carbG, f: form.prefill.fatG, fi: form.prefill.fiberG, na: form.prefill.sodiumMg } : undefined}
        onClose={() => setForm(null)}
        onSaved={(food) => {
          setForm(null);
          reset();
          onClose();
          onFood(food);
        }}
      />
    </>
  );
}
