import { useEffect, useState } from 'react';
import { db } from '../../db/db';
import { CustomFoodSchema, type CustomFood } from '../../db/schemas';
import { customToRef, type FoodRef } from '../../data/foods';
import { macroKcalMismatch } from '../../domain/nutrition';
import { fmt } from '../../lib/format';
import { BottomSheet, Button, Notice, NumberInput, TextInput, useSnackbar } from '../../ui';

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: CustomFood | null;
  /** Nome sugerido ao cadastrar (ex.: o nome do item do plano). */
  prefillName?: string;
  /** Valores sugeridos (ex.: do Open Food Facts). O usuário confere e edita antes de salvar. */
  prefill?: { name?: string; brand?: string; k?: number | null; p?: number | null; c?: number | null; f?: number | null; fi?: number | null; na?: number | null };
  /** Código de barras do produto e origem dos valores. */
  barcode?: string | null;
  origin?: 'label' | 'off';
  /** Valores por 100 g já conhecidos (ex.: deduzidos pela diferença). */
  /** Chamado ao salvar (o seletor usa para ir direto à porção). */
  onSaved?: (food: FoodRef) => void;
}

interface Draft {
  name: string;
  brand: string;
  k: number | null;
  p: number | null;
  c: number | null;
  f: number | null;
  fi: number | null;
  na: number | null;
  mName: string;
  mGrams: number | null;
}
const EMPTY: Draft = { name: '', brand: '', k: null, p: null, c: null, f: null, fi: null, na: null, mName: '', mGrams: null };

export function CustomFoodSheet({ open, onClose, editing, prefillName, prefill, barcode, origin = 'label', onSaved }: Props) {
  const [d, setD] = useState<Draft>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const snack = useSnackbar();

  useEffect(() => {
    if (!open) return;
    setError(null);
    setD(
      editing
        ? { name: editing.name, brand: editing.brand ?? '', k: editing.k, p: editing.p, c: editing.c, f: editing.f, fi: editing.fi ?? null, na: editing.na ?? null, mName: editing.measures?.[0]?.name ?? '', mGrams: editing.measures?.[0]?.grams ?? null }
        : { ...EMPTY, name: prefill?.name ?? prefillName ?? '', brand: prefill?.brand ?? '', k: prefill?.k ?? null, p: prefill?.p ?? null, c: prefill?.c ?? null, f: prefill?.f ?? null, fi: prefill?.fi ?? null, na: prefill?.na ?? null },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, prefillName, prefill?.name, prefill?.k]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const mismatch = d.k != null && d.p != null && d.c != null && d.f != null ? macroKcalMismatch({ k: d.k, p: d.p, c: d.c, f: d.f }) : null;

  async function save() {
    const hasMeasure = d.mName.trim() && d.mGrams;
    const r = CustomFoodSchema.safeParse({
      id: editing?.id,
      name: d.name.trim(),
      brand: d.brand.trim() || null,
      k: d.k ?? NaN,
      p: d.p ?? NaN,
      c: d.c ?? NaN,
      f: d.f ?? NaN,
      fi: d.fi,
      na: d.na,
      measures: hasMeasure ? [{ name: d.mName.trim(), grams: d.mGrams }] : [],
      source: editing?.source ?? origin,
      barcode: editing?.barcode ?? barcode ?? null,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    });
    if (!r.success) {
      setError('Preencha o nome e as kcal, proteína, carboidrato e gordura por 100 g (use 0 quando for zero).');
      return;
    }
    const id = (await db.customFoods.put(r.data)) as number;
    snack.show({ message: `${r.data.name} cadastrado.` });
    onClose();
    onSaved?.(customToRef({ ...r.data, id }));
  }

  async function remove() {
    if (!editing?.id) return;
    const copy = editing;
    await db.customFoods.delete(editing.id);
    setConfirmDelete(false);
    onClose();
    snack.show({ message: 'Alimento removido. Registros antigos não mudam.', actionLabel: 'Desfazer', onAction: () => void db.customFoods.put(copy) });
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editing ? 'Editar alimento' : 'Cadastrar alimento'}
      footer={
        <>
          {editing ? (
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              Excluir
            </Button>
          ) : (
            <Button onClick={onClose}>Cancelar</Button>
          )}
          <Button variant="primary" onClick={() => void save()}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="stack">
        <Notice tone="info">Copie do rótulo os valores por 100 g (ou 100 ml). Se o rótulo traz por porção, divida pela porção e multiplique por 100.</Notice>
        <TextInput label="Nome" value={d.name} onChange={(v) => set('name', v)} autoCapitalize="sentences" />
        <TextInput label="Marca (opcional)" value={d.brand} onChange={(v) => set('brand', v)} />
        <div className="grid-2">
          <NumberInput label="Energia" unit="kcal" value={d.k} onChange={(v) => set('k', v)} />
          <NumberInput label="Proteína" unit="g" value={d.p} onChange={(v) => set('p', v)} />
          <NumberInput label="Carboidrato" unit="g" value={d.c} onChange={(v) => set('c', v)} />
          <NumberInput label="Gordura" unit="g" value={d.f} onChange={(v) => set('f', v)} />
          <NumberInput label="Fibra (opcional)" unit="g" value={d.fi} onChange={(v) => set('fi', v)} />
          <NumberInput label="Sódio (opcional)" unit="mg" value={d.na} onChange={(v) => set('na', v)} />
        </div>
        {mismatch != null && (
          <Notice tone="warn">As kcal não batem com os macros: 4×P + 4×C + 9×G dá cerca de {fmt(mismatch)} kcal. Confira o rótulo.</Notice>
        )}
        <div className="grid-2">
          <TextInput label="Medida caseira (opcional)" value={d.mName} onChange={(v) => set('mName', v)} placeholder="ex.: 1 dosador" />
          <NumberInput label="Peso dela" unit="g" value={d.mGrams} onChange={(v) => set('mGrams', v)} />
        </div>
        {error && <Notice tone="error">{error}</Notice>}
      </div>
      <BottomSheet
        open={confirmDelete}
        auto
        title="Excluir alimento?"
        onClose={() => setConfirmDelete(false)}
        footer={
          <>
            <Button onClick={() => setConfirmDelete(false)}>Cancelar</Button>
            <Button variant="primary" onClick={() => void remove()}>
              Excluir
            </Button>
          </>
        }
      >
        <p>Ele sai da busca. O que você já registrou no diário continua igual.</p>
      </BottomSheet>
    </BottomSheet>
  );
}
