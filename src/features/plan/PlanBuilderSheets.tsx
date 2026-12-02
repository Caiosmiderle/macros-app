import { useEffect, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import { updatePlan } from '../../db/planRepo';
import type { Plan } from '../../db/schemas';
import { fmt, fmtSigned } from '../../lib/format';
import { addOption, fitToKcal, removeMeal, removeOption, renameOption, updateMeal } from '../../plan/ops';
import { dayTotalFor } from '../../plan/totals';
import { BottomSheet, Button, Field, Notice, TextInput, useSnackbar } from '../../ui';

interface MealEditProps {
  plan: Plan;
  at: { mealId: string; optionId: string } | null;
  onClose: () => void;
  /** Depois de duplicar, a tela passa a mostrar a opção nova. */
  onOptionCreated: (mealId: string, optionId: string) => void;
}

/** Editar refeição (nome, horário, nota) e a opção em foco (renomear, duplicar, excluir). */
export function MealEditSheet({ plan, at, onClose, onOptionCreated }: MealEditProps) {
  const meal = at ? plan.meals.find((m) => m.id === at.mealId) : undefined;
  const option = meal?.options.find((o) => o.id === at?.optionId);
  const [name, setName] = useState('');
  const [time, setTime] = useState('12:00');
  const [note, setNote] = useState('');
  const [label, setLabel] = useState('');
  const [confirmMeal, setConfirmMeal] = useState(false);
  const snack = useSnackbar();

  useEffect(() => {
    if (!meal || !option) return;
    setName(meal.name);
    setTime(meal.time);
    setNote(meal.note ?? '');
    setLabel(option.label);
  }, [meal?.id, option?.id, meal?.name, meal?.time, meal?.note, option?.label]);

  if (!at || !meal || !option) return null;

  async function save() {
    if (!meal || !option) return;
    if (!name.trim() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return;
    let next = updateMeal(plan, meal.id, { name: name.trim(), time, note: note.trim() || null });
    next = renameOption(next, meal.id, option.id, label);
    await updatePlan(next);
    onClose();
  }

  async function duplicate() {
    if (!meal || !option) return;
    const r = addOption(plan, meal.id, option.id);
    await updatePlan(r.plan);
    onOptionCreated(meal.id, r.optionId);
    onClose();
    snack.show({ message: 'Opção duplicada.', actionLabel: 'Desfazer', onAction: () => void updatePlan(plan) });
  }

  async function dropOption() {
    if (!meal || !option) return;
    const before = plan;
    await updatePlan(removeOption(plan, meal.id, option.id));
    onOptionCreated(meal.id, '');
    onClose();
    snack.show({ message: `${option.label} excluída.`, actionLabel: 'Desfazer', onAction: () => void updatePlan(before) });
  }

  async function dropMeal() {
    if (!meal) return;
    const before = plan;
    await updatePlan(removeMeal(plan, meal.id));
    setConfirmMeal(false);
    onClose();
    snack.show({ message: `${meal.name} excluída do plano.`, actionLabel: 'Desfazer', onAction: () => void updatePlan(before) });
  }

  return (
    <BottomSheet
      open
      title="Editar refeição"
      onClose={onClose}
      footer={
        <>
          <Button variant="danger" disabled={plan.meals.length <= 1} onClick={() => setConfirmMeal(true)}>
            Excluir refeição
          </Button>
          <Button variant="primary" onClick={() => void save()}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="stack">
        <TextInput label="Nome da refeição" value={name} onChange={setName} autoCapitalize="sentences" />
        <Field label="Horário" htmlFor="meal-time">
          <input id="meal-time" type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
        <TextInput label="Nota (orientação da nutricionista, opcional)" value={note} onChange={setNote} />

        <p className="field__label">Opção selecionada</p>
        <TextInput label="Nome da opção" value={label} onChange={setLabel} />
        <Button icon={Copy} block onClick={() => void duplicate()}>
          Duplicar esta opção
        </Button>
        <Button variant="danger" icon={Trash2} block disabled={meal.options.length <= 1} onClick={() => void dropOption()}>
          Excluir esta opção
        </Button>
        {meal.options.length <= 1 && <p className="muted">Cada refeição precisa de pelo menos uma opção.</p>}
      </div>

      <BottomSheet
        open={confirmMeal}
        auto
        title="Excluir refeição?"
        onClose={() => setConfirmMeal(false)}
        footer={
          <>
            <Button onClick={() => setConfirmMeal(false)}>Cancelar</Button>
            <Button variant="primary" onClick={() => void dropMeal()}>
              Excluir
            </Button>
          </>
        }
      >
        <p>As opções e itens dela saem do plano. O que você já registrou no diário continua igual.</p>
      </BottomSheet>
    </BottomSheet>
  );
}

interface FitProps {
  plan: Plan;
  target: number | null;
  open: boolean;
  onClose: () => void;
}

/** Ajusta todas as quantidades (combinação padrão) para bater a meta de kcal, com antes/depois. */
export function FitSheet({ plan, target, open, onClose }: FitProps) {
  const snack = useSnackbar();
  if (!open) return null;
  if (target == null) {
    return (
      <BottomSheet open auto title="Ajustar à meta" onClose={onClose}>
        <Notice tone="warn">Defina seu perfil para o app saber a meta do dia.</Notice>
      </BottomSheet>
    );
  }
  const fit = fitToKcal(plan, target);
  const b = dayTotalFor(plan);
  const a = dayTotalFor(fit.plan);
  const none = fit.before <= 0;
  const rows: [string, number, number][] = [
    ['kcal', b.kcal, a.kcal],
    ['Proteína (g)', b.proteinG, a.proteinG],
    ['Carboidrato (g)', b.carbG, a.carbG],
    ['Gordura (g)', b.fatG, a.fatG],
  ];

  return (
    <BottomSheet
      open
      auto
      title="Ajustar à meta"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            disabled={none || Math.abs(fit.factor - 1) < 0.005}
            onClick={async () => {
              await updatePlan(fit.plan);
              onClose();
              snack.show({ message: 'Quantidades ajustadas.', actionLabel: 'Desfazer', onAction: () => void updatePlan(plan) });
            }}
          >
            Confirmar
          </Button>
        </>
      }
    >
      <div className="stack">
        {none ? (
          <Notice tone="warn">O plano ainda não tem itens com valores para ajustar.</Notice>
        ) : (
          <>
            <p>
              Meta do dia: <strong className="num">{fmt(target)} kcal</strong>. Todas as quantidades da combinação padrão mudam na mesma proporção ({fmt(fit.factor, 2)}×), arredondadas para 5 g.
            </p>
            <div className="stack stack--tight">
              {rows.map(([label, before, after]) => (
                <div className="list-item" key={label}>
                  <p className="grow">{label}</p>
                  <p className="muted num">{fmt(before, label === 'kcal' ? 0 : 1)}</p>
                  <p className="strong num">→ {fmt(after, label === 'kcal' ? 0 : 1)}</p>
                  <p className="muted num">({fmtSigned(after - before, label === 'kcal' ? 0 : 1)})</p>
                </div>
              ))}
            </div>
            <Notice tone="info">É uma escala simples: confira a proteína e ajuste itens à mão se precisar. Alimentos "à vontade" não mudam.</Notice>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
