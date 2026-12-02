import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { MealSchema, type Meal } from '../../db/schemas';
import { setSetting, sortMeals } from '../../db/settings';
import { Button, Card, CardTitle, Field, Notice, TextInput, useSnackbar } from '../../ui';
import { useMeals } from './useDiary';

/** Refeições do diário: nome e horário, configuráveis. */
export function MealsEditor() {
  const saved = useMeals();
  const [draft, setDraft] = useState<Meal[]>(saved);
  const [error, setError] = useState<string | null>(null);
  const snack = useSnackbar();

  useEffect(() => setDraft(saved), [saved]);

  const patch = (id: string, p: Partial<Meal>) => setDraft((d) => d.map((m) => (m.id === id ? { ...m, ...p } : m)));

  async function save() {
    for (const m of draft) {
      if (!MealSchema.safeParse(m).success) {
        setError('Cada refeição precisa de nome e horário válidos.');
        return;
      }
    }
    if (draft.length === 0) {
      setError('Mantenha pelo menos uma refeição.');
      return;
    }
    setError(null);
    await setSetting('meals', sortMeals(draft));
    snack.show({ message: 'Refeições salvas.' });
  }

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="O diário usa estas refeições, em ordem de horário.">Refeições do dia</CardTitle>
        {draft.map((m) => (
          <div className="row row--top" key={m.id}>
            <div className="grow grow--min0">
              <TextInput label="Nome" value={m.name} onChange={(v) => patch(m.id, { name: v })} />
            </div>
            <div className="meal-time">
              <Field label="Horário" htmlFor={`t-${m.id}`}>
                <input id={`t-${m.id}`} type="time" className="input" value={m.time} onChange={(e) => patch(m.id, { time: e.target.value })} />
              </Field>
            </div>
            <div className="spacer-top-label">
              <Button
                variant="quiet"
                icon={Trash2}
                aria-label={`Remover ${m.name}`}
                disabled={draft.length <= 1}
                onClick={() => setDraft((d) => d.filter((x) => x.id !== m.id))}
              />
            </div>
          </div>
        ))}
        <Button
          icon={Plus}
          block
          onClick={() => setDraft((d) => [...d, { id: `m${Date.now().toString(36)}`, name: 'Nova refeição', time: '15:00' }])}
        >
          Adicionar refeição
        </Button>
        <Notice tone="info">Se você remover uma refeição, o que foi registrado nela aparece em "Outras refeições".</Notice>
        {error && <Notice tone="error">{error}</Notice>}
        <Button variant="primary" block onClick={() => void save()}>
          Salvar refeições
        </Button>
      </div>
    </Card>
  );
}
