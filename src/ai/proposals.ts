import { db } from '../db/db';
import { updatePlan, getActivePlan } from '../db/planRepo';
import { PlanSchema, ProposalPayloadSchema, type Plan, type PlanItem, type Proposal, type ProposalPayload, type ProposalTotals } from '../db/schemas';
import { fitToKcal } from '../plan/ops';
import { replaceInPlan } from '../plan/swapApply';
import { dayTotalFor, defaultOption, itemsTotals } from '../plan/totals';

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;

export const totalsOf = (m: { kcal: number; proteinG: number; carbG: number; fatG: number }): ProposalTotals => ({
  kcal: m.kcal,
  proteinG: m.proteinG,
  carbG: m.carbG,
  fatG: m.fatG,
});

export class ProposalError extends Error {}

/** Aplica o conteúdo da proposta a um plano (puro). Lança ProposalError se o plano mudou e não dá mais. */
export function applyPayload(plan: Plan, payload: ProposalPayload): Plan {
  if (payload.kind === 'scale') return fitToKcal(plan, payload.targetKcal).plan;

  const meal = plan.meals.find((m) => m.id === payload.mealId);
  if (!meal) throw new ProposalError('A refeição da proposta não existe mais no plano.');

  if (payload.kind === 'substitution') {
    const item = meal.options.find((o) => o.id === payload.optionId)?.items.find((i) => i.id === payload.itemId);
    if (!item) throw new ProposalError('O item da proposta não existe mais no plano.');
    return replaceInPlan(plan, payload.mealId, payload.optionId, payload.itemId, { ...payload.swapped, free: false });
  }

  const items: PlanItem[] = payload.items.map((i) => ({ ...i, id: i.id || uid('ai') }));
  if (payload.optionId == null) {
    const id = uid('o');
    return { ...plan, meals: plan.meals.map((m) => (m.id !== meal.id ? m : { ...m, defaultOptionId: payload.makeDefault ? id : m.defaultOptionId, options: [...m.options, { id, label: payload.label, pdf: null, items }] })) };
  }
  if (!meal.options.some((o) => o.id === payload.optionId)) throw new ProposalError('A opção da proposta não existe mais no plano.');
  return {
    ...plan,
    meals: plan.meals.map((m) =>
      m.id !== meal.id
        ? m
        : { ...m, defaultOptionId: payload.makeDefault ? (payload.optionId as string) : m.defaultOptionId, options: m.options.map((o) => (o.id === payload.optionId ? { ...o, label: payload.label, pdf: null, items } : o)) },
    ),
  };
}

function partTotals(plan: Plan, payload: ProposalPayload): { before: ProposalTotals | null; after: ProposalTotals | null; afterPlan: Plan } {
  const afterPlan = applyPayload(plan, payload);
  if (payload.kind === 'scale') return { before: null, after: null, afterPlan };
  const meal = plan.meals.find((m) => m.id === payload.mealId)!;
  if (payload.kind === 'substitution') {
    const pick = (p: Plan) => p.meals.find((m) => m.id === payload.mealId)?.options.find((o) => o.id === payload.optionId)?.items.find((i) => i.id === payload.itemId);
    const b = pick(plan);
    const a = pick(afterPlan);
    return { before: b ? totalsOf(itemsTotals([b])) : null, after: a ? totalsOf(itemsTotals([a])) : null, afterPlan };
  }
  const beforeOpt = payload.optionId ? meal.options.find((o) => o.id === payload.optionId) : null;
  return {
    before: beforeOpt ? totalsOf(itemsTotals(beforeOpt.items)) : null,
    after: totalsOf(itemsTotals(payload.items)),
    afterPlan,
  };
}

/** Cria e guarda uma proposta (pendente). Todos os totais saem do código, nunca da IA. */
export async function createProposal(plan: Plan, input: { title: string; reason: string | null; payload: ProposalPayload }): Promise<Proposal> {
  const payload = ProposalPayloadSchema.parse(input.payload);
  const { before, after, afterPlan } = partTotals(plan, payload);
  const proposal: Proposal = {
    id: uid('p'),
    createdAt: new Date().toISOString(),
    status: 'pending',
    title: input.title.slice(0, 160),
    reason: input.reason ? input.reason.slice(0, 600) : null,
    payload,
    dayBefore: totalsOf(dayTotalFor(plan)),
    dayAfter: totalsOf(dayTotalFor(afterPlan)),
    partBefore: before,
    partAfter: after,
    prevPlan: null,
  };
  await db.proposals.put(proposal);
  return proposal;
}

/** Recalcula antes/depois com o plano de agora (o card mostra sempre o que vai acontecer de fato). */
export function previewProposal(plan: Plan, p: Proposal): { dayBefore: ProposalTotals; dayAfter: ProposalTotals; stale: string | null } {
  try {
    const after = applyPayload(plan, p.payload);
    return { dayBefore: totalsOf(dayTotalFor(plan)), dayAfter: totalsOf(dayTotalFor(after)), stale: null };
  } catch (e) {
    return { dayBefore: p.dayBefore, dayAfter: p.dayAfter, stale: e instanceof ProposalError ? e.message : 'Não foi possível aplicar.' };
  }
}

export type ApproveResult = { ok: true } | { ok: false; reason: string };

/** Só você aprova: aplica ao plano ativo, guarda o plano anterior para desfazer. */
export async function approveProposal(id: string): Promise<ApproveResult> {
  const p = await db.proposals.get(id);
  const plan = await getActivePlan();
  if (!p || p.status !== 'pending') return { ok: false, reason: 'Esta proposta não está mais pendente.' };
  if (!plan) return { ok: false, reason: 'Não há plano ativo para alterar.' };
  let next: Plan;
  try {
    next = applyPayload(plan, p.payload);
  } catch (e) {
    return { ok: false, reason: e instanceof ProposalError ? e.message : 'Não foi possível aplicar a proposta.' };
  }
  const valid = PlanSchema.safeParse(next);
  if (!valid.success) return { ok: false, reason: 'A proposta geraria um plano inválido.' };
  await updatePlan({ ...next, id: plan.id });
  await db.proposals.put({ ...p, status: 'approved', prevPlan: plan });
  return { ok: true };
}

export async function rejectProposal(id: string): Promise<void> {
  const p = await db.proposals.get(id);
  if (p && p.status === 'pending') await db.proposals.put({ ...p, status: 'rejected' });
}

/** Desfaz uma proposta aprovada (volta o plano anterior). */
export async function undoProposal(id: string): Promise<boolean> {
  const p = await db.proposals.get(id);
  if (!p || p.status !== 'approved' || !p.prevPlan) return false;
  const prev = PlanSchema.safeParse(p.prevPlan);
  if (!prev.success) return false;
  await updatePlan(prev.data);
  await db.proposals.put({ ...p, status: 'undone' });
  return true;
}

export { defaultOption };

/** Recalcula e grava uma proposta depois de o usuário trocar um item dentro dela (antes de aprovar). */
export async function refreshProposal(plan: Plan, p: Proposal, payload: ProposalPayload): Promise<void> {
  const valid = ProposalPayloadSchema.parse(payload);
  const { before, after, afterPlan } = partTotals(plan, valid);
  await db.proposals.put({ ...p, payload: valid, partBefore: before, partAfter: after, dayBefore: totalsOf(dayTotalFor(plan)), dayAfter: totalsOf(dayTotalFor(afterPlan)) });
}
