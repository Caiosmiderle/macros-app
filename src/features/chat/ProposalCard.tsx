import { useState } from 'react';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { approveProposal, EMPTY_PLAN, previewProposal, refreshProposal, rejectProposal, undoProposal } from '../../ai/proposals';
import type { Plan, PlanItem, Proposal, ProposalTotals } from '../../db/schemas';
import { fmt, fmtSigned, fmtTrim } from '../../lib/format';
import { defaultOption, itemMacros, optionTotals } from '../../plan/totals';
import { Badge, Button, Card, Notice, useSnackbar } from '../../ui';
import { replaceItemInPayload } from './proposalItems';
import { SubstituteSheet } from '../plan/SubstituteSheet';

function Compare({ label, before, after }: { label: string; before: ProposalTotals; after: ProposalTotals }) {
  const row = (name: string, b: number, a: number, d = 0) => (
    <div className="cmp-row" key={name}>
      <span className="muted">{name}</span>
      <span className="num">{fmt(b, d)}</span>
      <span className="num strong">→ {fmt(a, d)}</span>
      <span className="muted num">({fmtSigned(a - b, d)})</span>
    </div>
  );
  return (
    <div className="stack stack--tight" aria-label={label}>
      <p className="field__label">{label}</p>
      {row('kcal', before.kcal, after.kcal)}
      {row('Proteína g', before.proteinG, after.proteinG, 1)}
      {row('Carbo g', before.carbG, after.carbG, 1)}
      {row('Gordura g', before.fatG, after.fatG, 1)}
    </div>
  );
}

/** Proposta do agente: antes/depois com totais do dia (calculados pelo app) e Aprovar/Rejeitar. O plano só muda se você aprovar. */
export function ProposalCard({ proposal, plan }: { proposal: Proposal; plan: Plan | null }) {
  const snack = useSnackbar();
  const [swap, setSwap] = useState<PlanItem | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = proposal.status === 'pending';
  const p = proposal.payload;
  const isPlan = p.kind === 'plan';
  const stored = { dayBefore: proposal.dayBefore, dayAfter: proposal.dayAfter, stale: null as string | null };
  // Plano novo: antes = plano de agora (ou nada); depois de decidido, vale o que foi guardado na proposta.
  const view = isPlan ? (pending ? previewProposal(plan ?? EMPTY_PLAN, proposal) : stored) : plan ? previewProposal(plan, proposal) : { ...stored, stale: 'Sem plano ativo.' };
  const items = p.kind === 'option' ? p.items : [];

  async function approve() {
    setBusy(true);
    const r = await approveProposal(proposal.id);
    setBusy(false);
    if (r.ok) snack.show({ message: isPlan ? 'Plano criado e ativado.' : 'Aprovado: o plano foi atualizado.', actionLabel: 'Desfazer', duration: 8000, onAction: () => void undo() });
    else snack.show({ message: r.reason, duration: 6000 });
  }

  async function undo() {
    const ok = await undoProposal(proposal.id);
    if (!ok) snack.show({ message: 'Não dá mais para desfazer: o plano foi alterado depois.', duration: 6000 });
  }

  return (
    <Card className="proposal">
      <div className="stack">
        <div className="row row--spread">
          <p className="strong grow">{proposal.title}</p>
          <Badge tone={proposal.status === 'approved' ? 'accent' : proposal.status === 'pending' ? 'warn' : 'neutral'}>
            {{ pending: 'proposta', approved: 'aprovada', rejected: 'rejeitada', undone: 'desfeita' }[proposal.status]}
          </Badge>
        </div>
        {proposal.reason && <p className="muted">{proposal.reason}</p>}

        {proposal.partAfter && <Compare label={p.kind === 'substitution' ? 'Item' : 'Opção'} before={proposal.partBefore ?? { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }} after={proposal.partAfter} />}
        <Compare label="Total do dia (combinação padrão)" before={view.dayBefore} after={view.dayAfter} />

        {p.kind === 'plan' && (
          <div>
            <p className="field__label">Refeições</p>
            {p.plan.meals.map((m) => {
              const def = defaultOption(m);
              return (
                <div className="list-item" key={m.id}>
                  <div className="grow">
                    <p className="strong">{m.time} · {m.name} <span className="muted num">({fmt(optionTotals(def).kcal)} kcal)</span></p>
                    <p className="muted clamp-2">{def.items.map((it) => `${it.name} ${fmtTrim(it.grams ?? 0)} ${it.unit}`).join(', ')}</p>
                    {m.options.length > 1 && <p className="muted">+ {m.options.length - 1} {m.options.length === 2 ? 'opção' : 'opções'}: {m.options.slice(1).map((o) => o.label).join(', ')}</p>}
                  </div>
                </div>
              );
            })}
            {plan && pending && <Notice tone="info">O plano atual fica guardado: dá para desfazer logo depois de aprovar.</Notice>}
          </div>
        )}

        {p.kind === 'adjust' && (
          <div>
            <p className="field__label">Quantidades</p>
            {p.changes.map((c) => {
              const it = plan?.meals.find((m) => m.id === c.mealId)?.options.find((o) => o.id === c.optionId)?.items.find((i) => i.id === c.itemId);
              const meal = plan?.meals.find((m) => m.id === c.mealId);
              return (
                <div className="list-item" key={`${c.mealId}-${c.optionId}-${c.itemId}`}>
                  <div className="grow">
                    <p className="strong clamp-2">{it?.name ?? 'Item'}</p>
                    <p className="muted num">{meal ? `${meal.name} · ` : ''}{pending && it ? `${fmtTrim(it.grams ?? 0)} → ` : ''}{fmtTrim(c.grams)} g</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {p.kind === 'option' && (
          <div>
            <p className="field__label">Itens</p>
            {items.map((it) => (
              <div className="list-item" key={it.id}>
                <div className="grow">
                  <p className="strong clamp-2">{it.name}</p>
                  <p className="muted num">{fmtTrim(it.grams ?? 0)} {it.unit} · {fmt(itemMacros(it).kcal)} kcal</p>
                </div>
                {pending && plan && <Button variant="quiet" icon={ArrowLeftRight} aria-label={`Substituir ${it.name} na proposta`} onClick={() => setSwap(it)} />}
              </div>
            ))}
          </div>
        )}

        {view.stale && pending && <Notice tone="warn">{view.stale}</Notice>}

        {pending ? (
          <div className="row">
            <Button variant="primary" size="lg" icon={Check} disabled={busy || !!view.stale} onClick={() => void approve()} className="grow">
              Aprovar
            </Button>
            <Button size="lg" icon={X} disabled={busy} onClick={() => void rejectProposal(proposal.id)} className="grow">
              Rejeitar
            </Button>
          </div>
        ) : proposal.status === 'approved' ? (
          <Button block onClick={() => void undo()}>
            Desfazer aprovação
          </Button>
        ) : null}
      </div>

      <SubstituteSheet
        item={swap}
        defaultScope="always"
        allowDay={false}
        onSwap={async (swapped) => {
          if (!swap || !plan) return;
          await refreshProposal(plan, proposal, replaceItemInPayload(p, swap.id, swapped));
        }}
        onClose={() => setSwap(null)}
      />
    </Card>
  );
}
