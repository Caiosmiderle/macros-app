import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, ScanBarcode, Search, Star } from 'lucide-react';
import { db } from '../../db/db';
import { recentFoods, toggleFavorite, type RecentFood } from '../../db/diaryRepo';
import { getFood, searchAllFoods, type FoodRef } from '../../data/foods';
import { hasCoreMacros } from '../../domain/nutrition';
import { fmt, fmtTrim } from '../../lib/format';
import { Badge, Button, EmptyState, HoldRow, Icon, Tabs, TextInput, useSnackbar } from '../../ui';
import { Utensils } from 'lucide-react';

type Tab = 'search' | 'recent' | 'fav' | 'recipe';

interface Props {
  onPick: (food: FoodRef) => void;
  onCreateFood: () => void;
  onNewRecipe?: () => void;
  onEditRecipe?: (id: number) => void;
  /** Segurar um recente adiciona a última porção direto (atalho; o toque abre a porção). */
  onQuickAdd?: (r: RecentFood) => void;
  /** Abre o leitor de código de barras. */
  onBarcode?: () => void;
  /** Busca já preenchida ao abrir. */
  initialQuery?: string;
  /** Esconde a aba de receitas (dentro do editor de receita). */
  hideRecipes?: boolean;
}

function macroLine(f: FoodRef) {
  const v = f.per100g;
  const n = (x: number | null, d = 1) => (x == null ? '—' : fmt(x, d));
  return `${v.k == null ? 'sem dado' : fmt(v.k)} kcal · P ${n(v.p)} · C ${n(v.c)} · G ${n(v.f)} /100 g`;
}

export function FoodPicker({ onPick, onCreateFood, onNewRecipe, onEditRecipe, onQuickAdd, onBarcode, hideRecipes, initialQuery }: Props) {
  const recents = useLiveQuery(() => recentFoods(), []);
  const favorites = useLiveQuery(async () => (await db.favorites.toArray()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), []);
  const favKeys = new Set((favorites ?? []).map((f) => f.key));
  const recipes = useLiveQuery(() => db.recipes.orderBy('name').toArray(), []);
  const [tab, setTab] = useState<Tab | null>(initialQuery ? 'search' : null);
  const [q, setQ] = useState(initialQuery ?? '');
  const [results, setResults] = useState<FoodRef[]>([]);
  const [busy, setBusy] = useState(false);
  const snack = useSnackbar();

  // Aba inicial: recentes se houver; senão, busca.
  useEffect(() => {
    if (tab == null && recents) setTab(recents.length ? 'recent' : 'search');
  }, [recents, tab]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setBusy(true);
    const t = window.setTimeout(() => {
      void searchAllFoods(q).then((r) => {
        setResults(r);
        setBusy(false);
      });
    }, 150);
    return () => window.clearTimeout(t);
  }, [q]);

  async function pickKey(key: string) {
    const f = await getFood(key);
    if (f) onPick(f);
    else snack.show({ message: 'Esse alimento não existe mais.' });
  }

  const row = (f: FoodRef) => (
    <div className="list-item" key={f.key}>
      <button type="button" className="list-btn grow" onClick={() => onPick(f)}>
        <div className="grow">
          <p className="strong clamp-2">{f.name}</p>
          <p className="muted num">
            {f.brand ? `${f.brand} · ` : ''}
            {macroLine(f)}
          </p>
          {!hasCoreMacros(f.per100g) && <Badge tone="warn">incompleto</Badge>}
        </div>
      </button>
      <Button
        variant="quiet"
        icon={Star}
        aria-label={favKeys.has(f.key) ? `Tirar ${f.name} dos favoritos` : `Favoritar ${f.name}`}
        aria-pressed={favKeys.has(f.key)}
        onClick={() => void toggleFavorite(f.key, f.name)}
      />
    </div>
  );

  const tabs: { value: Tab; label: string }[] = [
    { value: 'search', label: 'Buscar' },
    { value: 'recent', label: 'Recentes' },
    { value: 'fav', label: 'Favoritos' },
    ...(hideRecipes ? [] : [{ value: 'recipe' as Tab, label: 'Receitas' }]),
  ];

  return (
    <div className="stack">
      <Tabs<Tab> ariaLabel="Origem do alimento" value={tab ?? 'search'} options={tabs} onChange={setTab} />

      {(tab ?? 'search') === 'search' && (
        <div className="stack">
          <TextInput label="Buscar alimento" placeholder="ex.: arroz, frango, banana" value={q} onChange={setQ} autoComplete="off" autoCorrect="off" enterKeyHint="search" />
          {q.trim().length < 2 && <p className="muted">Digite pelo menos 2 letras. A busca ignora acentos.</p>}
          {results.map(row)}
          {q.trim().length >= 2 && !busy && results.length === 0 && (
            <EmptyState icon={Search} title="Nada encontrado" text="Não está na TACO nem nos seus alimentos. Cadastre pelo rótulo, sem chutar valores." />
          )}
        </div>
      )}

      {tab === 'recent' &&
        (recents && recents.length ? (
          <div>
            {recents.map((r) => {
              const body = (
                <div className="grow">
                  <p className="strong clamp-2">{r.name}</p>
                  <p className="muted num">Última vez: {r.lastQtyText ?? `${fmtTrim(r.lastGrams)} g`}</p>
                </div>
              );
              return onQuickAdd ? (
                <HoldRow
                  key={r.key}
                  className="list-btn"
                  ariaLabel={`${r.name}, última vez ${r.lastQtyText ?? `${fmtTrim(r.lastGrams)} gramas`}`}
                  hint="Toque para escolher a quantidade. Segure para adicionar a última porção."
                  onTap={() => void pickKey(r.key)}
                  onComplete={() => onQuickAdd(r)}
                >
                  {body}
                </HoldRow>
              ) : (
                <button type="button" key={r.key} className="list-btn" onClick={() => void pickKey(r.key)}>
                  {body}
                </button>
              );
            })}
            {onQuickAdd && <p className="muted spacer-top">Dica: segure um item para adicionar a última porção direto.</p>}
          </div>
        ) : (
          <EmptyState icon={Utensils} title="Sem recentes" text="Os alimentos que você registrar aparecem aqui para repetir com 1 toque." />
        ))}

      {tab === 'fav' &&
        (favorites && favorites.length ? (
          <div>
            {favorites.map((f) => (
              <div className="list-item" key={f.key}>
                <button type="button" className="list-btn grow" onClick={() => void pickKey(f.key)}>
                  <p className="strong clamp-2 grow">{f.name}</p>
                </button>
                <Button variant="quiet" icon={Star} aria-label={`Tirar ${f.name} dos favoritos`} aria-pressed onClick={() => void toggleFavorite(f.key, f.name)} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Star} title="Sem favoritos" text="Toque na estrela de um alimento na busca para guardá-lo aqui." />
        ))}

      {tab === 'recipe' && (
        <div className="stack">
          {recipes && recipes.length ? (
            <div>
              {recipes.map((r) => (
                <div className="list-item" key={r.id}>
                  <button type="button" className="list-btn grow" onClick={() => void pickKey(`recipe:${r.id}`)}>
                    <div className="grow">
                      <p className="strong clamp-2">{r.name}</p>
                      <p className="muted">{r.items.length} ingredientes · {fmtTrim(r.servings)} porção(ões)</p>
                    </div>
                  </button>
                  {onEditRecipe && <Button variant="ghost" onClick={() => onEditRecipe(r.id as number)}>Editar</Button>}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={Utensils} title="Sem receitas" text="Junte ingredientes uma vez e registre a receita inteira com 1 toque." />
          )}
          {onNewRecipe && (
            <Button icon={Plus} block onClick={onNewRecipe}>
              Nova receita
            </Button>
          )}
        </div>
      )}

      {onBarcode && (
        <Button icon={ScanBarcode} block onClick={onBarcode}>
          Ler código de barras
        </Button>
      )}
      <Button icon={Plus} block onClick={onCreateFood}>
        Cadastrar alimento pelo rótulo
      </Button>
      <p className="muted">
        <Icon icon={Search} size={16} /> Base: TACO (597 alimentos) e os seus cadastros.
      </p>
    </div>
  );
}
