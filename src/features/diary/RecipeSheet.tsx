import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/db';
import { RecipeSchema, type Recipe } from '../../db/schemas';
import type { FoodRef } from '../../data/foods';
import { recipeServingMacros, recipeTotals } from '../../domain/recipe';
import { fmt, fmtTrim } from '../../lib/format';
import { BottomSheet, Button, Notice, NumberInput, TextInput, useSnackbar } from '../../ui';
import { CustomFoodSheet } from './CustomFoodSheet';
import { FoodPicker } from './FoodPicker';
import { initialPortion, PortionForm, type PortionState } from './PortionForm';

interface Props {
  open: boolean;
  recipeId: number | null;
  onClose: () => void;
}

type Item = Recipe['items'][number];

export function RecipeSheet({ open, recipeId, onClose }: Props) {
  const [name, setName] = useState('');
  const [servings, setServings] = useState<number | null>(1);
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [food, setFood] = useState<FoodRef | null>(null);
  const [portion, setPortion] = useState<PortionState>({ grams: 100, measureIdx: null, qty: 1 });
  const [customOpen, setCustomOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const snack = useSnackbar();

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (recipeId == null) {
      setName('');
      setServings(1);
      setItems([]);
    } else {
      void db.recipes.get(recipeId).then((r) => {
        if (!r) return;
        setName(r.name);
        setServings(r.servings);
        setItems(r.items);
      });
    }
  }, [open, recipeId]);

  const totals = recipeTotals(items, servings ?? 1);
  const serving = recipeServingMacros(items, servings ?? 1);

  async function save() {
    const r = RecipeSchema.safeParse({ id: recipeId ?? undefined, name: name.trim(), servings: servings ?? 0, items, createdAt: new Date().toISOString() });
    if (!r.success) {
      setError('Dê um nome, informe as porções e adicione pelo menos 1 ingrediente.');
      return;
    }
    await db.recipes.put(r.data);
    snack.show({ message: `Receita "${r.data.name}" salva.` });
    onClose();
  }

  async function remove() {
    if (recipeId == null) return;
    const copy = await db.recipes.get(recipeId);
    await db.recipes.delete(recipeId);
    setConfirmDelete(false);
    onClose();
    if (copy) snack.show({ message: 'Receita excluída.', actionLabel: 'Desfazer', onAction: () => void db.recipes.put(copy) });
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={recipeId == null ? 'Nova receita' : 'Editar receita'}
      footer={
        <>
          {recipeId != null ? (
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
        <TextInput label="Nome da receita" value={name} onChange={setName} autoCapitalize="sentences" />
        <NumberInput label="Rende" unit="porções" value={servings} onChange={setServings} />

        <p className="field__label">Ingredientes</p>
        {items.length === 0 && <p className="muted">Nenhum ingrediente ainda.</p>}
        {items.map((it, i) => (
          <div className="list-item" key={`${it.key}-${i}`}>
            <p className="grow clamp-2">{it.name}</p>
            <div className="grow">
              <NumberInput
                label={`Gramas de ${it.name}`}
                unit="g"
                value={it.grams}
                onChange={(g) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, grams: g && g > 0 ? g : x.grams } : x)))}
              />
            </div>
            <Button variant="quiet" icon={Trash2} aria-label={`Remover ${it.name}`} onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))} />
          </div>
        ))}
        <Button icon={Plus} block onClick={() => setAdding(true)}>
          Adicionar ingrediente
        </Button>

        {items.length > 0 && (
          <div className="stack stack--tight">
            <p className="muted num">
              Total {fmt(totals.totalGrams)} g · cada porção {fmtTrim(totals.gramsPerServing)} g
            </p>
            <div className="preview" aria-label="Valores de uma porção">
              <div><p className="preview__label">kcal</p><p className="preview__value num">{fmt(serving.kcal)}</p></div>
              <div><p className="preview__label">Proteína</p><p className="preview__value num">{fmt(serving.proteinG, 1)}</p></div>
              <div><p className="preview__label">Carbo</p><p className="preview__value num">{fmt(serving.carbG, 1)}</p></div>
              <div><p className="preview__label">Gordura</p><p className="preview__value num">{fmt(serving.fatG, 1)}</p></div>
            </div>
            {serving.missing.length > 0 && <Notice tone="warn">Algum ingrediente não tem dado de {serving.missing.join(', ')}: o total desse item fica sem valor.</Notice>}
          </div>
        )}
        {error && <Notice tone="error">{error}</Notice>}
      </div>

      <BottomSheet
        open={adding}
        title={food ? 'Quanto vai na receita?' : 'Adicionar ingrediente'}
        onClose={() => {
          setFood(null);
          setAdding(false);
        }}
        footer={
          food ? (
            <>
              <Button onClick={() => setFood(null)}>Voltar</Button>
              <Button
                variant="primary"
                disabled={!portion.grams || portion.grams <= 0}
                onClick={() => {
                  setItems((xs) => [...xs, { key: food.key, name: food.name, grams: portion.grams as number, per100g: food.per100g }]);
                  setFood(null);
                  setAdding(false);
                }}
              >
                Adicionar
              </Button>
            </>
          ) : undefined
        }
      >
        {food ? (
          <PortionForm food={food} value={portion} onChange={setPortion} />
        ) : (
          <FoodPicker
            hideRecipes
            onPick={(f) => {
              setPortion(initialPortion(f));
              setFood(f);
            }}
            onCreateFood={() => setCustomOpen(true)}
          />
        )}
      </BottomSheet>
      <CustomFoodSheet
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        onSaved={(f) => {
          setPortion(initialPortion(f));
          setFood(f);
        }}
      />
      <BottomSheet
        open={confirmDelete}
        auto
        title="Excluir receita?"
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
        <p>O que você já registrou com ela continua igual.</p>
      </BottomSheet>
    </BottomSheet>
  );
}
