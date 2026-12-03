import { z } from 'zod';
import { db } from '../db/db';
import { createProposal } from './proposals';
import { getFood, searchAllFoods, type FoodRef } from '../data/foods';
import { buildCalcPool, groupOfItem } from '../features/plan/swapPool';
import { todayISO } from '../domain/dates';
import { macrosFor } from '../domain/nutrition';
import { computeProfile } from '../domain/profileCalc';
import { phaseFromCalories, PHASE_LABEL } from '../domain/goal';
import type { Plan, PlanItem, Preference, Proposal } from '../db/schemas';
import { getActivePlan } from '../db/planRepo';
import { getSetting } from '../db/settings';
import { savePreference } from '../db/chatRepo';
import { applySwap, calculatedOptions, mergeOptions, prescribedOptions, type Restrictions, type SwapOption, type Swappable } from '../plan/substitution';
import { dayTotalFor, defaultOption, itemMacros, optionTotals } from '../plan/totals';
import { balanceOptions, fitToKcal, planFromDraft } from '../plan/ops';
import { rejectProposal } from './proposals';
import type { ToolDef } from './client';

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
const r1 = (n: number) => Math.round(n * 10) / 10;
const r0 = Math.round;

export interface ToolCtx {
  getPlan(): Promise<Plan | null>;
  getProfileSummary(): Promise<Record<string, unknown> | null>;
  getPreferences(): Promise<Preference[]>;
  searchFoods(q: string, limit: number): Promise<FoodRef[]>;
  getFood(key: string): Promise<FoodRef | null>;
  restrictions(): Promise<Restrictions>;
  calcPool(): ReturnType<typeof buildCalcPool>;
  savePreference(p: Pick<Preference, 'kind' | 'text'>): Promise<{ saved: boolean }>;
  makeProposal(plan: Plan | null, input: Parameters<typeof createProposal>[1]): Promise<Proposal>;
  /** Propostas criadas neste turno (o chat mostra os cards). */
  created: string[];
  /** Pergunta feita ao usuário neste turno (ask_user). Quando preenchida, o agente para e espera a resposta. */
  question: { text: string; header?: string; multiSelect: boolean; options: { label: string; description?: string }[] } | null;
}

export async function makeAppToolCtx(): Promise<ToolCtx> {
  return {
    getPlan: getActivePlan,
    getProfileSummary: async () => {
      const profile = await db.profile.get('me');
      if (!profile) return null;
      const [bodyComps, workouts] = await Promise.all([db.bodyComps.toArray(), db.workouts.toArray()]);
      const c = computeProfile({ profile, bodyComps, workouts, today: todayISO() });
      return {
        sex: profile.sex,
        age: profile.age,
        heightCm: profile.heightCm,
        weightKg: profile.weightKg,
        objetivo: { cut: 'perder gordura (déficit)', maintain: 'manter o peso', bulk: 'ganhar massa (superávit calórico)' }[c.goal],
        weeklyPacePct: profile.weeklyPacePct,
        paceLevel: c.paceAssessment.label,
        bmrKcal: r0(c.basal.bmr),
        basalMethod: c.basal.method,
        totalExpenditureKcal: r0(c.expenditure.total),
        targets: { kcal: r0(c.pace.target), proteinG: r0(c.macros.proteinG), carbG: r0(c.macros.carbG), fatG: r0(c.macros.fatG) },
        saldoCaloricoKcal: r0(-c.pace.deficit),
        currentDietKcal: profile.currentDietKcal,
        fasePelasCalorias: profile.currentDietKcal ? PHASE_LABEL[phaseFromCalories(profile.currentDietKcal, c.expenditure.total).phase] : null,
        warnings: c.warnings,
      };
    },
    getPreferences: () => db.preferences.toArray(),
    searchFoods: (q, limit) => searchAllFoods(q, limit),
    getFood,
    restrictions: () => getSetting('restrictions'),
    calcPool: buildCalcPool,
    savePreference,
    makeProposal: createProposal,
    created: [],
    question: null,
  };
}

const ItemInput = z.object({ key: z.string().min(3), grams: z.number().positive().max(5000) });

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DraftOption = z.object({ label: z.string().min(1).max(60), items: z.array(ItemInput).min(1).max(14) });
const DraftMealInput = z.object({
  name: z.string().min(2).max(40),
  time: z.string().regex(TIME, 'use HH:MM, ex.: 07:30'),
  note: z.string().max(200).optional(),
  options: z.array(DraftOption).min(1).max(4),
});

const schemas = {
  ask_user: z.object({
    question: z.string().min(3).max(400),
    header: z.string().min(1).max(24).optional(),
    multi_select: z.boolean().optional(),
    options: z
      .array(z.preprocess((o) => (typeof o === 'string' ? { label: o } : o), z.object({ label: z.string().min(1).max(80), description: z.string().max(160).optional() })))
      .max(6)
      .optional(),
  }),
  propose_new_plan: z.object({
    plan_name: z.string().min(2).max(60).optional(),
    reason: z.string().min(3).max(600),
    meals: z.array(DraftMealInput).min(2).max(8),
    fit_to_target: z.boolean().optional(),
    preview_only: z.boolean().optional(),
  }),
  get_profile: z.object({}).strict(),
  get_plan: z.object({}).strict(),
  search_food: z.object({ query: z.string().min(2).max(80), limit: z.number().int().min(1).max(10).optional() }),
  calc_macros: z.object({ items: z.array(ItemInput).min(1).max(30) }),
  propose_meal_option: z.object({
    meal_id: z.string(),
    option_id: z.string().optional(),
    label: z.string().min(1).max(60),
    items: z.array(ItemInput).min(1).max(20),
    reason: z.string().min(3).max(500),
    make_default: z.boolean().optional(),
  }),
  propose_substitution: z.object({ meal_id: z.string(), option_id: z.string(), item_id: z.string(), food_key: z.string().min(3), reason: z.string().min(3).max(500) }),
  propose_adjust_items: z.object({
    reason: z.string().min(3).max(500),
    changes: z.array(z.object({ item_id: z.string(), grams: z.number().positive().max(5000), meal_id: z.string().optional(), option_id: z.string().optional() })).min(1).max(30),
  }),
  propose_scale_to_target: z.object({ target_kcal: z.number().min(800).max(6000).optional(), reason: z.string().min(3).max(500) }),
  save_preference: z.object({ kind: z.enum(['like', 'dislike', 'restriction', 'routine', 'goal', 'note']), text: z.string().min(2).max(300) }),
} as const;

export type ToolName = keyof typeof schemas;

const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties, required, additionalProperties: false });
const itemsSchema = { type: 'array', items: obj({ key: { type: 'string', description: 'Chave do alimento (ex.: taco:3), vinda de search_food' }, grams: { type: 'number', description: 'Quantidade em gramas (ou ml)' } }, ['key', 'grams']) };

const draftItemsSchema = itemsSchema;
export const TOOL_DEFS: ToolDef[] = [
  { name: 'ask_user', description: 'Faz UMA pergunta ao usuário como um cartão de escolha (igual a uma consulta) e encerra seu turno até ele responder. SEMPRE use esta ferramenta para perguntar; nunca termine a vez com uma pergunta só em texto. Dê de 2 a 5 opções curtas (label de até 4 palavras e, se ajudar, uma description de uma frase); o usuário sempre pode escolher "Outro" e digitar. multi_select=true quando mais de uma resposta puder valer (ex.: alimentos que não come). Sem opções só para resposta numérica ou livre (ex.: peso). Antes de chamar, no máximo uma frase curta de contexto.', input_schema: obj({ question: { type: 'string' }, header: { type: 'string', description: 'Rótulo curto do tema, até 3 palavras (ex.: Treino, Restrições)' }, multi_select: { type: 'boolean' }, options: { type: 'array', items: obj({ label: { type: 'string' }, description: { type: 'string' } }, ['label']) } }, ['question']) },
  { name: 'propose_new_plan', description: 'PROPÕE um plano alimentar COMPLETO do zero (2 a 8 refeições, 1 a 4 opções cada; a primeira opção é a padrão). Você escolhe os alimentos (chaves de search_food) e as quantidades iniciais em gramas; o app ESCALA as quantidades para bater a meta de kcal do perfil, iguala as opções de cada refeição e calcula todos os totais. Não altera nada: o usuário aprova ou rejeita (e pode desfazer). Use preview_only para só conferir os totais antes de propor. Se os totais ficarem longe da meta de proteína, ajuste os alimentos e chame de novo.', input_schema: obj({ plan_name: { type: 'string' }, reason: { type: 'string', description: 'Resumo da lógica do plano em 2 a 4 frases' }, meals: { type: 'array', items: obj({ name: { type: 'string' }, time: { type: 'string', description: 'HH:MM' }, note: { type: 'string' }, options: { type: 'array', items: obj({ label: { type: 'string' }, items: draftItemsSchema }, ['label', 'items']) } }, ['name', 'time', 'options']) }, fit_to_target: { type: 'boolean', description: 'Padrão true: escala para a meta de kcal do perfil' }, preview_only: { type: 'boolean', description: 'true: só calcula e devolve os totais, sem criar proposta' } }, ['reason', 'meals']) },
  { name: 'get_profile', description: 'Lê o perfil do usuário e as METAS já calculadas pelo app (kcal, proteína, carbo, gordura, gasto, ritmo, avisos). Use antes de propor qualquer coisa.', input_schema: obj({}) },
  { name: 'get_plan', description: 'Lê o plano alimentar atual: refeições, opções, itens com quantidades e totais calculados, e o total do dia na combinação padrão.', input_schema: obj({}) },
  { name: 'search_food', description: 'Busca alimentos na base TACO e nos alimentos cadastrados. Devolve chave, nome e valores por 100 g. Se não achar, diga que não existe na base; nunca invente valores.', input_schema: obj({ query: { type: 'string' }, limit: { type: 'integer' } }, ['query']) },
  { name: 'calc_macros', description: 'Calcula kcal e macros de uma lista de alimentos (chave + gramas). É a ÚNICA fonte de números.', input_schema: obj({ items: itemsSchema }, ['items']) },
  { name: 'propose_meal_option', description: 'PROPÕE uma opção de refeição (nova, ou substituindo os itens de uma existente). Não altera o plano: o usuário aprova ou rejeita. Os totais são calculados pelo app.', input_schema: obj({ meal_id: { type: 'string' }, option_id: { type: 'string', description: 'Omitir para criar uma opção nova' }, label: { type: 'string' }, items: itemsSchema, reason: { type: 'string', description: 'Por que esta proposta, em 1 a 2 frases' }, make_default: { type: 'boolean' } }, ['meal_id', 'label', 'items', 'reason']) },
  { name: 'propose_substitution', description: 'PROPÕE trocar um item por outro alimento equivalente. A quantidade é calculada pelo app (lista prescrita ou equivalência de macro). Não altera o plano.', input_schema: obj({ meal_id: { type: 'string' }, option_id: { type: 'string' }, item_id: { type: 'string' }, food_key: { type: 'string' }, reason: { type: 'string' } }, ['meal_id', 'option_id', 'item_id', 'food_key', 'reason']) },
  { name: 'propose_adjust_items', description: 'PROPÕE mudar só a quantidade (em gramas) de itens específicos do plano, em qualquer refeição ou opção. Use para ajustes dirigidos: baixar só o carboidrato (arroz, pão, massa), subir a proteína, tirar um pouco de gordura. Os ids vêm de get_plan; os totais antes/depois são calculados pelo app (confira com calc_macros ou pelo retorno e, se não ficou como o usuário quer, proponha de novo). Não altera o plano.', input_schema: obj({ reason: { type: 'string' }, changes: { type: 'array', items: obj({ item_id: { type: 'string' }, grams: { type: 'number', description: 'Nova quantidade total em gramas' }, meal_id: { type: 'string', description: 'Só se o item_id se repetir' }, option_id: { type: 'string' } }, ['item_id', 'grams']) } }, ['reason', 'changes']) },
  { name: 'propose_scale_to_target', description: 'PROPÕE escalar todas as quantidades da combinação padrão para bater a meta de kcal (padrão: a meta do perfil). Não altera o plano.', input_schema: obj({ target_kcal: { type: 'number' }, reason: { type: 'string' } }, ['reason']) },
  { name: 'save_preference', description: 'Guarda uma preferência ou restrição do usuário (gosta, não gosta, rotina, objetivo) para lembrar em conversas futuras.', input_schema: obj({ kind: { type: 'string', enum: ['like', 'dislike', 'restriction', 'routine', 'goal', 'note'] }, text: { type: 'string' } }, ['kind', 'text']) },
];

export interface ToolOutput {
  content: string;
  isError: boolean;
}
const ok = (v: unknown): ToolOutput => ({ content: JSON.stringify(v).slice(0, 8000), isError: false });
const fail = (msg: string): ToolOutput => ({ content: JSON.stringify({ erro: msg }), isError: true });

function compactPlan(plan: Plan) {
  const t = dayTotalFor(plan);
  return {
    nome: plan.name,
    totalDoDia_combinacaoPadrao: { kcal: r0(t.kcal), proteinaG: r1(t.proteinG), carboG: r1(t.carbG), gorduraG: r1(t.fatG) },
    refeicoes: plan.meals.map((m) => ({
      id: m.id,
      nome: m.name,
      horario: m.time,
      nota: m.note,
      opcaoPadrao: m.defaultOptionId,
      opcoes: m.options.map((o) => {
        const ot = optionTotals(o);
        return {
          id: o.id,
          rotulo: o.label,
          totais: { kcal: r0(ot.kcal), proteinaG: r1(ot.proteinG), carboG: r1(ot.carbG), gorduraG: r1(ot.fatG) },
          itens: o.items.map((i) => ({ id: i.id, nome: i.name, chave: i.key, quantidade: i.free ? 'à vontade' : `${i.grams} ${i.unit}`, kcal: i.free ? 0 : r0(itemMacros(i).kcal) })),
        };
      }),
    })),
  };
}

async function toPlanItems(items: z.infer<typeof ItemInput>[], ctx: ToolCtx): Promise<{ ok: true; items: PlanItem[] } | { ok: false; error: string }> {
  const out: PlanItem[] = [];
  const missing: string[] = [];
  const incomplete: string[] = [];
  for (const it of items) {
    const f = await ctx.getFood(it.key);
    if (!f) {
      missing.push(it.key);
      continue;
    }
    if (f.per100g.k == null || f.per100g.p == null || f.per100g.c == null || f.per100g.f == null) incomplete.push(f.name);
    out.push({ id: uid('ai'), name: f.name, matchedName: f.name, key: f.key, per100g: f.per100g, grams: it.grams, unit: 'g', qty: null, free: false, alert: null, subs: null });
  }
  if (missing.length) return { ok: false, error: `Alimentos não encontrados na base: ${missing.join(', ')}. Use search_food para achar a chave certa; se não existir, avise o usuário e sugira cadastrar pelo rótulo.` };
  if (incomplete.length) return { ok: false, error: `Estes alimentos não têm todos os valores na base: ${incomplete.join(', ')}. Escolha outro ou peça para cadastrar pelo rótulo.` };
  return { ok: true, items: out };
}

/** Executa uma ferramenta. Entrada inválida volta como erro para o modelo corrigir (retry). */
export async function executeTool(name: string, input: unknown, ctx: ToolCtx): Promise<ToolOutput> {
  if (!(name in schemas)) return fail(`Ferramenta desconhecida: ${name}`);
  const parsed = schemas[name as ToolName].safeParse(input ?? {});
  if (!parsed.success) return fail(`Entrada inválida para ${name}: ${parsed.error.issues.map((i) => `${i.path.join('.') || 'raiz'}: ${i.message}`).join('; ')}`);
  const data = parsed.data as never as Record<string, never>;

  try {
    switch (name as ToolName) {
      case 'ask_user': {
        const d = data as unknown as z.infer<typeof schemas.ask_user>;
        ctx.question = { text: d.question, header: d.header, multiSelect: !!d.multi_select, options: (d.options ?? []).slice(0, 6) };
        return ok({ pergunta_enviada: true, instrucao: 'A pergunta foi mostrada ao usuário. Encerre agora sua resposta e espere ele responder.' });
      }
      case 'propose_new_plan': {
        const d = data as unknown as z.infer<typeof schemas.propose_new_plan>;
        const prof = (await ctx.getProfileSummary()) as { targets?: { kcal: number; proteinG: number; carbG: number; fatG: number } } | null;
        const targets = prof?.targets;
        if (!targets) return fail('Sem metas: o usuário precisa preencher o perfil (Perfil) antes de montar a dieta.');
        const draft = [];
        for (const m of d.meals) {
          const options = [];
          for (const o of m.options) {
            const items = await toPlanItems(o.items, ctx);
            if (!items.ok) return fail(`${m.name} / ${o.label}: ${items.error}`);
            options.push({ label: o.label, items: items.items });
          }
          draft.push({ name: m.name, time: m.time, note: m.note ?? null, options });
        }
        let plan = planFromDraft(d.plan_name ?? 'Meu plano', draft);
        const rawKcal = dayTotalFor(plan).kcal;
        if (rawKcal <= 0) return fail('As quantidades escolhidas somam 0 kcal. Confira as chaves e as gramas.');
        let factor = 1;
        if (d.fit_to_target !== false) {
          const fit = fitToKcal(plan, targets.kcal);
          factor = fit.factor;
          if (factor < 0.6 || factor > 1.6) {
            return fail(`Suas quantidades iniciais somam ${r0(rawKcal)} kcal e a meta é ${targets.kcal} kcal: o ajuste automático exigiria multiplicar tudo por ${r1(factor)}x, o que distorce o plano. Refaça as quantidades perto da meta (${targets.kcal} kcal/dia) e chame de novo.`);
          }
          plan = fit.plan;
        }
        const bal = balanceOptions(plan);
        plan = bal.plan;
        const day = dayTotalFor(plan);
        const diff = (a: number, b: number) => r0(a - b);
        const warnings: string[] = [];
        if (day.proteinG < targets.proteinG * 0.9) warnings.push(`Proteína do dia (${r0(day.proteinG)} g) está abaixo da meta (${targets.proteinG} g): aumente fontes de proteína e chame de novo.`);
        if (day.fatG > targets.fatG * 1.3) warnings.push(`Gordura do dia (${r0(day.fatG)} g) está bem acima da meta (${targets.fatG} g).`);
        const bigAdjust = bal.factors.filter((f) => f.factor < 0.6 || f.factor > 1.6).length;
        if (bigAdjust) warnings.push(`${bigAdjust} opção(ões) alternativa(s) precisaram de ajuste grande (mais de 40%) para igualar a opção padrão da refeição: troque por alimentos mais parecidos em calorias.`);
        const result = {
          metas: targets,
          totalDoDia: { kcal: r0(day.kcal), proteinaG: r0(day.proteinG), carboG: r0(day.carbG), gorduraG: r0(day.fatG) },
          diferencaParaMeta: { kcal: diff(day.kcal, targets.kcal), proteinaG: diff(day.proteinG, targets.proteinG), carboG: diff(day.carbG, targets.carbG), gorduraG: diff(day.fatG, targets.fatG) },
          fatorDeAjuste: r1(factor * 100) / 100,
          refeicoes: plan.meals.map((m) => {
            const t = optionTotals(defaultOption(m));
            return { nome: m.name, horario: m.time, opcoes: m.options.length, kcalOpcaoPadrao: r0(t.kcal), proteinaG: r0(t.proteinG) };
          }),
          avisos: warnings,
        };
        if (d.preview_only) return ok({ ...result, status: 'simulação: nada foi criado. Ajuste se houver avisos; senão chame de novo sem preview_only.' });
        // Uma única proposta de plano por vez no turno: a anterior (ainda pendente) é descartada.
        for (const id of ctx.created.splice(0)) {
          const old = await db.proposals.get(id);
          if (old?.payload.kind === 'plan') await rejectProposal(id);
          else ctx.created.push(id);
        }
        const prop = await ctx.makeProposal((await ctx.getPlan()) ?? null, {
          title: `Plano novo: ${plan.name} (${r0(day.kcal)} kcal)`,
          reason: d.reason,
          payload: { kind: 'plan', plan },
        });
        ctx.created.push(prop.id);
        return ok({ ...result, proposta: prop.id, status: 'pendente (o usuário precisa aprovar; o plano atual, se houver, fica guardado para desfazer)' });
      }
      case 'get_profile': {
        const p = await ctx.getProfileSummary();
        if (!p) return fail('O usuário ainda não preencheu o perfil. Peça para preencher em Perfil.');
        const prefs = await ctx.getPreferences();
        return ok({ ...p, restricoes: await ctx.restrictions(), preferencias: prefs.map((x) => ({ tipo: x.kind, texto: x.text })) });
      }
      case 'get_plan': {
        const plan = await ctx.getPlan();
        return plan ? ok(compactPlan(plan)) : fail('Não há plano ativo ainda. Se o usuário quer montar a dieta, conduza a consulta (ask_user) e depois use propose_new_plan.');
      }
      case 'search_food': {
        const d = data as unknown as { query: string; limit?: number };
        const found = await ctx.searchFoods(d.query, d.limit ?? 6);
        return ok({
          resultados: found.map((f) => ({ chave: f.key, nome: f.name, por100g: { kcal: f.per100g.k, proteinaG: f.per100g.p, carboG: f.per100g.c, gorduraG: f.per100g.f }, completo: [f.per100g.k, f.per100g.p, f.per100g.c, f.per100g.f].every((v) => v != null) })),
          aviso: found.length ? undefined : 'Nada encontrado na base. Não invente valores: avise o usuário e sugira cadastrar pelo rótulo.',
        });
      }
      case 'calc_macros': {
        const d = data as unknown as { items: z.infer<typeof ItemInput>[] };
        const lines: unknown[] = [];
        let k = 0, p = 0, c = 0, f = 0;
        const missing: string[] = [];
        for (const it of d.items) {
          const food = await ctx.getFood(it.key);
          if (!food) {
            missing.push(it.key);
            continue;
          }
          const m = macrosFor(food.per100g, it.grams);
          k += m.kcal; p += m.proteinG; c += m.carbG; f += m.fatG;
          lines.push({ nome: food.name, gramas: it.grams, kcal: r0(m.kcal), proteinaG: r1(m.proteinG), carboG: r1(m.carbG), gorduraG: r1(m.fatG), semDado: m.missing });
        }
        return ok({ itens: lines, total: { kcal: r0(k), proteinaG: r1(p), carboG: r1(c), gorduraG: r1(f) }, naoEncontrados: missing });
      }
      case 'propose_meal_option': {
        const d = data as unknown as z.infer<typeof schemas.propose_meal_option>;
        const plan = await ctx.getPlan();
        if (!plan) return fail('Não há plano ativo para propor mudanças.');
        const meal = plan.meals.find((m) => m.id === d.meal_id);
        if (!meal) return fail(`Refeição não encontrada: ${d.meal_id}. Ids válidos: ${plan.meals.map((m) => m.id).join(', ')}`);
        if (d.option_id && !meal.options.some((o) => o.id === d.option_id)) return fail(`Opção não encontrada: ${d.option_id}.`);
        const items = await toPlanItems(d.items, ctx);
        if (!items.ok) return fail(items.error);
        const prop = await ctx.makeProposal(plan, {
          title: `${d.option_id ? 'Alterar' : 'Nova opção em'} ${meal.name}: ${d.label}`,
          reason: d.reason,
          payload: { kind: 'option', mealId: meal.id, optionId: d.option_id ?? null, label: d.label, items: items.items, makeDefault: !!d.make_default },
        });
        ctx.created.push(prop.id);
        return ok({ proposta: prop.id, status: 'pendente (o usuário precisa aprovar)', totaisDaOpcao: prop.partAfter, totaisDoDiaAntes: prop.dayBefore, totaisDoDiaDepois: prop.dayAfter });
      }
      case 'propose_substitution': {
        const d = data as unknown as z.infer<typeof schemas.propose_substitution>;
        const plan = await ctx.getPlan();
        if (!plan) return fail('Não há plano ativo para propor mudanças.');
        const meal = plan.meals.find((m) => m.id === d.meal_id);
        const item = meal?.options.find((o) => o.id === d.option_id)?.items.find((i) => i.id === d.item_id);
        if (!meal || !item) return fail('Refeição, opção ou item não encontrado. Use get_plan para ver os ids.');
        if (item.free || item.grams == null) return fail('Item "à vontade" não tem quantidade para substituir.');
        const sw: Swappable = item;
        const { pool, categoryOf } = await ctx.calcPool();
        const restrictions = await ctx.restrictions();
        const prescribed = prescribedOptions(sw);
        const calculated = calculatedOptions(sw, groupOfItem(sw, categoryOf), pool, { restrictions, limit: 400 });
        const merged = mergeOptions(prescribed, calculated);
        const pick: SwapOption | undefined = [...merged.prescribed, ...merged.calculated].find((o) => o.key === d.food_key && !o.unresolved);
        if (!pick) return fail('Esse alimento não é uma equivalência válida para este item (outro grupo, sem valores ou fora da base). Use search_food e escolha um alimento do mesmo grupo.');
        const swapped = applySwap(sw, pick);
        const prop = await ctx.makeProposal(plan, {
          title: `Trocar ${item.name} por ${pick.name}`,
          reason: d.reason,
          payload: { kind: 'substitution', mealId: meal.id, optionId: d.option_id, itemId: item.id, swapped: { name: swapped.name, key: swapped.key, per100g: swapped.per100g, grams: swapped.grams as number, unit: swapped.unit, qty: swapped.qty, subs: swapped.subs ?? null } },
        });
        ctx.created.push(prop.id);
        return ok({ proposta: prop.id, status: 'pendente (o usuário precisa aprovar)', origem: pick.source === 'prescribed' ? 'lista prescrita' : 'calculada pelo app', gramas: pick.grams, antes: prop.partBefore, depois: prop.partAfter, totaisDoDiaDepois: prop.dayAfter });
      }
      case 'propose_adjust_items': {
        const d = data as unknown as z.infer<typeof schemas.propose_adjust_items>;
        const plan = await ctx.getPlan();
        if (!plan) return fail('Não há plano ativo para propor mudanças.');
        const changes: { mealId: string; optionId: string; itemId: string; grams: number }[] = [];
        for (const c of d.changes) {
          const hits = plan.meals.flatMap((m) => m.options.flatMap((o) => o.items.filter((i) => i.id === c.item_id && (!c.meal_id || m.id === c.meal_id) && (!c.option_id || o.id === c.option_id)).map((i) => ({ m, o, i }))));
          if (!hits.length) return fail(`Item não encontrado: ${c.item_id}. Use get_plan para ver os ids.`);
          if (hits.length > 1) return fail(`O item ${c.item_id} aparece mais de uma vez: informe meal_id e option_id.`);
          const { m, o, i } = hits[0];
          if (i.free || i.grams == null) return fail(`"${i.name}" é "à vontade" e não tem quantidade.`);
          changes.push({ mealId: m.id, optionId: o.id, itemId: i.id, grams: c.grams });
        }
        const prop = await ctx.makeProposal(plan, { title: `Ajustar ${changes.length} ${changes.length === 1 ? 'quantidade' : 'quantidades'}`, reason: d.reason, payload: { kind: 'adjust', changes } });
        ctx.created.push(prop.id);
        return ok({ proposta: prop.id, status: 'pendente (o usuário precisa aprovar)', totaisDoDiaAntes: prop.dayBefore, totaisDoDiaDepois: prop.dayAfter });
      }
      case 'propose_scale_to_target': {
        const d = data as unknown as z.infer<typeof schemas.propose_scale_to_target>;
        const plan = await ctx.getPlan();
        if (!plan) return fail('Não há plano ativo para propor mudanças.');
        let target = d.target_kcal;
        if (target == null) {
          const prof = (await ctx.getProfileSummary()) as { targets?: { kcal: number } } | null;
          target = prof?.targets?.kcal;
        }
        if (!target) return fail('Sem meta de kcal: informe target_kcal ou peça para preencher o perfil.');
        const prop = await ctx.makeProposal(plan, { title: `Ajustar quantidades para ${r0(target)} kcal`, reason: d.reason, payload: { kind: 'scale', targetKcal: target } });
        ctx.created.push(prop.id);
        return ok({ proposta: prop.id, status: 'pendente (o usuário precisa aprovar)', totaisDoDiaAntes: prop.dayBefore, totaisDoDiaDepois: prop.dayAfter });
      }
      case 'save_preference': {
        const d = data as unknown as z.infer<typeof schemas.save_preference>;
        const r = await ctx.savePreference({ kind: d.kind, text: d.text });
        return ok({ salvo: r.saved });
      }
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : 'Falha ao executar a ferramenta.');
  }
  return fail('Ferramenta não tratada.');
}

export { defaultOption };
