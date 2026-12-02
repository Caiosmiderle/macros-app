import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, CircleCheck, Circle } from 'lucide-react';
import { savePlan } from '../../db/planRepo';
import { activeItems, draftOptionComparison, draftOptionTotals, draftToPlan, isUnknown, summarize, type DraftItem, type DraftOption } from '../../plan/draft';
import { fmt, fmtTrim } from '../../lib/format';
import { Badge, Bar, Button, Card, CardTitle, Collapsible, EmptyState, Icon, Notice, PageHeader, useSnackbar } from '../../ui';
import { ClipboardList } from 'lucide-react';
import { setDraft, updateDraft, useDraft } from './draftStore';
import { ImportButton } from './ImportButton';
import { ReviewItemSheet } from './ReviewItemSheet';

const STATUS_LABEL = { ok: 'casado', check: 'confira', missing: 'sem base', label: 'rótulo' } as const;
const STATUS_TONE = { ok: 'accent', check: 'warn', missing: 'error', label: 'warn' } as const;

export function ImportReview() {
  const draft = useDraft();
  const navigate = useNavigate();
  const snack = useSnackbar();
  const [open, setOpen] = useState<{ mealId: string; optionId: string; itemId: string } | null>(null);
  const [saving, setSaving] = useState(false);

  if (!draft) {
    return (
      <>
        <PageHeader title="Revisar plano" />
        <Card>
          <EmptyState icon={ClipboardList} title="Nenhuma importação em andamento" text="Escolha o arquivo do plano para casar os alimentos e revisar item por item." action={<ImportButton />} />
        </Card>
      </>
    );
  }

  const s = summarize(draft);
  const reviewed = s.items - draft.meals.flatMap((m) => m.options.flatMap((o) => activeItems(o))).filter((i) => !i.reviewed).length;

  async function save() {
    if (!draft) return;
    setSaving(true);
    await savePlan(draftToPlan(draft));
    setDraft(null);
    setSaving(false);
    snack.show({ message: 'Plano salvo. As refeições do diário agora seguem o plano.' });
    navigate('/plano');
  }

  return (
    <>
      <PageHeader
        title="Revisar plano"
        subtitle={draft.name}
        action={<Button variant="secondary" icon={ChevronLeft} aria-label="Cancelar importação" onClick={() => { setDraft(null); navigate('/plano'); }} />}
      />
      <Notice tone="info">Nada foi salvo ainda. Toque em cada item para conferir o alimento casado e confirmar. Itens sem valores precisam de rótulo ou dedução.</Notice>

      <Card>
        <div className="stack">
          <Bar kind="kcal" label="Itens revisados" value={reviewed} max={s.items} unit="" />
          <div className="chip-row">
            <Badge tone="accent">{s.ok} casados pelo nome</Badge>
            <Badge tone={s.needAttention ? 'warn' : 'neutral'}>{s.needAttention} para conferir</Badge>
            <Badge tone={s.unresolved ? 'error' : 'accent'}>{s.unresolved} sem valores</Badge>
          </div>
          <Button
            block
            disabled={s.unconfirmedOk === 0}
            onClick={() =>
              updateDraft((d) => {
                for (const m of d.meals) for (const o of m.options) for (const i of o.items) if (i.status === 'ok' && !i.excluded) i.reviewed = true;
              })
            }
          >
            Confirmar os {s.unconfirmedOk} casados pelo nome
          </Button>
        </div>
      </Card>

      {draft.meals.map((m) => (
        <Card key={m.id}>
          <div className="stack">
            <div>
              <p className="muted num">{m.time}</p>
              <h2 className="meal-head__name">{m.name}</h2>
            </div>
            {m.note && <Notice tone="info">{m.note}</Notice>}
            {m.options.map((o) => (
              <OptionReview key={o.id} mealId={m.id} option={o} onOpen={(itemId) => setOpen({ mealId: m.id, optionId: o.id, itemId })} />
            ))}
          </div>
        </Card>
      ))}

      <Card>
        <div className="stack">
          <CardTitle>Salvar</CardTitle>
          {!s.canSave && (
            <p className="muted">
              {s.unresolved > 0 ? `${s.unresolved} item(ns) sem valores. ` : ''}
              {s.items - reviewed > 0 ? `${s.items - reviewed} item(ns) por confirmar.` : ''}
            </p>
          )}
          <Button variant="primary" size="lg" block disabled={!s.canSave || saving} onClick={() => void save()}>
            Salvar plano
          </Button>
        </div>
      </Card>

      <ReviewItemSheet at={open} onClose={() => setOpen(null)} />
    </>
  );
}

function OptionReview({ mealId, option, onOpen }: { mealId: string; option: DraftOption; onOpen: (itemId: string) => void }) {
  void mealId;
  const t = draftOptionTotals(option);
  const cmp = draftOptionComparison(option);
  const pending = option.items.filter((i) => !i.excluded && (isUnknown(i) || !i.reviewed)).length;
  return (
    <Collapsible
      label={`${option.label}: ${pending ? `${pending} pendentes` : 'revisada'}`}
      defaultOpen
      header={
        <div className="row row--spread">
          <div>
            <p className="strong">{option.label}</p>
            <p className="muted num">{fmt(t.kcal)} kcal · P {fmt(t.proteinG)} · C {fmt(t.carbG)} · G {fmt(t.fatG)}</p>
          </div>
          {cmp ? <Badge tone={cmp.hasAlert ? 'warn' : 'accent'}>{cmp.hasAlert ? 'difere do PDF' : 'bate com o PDF'}</Badge> : null}
        </div>
      }
    >
      <div className="stack stack--tight spacer-top">
        {cmp && (
          <div className="preview" aria-label="Comparação com o PDF">
            {cmp.rows.map((r) => (
              <div key={r.label}>
                <p className="preview__label">{r.label}</p>
                <p className="preview__value num">{fmt(r.calc, r.label === 'kcal' ? 0 : 1)}</p>
                <p className={`preview__label num ${r.alert ? 'diff diff--warn' : ''}`}>PDF {fmt(r.pdf, r.label === 'kcal' ? 0 : 1)}</p>
              </div>
            ))}
          </div>
        )}
        {cmp?.hasAlert && <Notice tone="warn">Diferença acima de 10% contra o PDF: provável alimento casado errado ou item de marca sem rótulo.</Notice>}
        <div>
          {option.items.map((i) => (
            <ReviewRow key={i.id} item={i} onOpen={() => onOpen(i.id)} />
          ))}
        </div>
      </div>
    </Collapsible>
  );
}

function ReviewRow({ item, onOpen }: { item: DraftItem; onOpen: () => void }) {
  return (
    <button type="button" className="list-btn" onClick={onOpen} aria-label={`Revisar ${item.name}`}>
      <span className={item.reviewed ? 'review-ok' : 'review-todo'}>
        <Icon icon={item.reviewed ? CircleCheck : Circle} />
      </span>
      <div className="grow">
        <p className={`strong clamp-2 ${item.excluded ? 'struck' : ''}`}>{item.name}</p>
        <p className="muted num clamp-2">
          {item.free ? 'à vontade' : `${fmtTrim(item.grams ?? 0)} ${item.unit}`}
          {item.matchedName ? ` · ${item.matchedName}` : ' · sem valores'}
        </p>
      </div>
      <Badge tone={item.excluded ? 'neutral' : STATUS_TONE[item.status]}>{item.excluded ? 'excluído' : STATUS_LABEL[item.status]}</Badge>
    </button>
  );
}
