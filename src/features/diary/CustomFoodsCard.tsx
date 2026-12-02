import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { db } from '../../db/db';
import type { CustomFood } from '../../db/schemas';
import { fmt } from '../../lib/format';
import { Button, Card, CardTitle } from '../../ui';
import { CustomFoodSheet } from './CustomFoodSheet';

export function CustomFoodsCard() {
  const foods = useLiveQuery(() => db.customFoods.orderBy('name').toArray(), []);
  const [editing, setEditing] = useState<CustomFood | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Itens de marca e o que não está na TACO, com valores do rótulo.">Meus alimentos</CardTitle>
        {foods && foods.length === 0 && <p className="muted">Nenhum alimento cadastrado ainda.</p>}
        {foods && foods.length > 0 && (
          <div>
            {foods.map((f) => (
              <button
                type="button"
                key={f.id}
                className="list-btn"
                onClick={() => {
                  setEditing(f);
                  setOpen(true);
                }}
              >
                <div className="grow">
                  <p className="strong clamp-2">{f.name}</p>
                  <p className="muted num">
                    {f.brand ? `${f.brand} · ` : ''}
                    {fmt(f.k)} kcal /100 g
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
        <Button
          icon={Plus}
          block
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          Cadastrar alimento
        </Button>
      </div>
      <CustomFoodSheet open={open} editing={editing} onClose={() => setOpen(false)} />
    </Card>
  );
}
