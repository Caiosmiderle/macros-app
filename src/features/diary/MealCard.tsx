import { Plus } from 'lucide-react';
import type { DiaryEntry } from '../../db/schemas';
import { dayTotals, entryMacros } from '../../domain/diary';
import { fmt, fmtTrim } from '../../lib/format';
import { Badge, Button, Card, SwipeRow } from '../../ui';

interface Props {
  title: string;
  time?: string;
  entries: DiaryEntry[];
  onAdd?: () => void;
  onEdit: (e: DiaryEntry) => void;
  /** Excluir por deslize (atalho; a edição também tem Excluir). */
  onDelete?: (e: DiaryEntry) => void;
}

export function MealCard({ title, time, entries, onAdd, onEdit, onDelete }: Props) {
  const t = dayTotals(entries);
  return (
    <Card aria-label={title}>
      <div className="stack">
        <div className="meal-head">
          <div>
            {time && <p className="muted num">{time}</p>}
            <h2 className="meal-head__name">{title}</h2>
          </div>
          <p className="mid-num num">
            {fmt(t.kcal)}
            <span className="muted"> kcal</span>
          </p>
        </div>

        {entries.length > 0 && (
          <div>
            {entries.map((e) => {
              const m = entryMacros(e);
              const row = (
                <button type="button" className="list-btn" onClick={() => onEdit(e)} aria-label={`Editar ${e.name}`}>
                  <div className="grow">
                    <p className="strong clamp-2">{e.name}</p>
                    <p className="muted num">
                      {e.qtyText ? `${e.qtyText} · ` : ''}
                      {fmtTrim(e.grams)} g
                    </p>
                    {m.missing.length > 0 && <Badge tone="warn">sem dado de {m.missing.join(', ')}</Badge>}
                  </div>
                  <p className="strong num">{fmt(m.kcal)} kcal</p>
                </button>
              );
              return onDelete ? (
                <SwipeRow key={e.id} actionLabel="Excluir" onAction={() => onDelete(e)}>
                  {row}
                </SwipeRow>
              ) : (
                <div key={e.id}>{row}</div>
              );
            })}
            <p className="meal-macros num spacer-top">
              <span>P {fmt(t.proteinG)} g</span>
              <span>C {fmt(t.carbG)} g</span>
              <span>G {fmt(t.fatG)} g</span>
            </p>
          </div>
        )}

        {onAdd && (
          <Button icon={Plus} block onClick={onAdd}>
            Adicionar alimento
          </Button>
        )}
      </div>
    </Card>
  );
}
