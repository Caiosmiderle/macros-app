import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { getActivePlan, savePlan } from '../db/planRepo';
import { setSetting } from '../db/settings';
import type { Plan } from '../db/schemas';
import { SCHEMA_VERSION } from '../db/schemas';
import { buildBackup, parseBackup, restoreBackup } from '../db/backup';
import { dayTotalFor } from '../plan/totals';
import { buildSystem, KEEP_AFTER_SUMMARY, MAX_TOOL_ROUNDS, MAX_VERBATIM, planContext, sendMessage, toApiMessages } from './agent';
import { AiError, API_URL, callClaude, friendlyError, type ApiBody } from './client';
import { approveProposal, rejectProposal, undoProposal } from './proposals';
import { executeTool, makeAppToolCtx, TOOL_DEFS } from './tools';

const KEY = 'sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ-1234';
const per = (k: number, p: number, f: number, c: number) => ({ k, p, f, c, fi: null, na: null });

const plan: Plan = {
  name: 'Plano de teste', prescribedOn: null, createdAt: '2026-12-01T00:00:00Z',
  meals: [
    { id: 'almoco', name: 'Almoço', time: '12:00', note: null, defaultOptionId: 'a1', rules: [], options: [{
      id: 'a1', label: 'Única', pdf: null, items: [
        { id: 'arroz', name: 'Arroz', matchedName: 'Arroz, tipo 1, cozido', key: 'taco:3', per100g: per(128, 2.5, 0.2, 28.1), grams: 175, unit: 'g', qty: '7 colheres', free: false, alert: null,
          subs: { baseGrams: 175, alternatives: [{ name: 'Batata inglesa cozida', matchedName: 'Batata, inglesa, cozida', key: 'taco:91', per100g: per(52, 1.2, 0, 11.9), grams: 350, unit: 'g', qty: null }] } },
        { id: 'frango', name: 'Frango', matchedName: 'Frango, peito, sem pele, cozido', key: 'taco:408', per100g: per(163, 31.5, 3.2, 0), grams: 150, unit: 'g', qty: null, free: false, alert: null, subs: null },
      ] }] },
    { id: 'ceia', name: 'Ceia', time: '22:00', note: null, defaultOptionId: 'c1', rules: [], options: [{ id: 'c1', label: 'Opção 1', pdf: null, items: [{ id: 'pao', name: 'Pão', matchedName: 'Pão, trigo, francês', key: 'taco:53', per100g: per(300, 8, 3.1, 58.6), grams: 50, unit: 'g', qty: null, free: false, alert: null, subs: null }] }] },
  ],
};

interface Call { url: string; headers: Record<string, string>; body: ApiBody & { model: string } }
function mockApi(script: (n: number, body: Call['body']) => unknown | { status: number; error: string }) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    calls.push({ url, headers: init.headers as Record<string, string>, body });
    const r = script(calls.length, body) as { status?: number; error?: string };
    if (r && typeof r === 'object' && 'status' in r && r.status) return { ok: false, status: r.status, json: async () => ({ error: { message: r.error } }) } as Response;
    return { ok: true, status: 200, json: async () => r } as Response;
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}
const text = (t: string) => ({ content: [{ type: 'text', text: t }], stop_reason: 'end_turn' });
const tool = (id: string, name: string, input: unknown, pre = '') => ({ content: [...(pre ? [{ type: 'text', text: pre }] : []), { type: 'tool_use', id, name, input }], stop_reason: 'tool_use' });

async function deps(fetchImpl: typeof fetch, extra: Partial<Parameters<typeof sendMessage>[1]> = {}) {
  return { apiKey: KEY, model: 'claude-haiku-5-5', maxTokens: 1024, ctx: await makeAppToolCtx(), fetchImpl, today: '2026-12-02', ...extra };
}

beforeEach(async () => {
  for (const t of db.tables) await t.clear();
  await db.profile.put({ id: 'me', sex: 'M', age: 30, heightCm: 180, weightKg: 80, baseFactor: 1.2, trainingDiscount: 0.75, trainingWindowDays: 28, weeklyPacePct: 0.6, proteinPerKg: 2, fatFloorPerKg: 0.8, currentDietKcal: null, updatedAt: '2026-12-01T00:00:00Z' });
  await savePlan(plan);
});

describe('cliente da API', () => {
  it('manda os cabeçalhos certos e a chave só no x-api-key', async () => {
    const { fetchImpl, calls } = mockApi(() => text('oi'));
    await callClaude({ apiKey: KEY, model: 'm', body: { max_tokens: 100, messages: [{ role: 'user', content: 'oi' }] }, fetchImpl });
    expect(calls[0].url).toBe(API_URL);
    expect(calls[0].headers['x-api-key']).toBe(KEY);
    expect(calls[0].headers['anthropic-dangerous-direct-browser-access']).toBe('true');
    expect(calls[0].headers['anthropic-version']).toBe('2023-06-01');
    expect(JSON.stringify(calls[0].body)).not.toContain(KEY);
    expect(calls[0].body.max_tokens).toBe(100);
  });
  it('sem chave não faz requisição', async () => {
    const { fetchImpl, calls } = mockApi(() => text('x'));
    await expect(callClaude({ apiKey: null, model: 'm', body: { max_tokens: 10, messages: [] }, fetchImpl })).rejects.toMatchObject({ kind: 'no-key' });
    expect(calls).toHaveLength(0);
  });
  it('mapeia erros sem vazar a chave', async () => {
    for (const [status, kind] of [[401, 'auth'], [429, 'rate'], [500, 'server']] as const) {
      const { fetchImpl } = mockApi(() => ({ status, error: 'x' }));
      const e = await callClaude({ apiKey: KEY, model: 'm', body: { max_tokens: 10, messages: [] }, fetchImpl }).catch((x) => x);
      expect(e).toBeInstanceOf(AiError);
      expect(e.kind).toBe(kind);
      expect(friendlyError(e)).not.toContain(KEY);
    }
    const credit = mockApi(() => ({ status: 400, error: 'Your credit balance is too low' }));
    expect((await callClaude({ apiKey: KEY, model: 'm', body: { max_tokens: 10, messages: [] }, fetchImpl: credit.fetchImpl }).catch((x) => x)).kind).toBe('credit');
  });
  it('falha de rede e cancelamento', async () => {
    const net = (async () => { throw new TypeError('fail'); }) as unknown as typeof fetch;
    expect((await callClaude({ apiKey: KEY, model: 'm', body: { max_tokens: 10, messages: [] }, fetchImpl: net }).catch((x) => x)).kind).toBe('network');
    const abort = (async () => { throw Object.assign(new Error('a'), { name: 'AbortError' }); }) as unknown as typeof fetch;
    expect((await callClaude({ apiKey: KEY, model: 'm', body: { max_tokens: 10, messages: [] }, fetchImpl: abort }).catch((x) => x)).kind).toBe('aborted');
  });
  it('recusa entrada gigante (teto de tokens de entrada)', async () => {
    const { fetchImpl, calls } = mockApi(() => text('x'));
    const big = 'a'.repeat(300_000);
    await expect(callClaude({ apiKey: KEY, model: 'm', body: { max_tokens: 10, messages: [{ role: 'user', content: big }] }, fetchImpl })).rejects.toMatchObject({ kind: 'too-big' });
    expect(calls).toHaveLength(0);
  });
});

describe('conversa', () => {
  it('resposta simples: grava as duas mensagens, envia ferramentas e o teto de tokens', async () => {
    const { fetchImpl, calls } = mockApi(() => text('Oi! Você treina em que horário?'));
    const r = await sendMessage('Quero ajustar minha dieta', await deps(fetchImpl, { maxTokens: 700 }));
    expect(r.text).toContain('treina');
    expect((await db.chatMessages.toArray()).map((m) => m.role)).toEqual(['user', 'assistant']);
    expect(calls[0].body.max_tokens).toBe(700);
    expect(calls[0].body.tools!.map((t) => t.name)).toEqual(TOOL_DEFS.map((t) => t.name));
    expect(calls[0].body.messages[0].role).toBe('user');
    expect(calls[0].body.system).toMatch(/UMA coisa por vez/);
    expect(calls[0].body.system).toMatch(/NUNCA ALTERA O PLANO/);
  });
  it('laço de ferramentas: lê o perfil e usa o resultado na resposta', async () => {
    const { fetchImpl, calls } = mockApi((n) => (n === 1 ? tool('t1', 'get_profile', {}) : text('Sua meta é alta o bastante.')));
    const r = await sendMessage('Qual minha meta?', await deps(fetchImpl));
    expect(r.text).toContain('meta');
    const second = calls[1].body.messages;
    const last = second[second.length - 1].content as { type: string; tool_use_id: string; content: string }[];
    expect(last[0].type).toBe('tool_result');
    expect(last[0].tool_use_id).toBe('t1');
    const data = JSON.parse(last[0].content);
    expect(data.targets.kcal).toBeGreaterThan(1000);
    expect(data.sex).toBe('M');
    expect(JSON.stringify(data)).not.toMatch(/email|nome/i);
  });
  it('entrada inválida volta como erro para o modelo tentar de novo (retry)', async () => {
    const { fetchImpl, calls } = mockApi((n) => (n === 1 ? tool('t1', 'search_food', { query: 'a' }) : n === 2 ? tool('t2', 'search_food', { query: 'arroz cozido' }) : text('Achei.')));
    await sendMessage('busca', await deps(fetchImpl));
    expect(calls).toHaveLength(3);
    const firstResult = (calls[1].body.messages.at(-1)!.content as { is_error?: boolean; content: string }[])[0];
    expect(firstResult.is_error).toBe(true);
    expect(firstResult.content).toMatch(/Entrada inválida/);
    const secondResult = (calls[2].body.messages.at(-1)!.content as { is_error?: boolean }[])[0];
    expect(secondResult.is_error).toBeUndefined();
  });
  it('ferramenta desconhecida não quebra', async () => {
    const out = await executeTool('apagar_tudo', {}, await makeAppToolCtx());
    expect(out.isError).toBe(true);
  });
  it('limite de rodadas de ferramenta: não fica em laço infinito', async () => {
    const { fetchImpl, calls } = mockApi(() => tool('t', 'get_plan', {}));
    const r = await sendMessage('x', await deps(fetchImpl));
    expect(calls.length).toBe(MAX_TOOL_ROUNDS);
    expect(r.text).toMatch(/Não consegui/);
  });
  it('erro da API propaga e a mensagem do usuário continua salva', async () => {
    const { fetchImpl } = mockApi(() => ({ status: 401, error: 'invalid' }));
    await expect(sendMessage('oi', await deps(fetchImpl))).rejects.toMatchObject({ kind: 'auth' });
    expect(await db.chatMessages.count()).toBe(1);
  });
});

describe('propostas: o agente NUNCA altera o plano direto', () => {
  const propose = { meal_id: 'ceia', label: 'Ovos e pão', reason: 'Mais proteína à noite.', items: [{ key: 'taco:488', grams: 100 }, { key: 'taco:53', grams: 50 }] };

  it('propor cria uma proposta pendente com totais do app; o plano fica intacto', async () => {
    const before = JSON.stringify(await getActivePlan());
    const { fetchImpl } = mockApi((n) => (n === 1 ? tool('t1', 'propose_meal_option', propose, 'Vou propor.') : text('Montei uma proposta; você decide.')));
    const r = await sendMessage('Quero mais proteína na ceia', await deps(fetchImpl));
    expect(r.proposalIds).toHaveLength(1);
    const p = (await db.proposals.get(r.proposalIds[0]))!;
    expect(p.status).toBe('pending');
    expect(p.partAfter!.kcal).toBeCloseTo(146 + 150, 0); // ovo cozido 100 g + pão 50 g (TACO)
    expect(p.dayAfter.kcal).toBe(p.dayBefore.kcal); // opção nova e não é padrão: o dia não muda
    expect(JSON.stringify(await getActivePlan())).toBe(before);
    expect((await db.chatMessages.toArray()).at(-1)!.proposalIds).toEqual([p.id]);
  });
  it('aprovar aplica ao plano (nova opção); desfazer restaura; rejeitar não muda nada', async () => {
    const { fetchImpl } = mockApi((n) => (n === 1 ? tool('t1', 'propose_meal_option', { ...propose, make_default: true }) : text('ok')));
    const r = await sendMessage('x', await deps(fetchImpl));
    const id = r.proposalIds[0];
    const base = dayTotalFor((await getActivePlan())!).kcal;
    expect(await approveProposal(id)).toEqual({ ok: true });
    const after = (await getActivePlan())!;
    expect(after.meals.find((m) => m.id === 'ceia')!.options).toHaveLength(2);
    expect(dayTotalFor(after).kcal).not.toBe(base);
    expect((await db.proposals.get(id))!.status).toBe('approved');
    expect(await approveProposal(id)).toMatchObject({ ok: false }); // não aprova duas vezes
    expect(await undoProposal(id)).toBe(true);
    expect(dayTotalFor((await getActivePlan())!).kcal).toBeCloseTo(base, 5);
    expect((await db.proposals.get(id))!.status).toBe('undone');

    const { fetchImpl: f2 } = mockApi((n) => (n === 1 ? tool('t2', 'propose_meal_option', propose) : text('ok')));
    const r2 = await sendMessage('y', await deps(f2));
    await rejectProposal(r2.proposalIds[0]);
    expect((await db.proposals.get(r2.proposalIds[0]))!.status).toBe('rejected');
    expect((await getActivePlan())!.meals.find((m) => m.id === 'ceia')!.options).toHaveLength(1);
  });
  it('alimento fora da base: erro para o modelo, nenhuma proposta, nada de valor chutado', async () => {
    const { fetchImpl, calls } = mockApi((n) => (n === 1 ? tool('t1', 'propose_meal_option', { ...propose, items: [{ key: 'taco:99999', grams: 50 }] }) : text('Não achei na base; quer cadastrar pelo rótulo?')));
    const r = await sendMessage('x', await deps(fetchImpl));
    expect(r.proposalIds).toEqual([]);
    expect(await db.proposals.count()).toBe(0);
    const res = (calls[1].body.messages.at(-1)!.content as { content: string; is_error?: boolean }[])[0];
    expect(res.is_error).toBe(true);
    expect(res.content).toMatch(/não encontrados na base/);
  });
  it('alimento com valores incompletos na base é recusado', async () => {
    const out = await executeTool('propose_meal_option', { ...propose, items: [{ key: 'taco:457', grams: 100 }] }, await makeAppToolCtx()); // leite UHT desnatado (sem dado)
    expect(out.isError).toBe(true);
    expect(out.content).toMatch(/valores/);
  });
  it('refeição inexistente lista os ids válidos', async () => {
    const out = await executeTool('propose_meal_option', { ...propose, meal_id: 'xx' }, await makeAppToolCtx());
    expect(out.isError).toBe(true);
    expect(out.content).toContain('almoco');
  });
  it('substituição: usa a lista prescrita (350 g de batata) e calcula pelo app', async () => {
    const ctx = await makeAppToolCtx();
    const out = await executeTool('propose_substitution', { meal_id: 'almoco', option_id: 'a1', item_id: 'arroz', food_key: 'taco:91', reason: 'variar' }, ctx);
    expect(out.isError).toBe(false);
    const j = JSON.parse(out.content);
    expect(j.gramas).toBe(350);
    expect(j.origem).toBe('lista prescrita');
    const id = ctx.created[0];
    await approveProposal(id);
    const item = (await getActivePlan())!.meals[0].options[0].items.find((i) => i.id === 'arroz')!;
    expect(item.key).toBe('taco:91');
    expect(item.grams).toBe(350);
  });
  it('substituição por alimento de outro grupo é recusada', async () => {
    const out = await executeTool('propose_substitution', { meal_id: 'almoco', option_id: 'a1', item_id: 'arroz', food_key: 'taco:408', reason: 'troca' }, await makeAppToolCtx());
    expect(out.isError).toBe(true);
    expect(out.content).toMatch(/equivalência/);
  });
  it('escalar à meta: proposta com antes e depois calculados', async () => {
    const ctx = await makeAppToolCtx();
    const out = JSON.parse((await executeTool('propose_scale_to_target', { target_kcal: 2000, reason: 'ajuste' }, ctx)).content);
    expect(out.totaisDoDiaDepois.kcal).toBeGreaterThan(out.totaisDoDiaAntes.kcal);
    await approveProposal(ctx.created[0]);
    expect(dayTotalFor((await getActivePlan())!).kcal).toBeGreaterThan(1900);
  });
  it('plano que mudou depois da proposta: aprovar avisa em vez de quebrar', async () => {
    const ctx = await makeAppToolCtx();
    await executeTool('propose_substitution', { meal_id: 'almoco', option_id: 'a1', item_id: 'arroz', food_key: 'taco:91', reason: 'troca' }, ctx);
    const p = (await getActivePlan())!;
    const { updatePlan } = await import('../db/planRepo');
    await updatePlan({ ...p, meals: p.meals.map((m) => (m.id === 'almoco' ? { ...m, options: [{ ...m.options[0], items: m.options[0].items.filter((i) => i.id !== 'arroz') }] } : m)) });
    const r = await approveProposal(ctx.created[0]);
    expect(r).toMatchObject({ ok: false });
  });
});

describe('ferramentas de leitura e preferências', () => {
  it('calc_macros usa os valores da base e sinaliza o que falta', async () => {
    const out = JSON.parse((await executeTool('calc_macros', { items: [{ key: 'taco:3', grams: 175 }, { key: 'taco:99999', grams: 10 }] }, await makeAppToolCtx())).content);
    expect(out.total.kcal).toBe(224);
    expect(out.naoEncontrados).toEqual(['taco:99999']);
  });
  it('get_plan devolve totais calculados; sem plano devolve erro útil', async () => {
    const ok = JSON.parse((await executeTool('get_plan', {}, await makeAppToolCtx())).content);
    expect(ok.refeicoes).toHaveLength(2);
    expect(ok.totalDoDia_combinacaoPadrao.kcal).toBeGreaterThan(0);
    await db.plans.clear();
    await setSetting('activePlanId', null);
    expect((await executeTool('get_plan', {}, await makeAppToolCtx())).isError).toBe(true);
  });
  it('preferência salva e não duplica; entra no prompt do sistema', async () => {
    const ctx = await makeAppToolCtx();
    await executeTool('save_preference', { kind: 'dislike', text: 'Não gosto de fígado' }, ctx);
    const again = JSON.parse((await executeTool('save_preference', { kind: 'dislike', text: 'não gosto de fígado' }, ctx)).content);
    expect(again.salvo).toBe(false);
    expect(await db.preferences.count()).toBe(1);
    expect(buildSystem('', await db.preferences.toArray(), '2026-12-02')).toMatch(/fígado/);
  });
  it('sem perfil, get_profile pede para preencher', async () => {
    await db.profile.clear();
    expect((await executeTool('get_profile', {}, await makeAppToolCtx())).isError).toBe(true);
  });
});

describe('resumo do histórico', () => {
  const msgs = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, role: (i % 2 ? 'assistant' : 'user') as 'user' | 'assistant', text: `m${i + 1}`, createdAt: 'x' }));
  it('até o limite manda tudo; acima disso resume as antigas e mantém as recentes', () => {
    expect(planContext(msgs(MAX_VERBATIM), 0).toSummarize).toBeNull();
    const p = planContext(msgs(MAX_VERBATIM + 4), 0);
    expect(p.toSummarize!.length).toBe(MAX_VERBATIM + 4 - KEEP_AFTER_SUMMARY);
    expect(p.messages.length).toBeLessThanOrEqual(KEEP_AFTER_SUMMARY);
  });
  it('mensagens já resumidas não voltam; mensagens muito longas também disparam o resumo', () => {
    expect(planContext(msgs(20), 14).toSummarize).toBeNull();
    const long = [{ id: 1, role: 'user' as const, text: 'x'.repeat(10_000), createdAt: 'x' }, { id: 2, role: 'assistant' as const, text: 'ok', createdAt: 'x' }, ...msgs(10).map((m) => ({ ...m, id: m.id + 2 }))];
    expect(planContext(long, 0).toSummarize).not.toBeNull();
  });
  it('papéis consecutivos são mesclados e a primeira mensagem é do usuário', () => {
    const r = toApiMessages([{ role: 'assistant', text: 'sobra' }, { role: 'user', text: 'a' }, { role: 'user', text: 'b' }, { role: 'assistant', text: 'c' }]);
    expect(r).toEqual([{ role: 'user', content: 'a\n\nb' }, { role: 'assistant', content: 'c' }]);
  });
  it('conversa longa: chama o resumo, guarda e passa a mandar só o recente + resumo', async () => {
    for (let i = 0; i < 14; i++) await db.chatMessages.add({ role: i % 2 ? 'assistant' : 'user', text: `antiga ${i}`, createdAt: 'x' });
    const { fetchImpl, calls } = mockApi((n) => (n === 1 ? text('Resumo: objetivo emagrecer, treina à noite.') : text('Entendi.')));
    await sendMessage('nova pergunta', await deps(fetchImpl));
    expect(calls[0].body.system).toMatch(/Resuma a conversa/);
    expect(calls[0].body.max_tokens).toBe(350);
    expect(calls[0].body.tools).toBeUndefined();
    expect(calls[1].body.system).toMatch(/Resumo: objetivo emagrecer/);
    expect(calls[1].body.messages.length).toBeLessThanOrEqual(KEEP_AFTER_SUMMARY + 1);
    const { getSetting } = await import('../db/settings');
    expect(await getSetting('chatSummary')).toMatch(/emagrecer/);
    expect(await getSetting('chatSummarizedUpTo')).toBeGreaterThan(0);
  });
  it('se o resumo falhar, segue com as mensagens recentes (não trava)', async () => {
    for (let i = 0; i < 14; i++) await db.chatMessages.add({ role: i % 2 ? 'assistant' : 'user', text: `antiga ${i}`, createdAt: 'x' });
    const { fetchImpl } = mockApi((n) => (n === 1 ? { status: 500, error: 'x' } : text('ok')));
    const r = await sendMessage('oi', await deps(fetchImpl));
    expect(r.text).toBe('ok');
  });
});

describe('backup v5', () => {
  it('guarda chat, propostas e preferências; v4 antigo ainda restaura', async () => {
    const ctx = await makeAppToolCtx();
    await executeTool('save_preference', { kind: 'like', text: 'gosto de banana' }, ctx);
    await executeTool('propose_scale_to_target', { target_kcal: 2000, reason: 'ajuste' }, ctx);
    await db.chatMessages.add({ role: 'user', text: 'oi', createdAt: '2026-12-02T00:00:00Z' });
    const b = await buildBackup();
    expect(b.schemaVersion).toBe(SCHEMA_VERSION);
    const parsed = parseBackup(JSON.stringify(b));
    if (!parsed.ok) throw new Error(parsed.error);
    for (const t of db.tables) await t.clear();
    await restoreBackup(parsed.file);
    expect(await db.proposals.count()).toBe(1);
    expect(await db.preferences.count()).toBe(1);
    expect(await db.chatMessages.count()).toBe(1);
    expect(parseBackup(JSON.stringify({ app: 'macros-app', schemaVersion: 4, exportedAt: 'x', tables: {} })).ok).toBe(true);
  });
});

describe('montar a dieta do zero (consulta)', () => {
  const draft = (extra: Record<string, unknown> = {}) => ({
    plan_name: 'Dieta nova',
    reason: 'Plano com proteína distribuída',
    meals: [
      { name: 'Café', time: '07:00', options: [{ label: 'Pão', items: [{ key: 'taco:53', grams: 100 }] }] },
      { name: 'Almoço', time: '12:30', options: [{ label: 'Frango', items: [{ key: 'taco:3', grams: 300 }, { key: 'taco:408', grams: 250 }] }, { label: 'Frango 2', items: [{ key: 'taco:3', grams: 150 }, { key: 'taco:408', grams: 350 }] }] },
      { name: 'Lanche', time: '16:00', options: [{ label: 'Pão', items: [{ key: 'taco:53', grams: 80 }] }] },
      { name: 'Jantar', time: '20:00', options: [{ label: 'Frango', items: [{ key: 'taco:3', grams: 250 }, { key: 'taco:408', grams: 250 }] }] },
    ],
    ...extra,
  });
  const noPlan = async () => {
    await db.plans.clear();
    await setSetting('activePlanId', null);
  };

  it('ask_user guarda a pergunta e o agente para sem chamar o modelo de novo; opções viram respostas rápidas', async () => {
    const { fetchImpl, calls } = mockApi(() => tool('t1', 'ask_user', { question: 'Que horas você treina?', options: ['Manhã', 'Tarde', 'Noite'] }, 'Vamos começar.'));
    const r = await sendMessage('Montar minha dieta do zero', await deps(fetchImpl));
    expect(calls).toHaveLength(1);
    expect(r.text).toBe('Vamos começar.\n\nQue horas você treina?');
    expect(r.quickReplies).toEqual(['Manhã', 'Tarde', 'Noite']);
    const last = (await db.chatMessages.orderBy('id').toArray()).at(-1)!;
    expect(last.role).toBe('assistant');
    expect(last.ask).toEqual({ header: undefined, multiSelect: false, options: [{ label: 'Manhã' }, { label: 'Tarde' }, { label: 'Noite' }] });
  });

  it('ask_user sem opções é pergunta aberta (sem botões)', async () => {
    const { fetchImpl } = mockApi(() => tool('t1', 'ask_user', { question: 'Quantas refeições você faz por dia?' }));
    const r = await sendMessage('oi', await deps(fetchImpl));
    expect(r.quickReplies).toEqual([]);
    expect((await db.chatMessages.orderBy('id').toArray()).at(-1)!.ask).toBeUndefined();
  });

  it('sem plano ativo: propõe o plano inteiro, escalado para a meta, e nada muda até aprovar', async () => {
    await noPlan();
    const ctx = await makeAppToolCtx();
    const meta = (JSON.parse((await executeTool('get_profile', {}, ctx)).content) as { targets: { kcal: number } }).targets.kcal;
    const out = await executeTool('propose_new_plan', draft(), ctx);
    expect(out.isError).toBe(false);
    const res = JSON.parse(out.content);
    expect(res.proposta).toBeTruthy();
    expect(Math.abs(res.totalDoDia.kcal - meta)).toBeLessThan(meta * 0.03);
    expect(res.refeicoes).toHaveLength(4);
    expect(await getActivePlan()).toBeNull();
    const prop = (await db.proposals.get(res.proposta))!;
    expect(prop.status).toBe('pending');
    expect(prop.payload.kind).toBe('plan');
    expect(prop.dayBefore.kcal).toBe(0);
    // a segunda opção do almoço foi igualada à padrão
    const p = prop.payload.kind === 'plan' ? prop.payload.plan : null;
    const [a, b] = p!.meals[1].options;
    expect(Math.abs(dayTotalFor({ ...p!, meals: [{ ...p!.meals[1], defaultOptionId: a.id }] }).kcal - dayTotalFor({ ...p!, meals: [{ ...p!.meals[1], defaultOptionId: b.id }] }).kcal)).toBeLessThan(25);
  });

  it('aprovar cria e ativa o plano (refeições do diário e kcal da dieta junto); desfazer volta a "sem plano"', async () => {
    await noPlan();
    const ctx = await makeAppToolCtx();
    const { proposta } = JSON.parse((await executeTool('propose_new_plan', draft(), ctx)).content);
    expect(await approveProposal(proposta)).toEqual({ ok: true });
    const active = (await getActivePlan())!;
    expect(active.name).toBe('Dieta nova');
    expect(active.meals.map((m) => m.name)).toEqual(['Café', 'Almoço', 'Lanche', 'Jantar']);
    const { getSetting } = await import('../db/settings');
    expect((await getSetting('meals')).map((m) => m.name)).toEqual(['Café', 'Almoço', 'Lanche', 'Jantar']);
    expect((await db.profile.get('me'))!.currentDietKcal).toBeGreaterThan(0);
    expect(await undoProposal(proposta)).toBe(true);
    expect(await getActivePlan()).toBeNull();
    expect(await db.plans.count()).toBe(0);
    expect((await db.proposals.get(proposta))!.status).toBe('undone');
  });

  it('com plano existente: aprovar troca o ativo e desfazer devolve o anterior', async () => {
    const before = (await getActivePlan())!;
    const ctx = await makeAppToolCtx();
    const { proposta } = JSON.parse((await executeTool('propose_new_plan', draft(), ctx)).content);
    expect(await approveProposal(proposta)).toEqual({ ok: true });
    expect((await getActivePlan())!.name).toBe('Dieta nova');
    expect(await undoProposal(proposta)).toBe(true);
    const back = (await getActivePlan())!;
    expect(back.id).toBe(before.id);
    expect(back.name).toBe('Plano de teste');
    const { getSetting } = await import('../db/settings');
    expect((await getSetting('meals')).map((m) => m.id)).toEqual(['almoco', 'ceia']);
  });

  it('não desfaz se outro plano já tomou o lugar', async () => {
    const ctx = await makeAppToolCtx();
    const { proposta } = JSON.parse((await executeTool('propose_new_plan', draft(), ctx)).content);
    await approveProposal(proposta);
    const { id: _x, ...rest } = plan;
    await savePlan({ ...rest, name: 'Outro' });
    expect(await undoProposal(proposta)).toBe(false);
    expect((await getActivePlan())!.name).toBe('Outro');
  });

  it('preview_only só calcula (não cria proposta); nova proposta no turno descarta a anterior', async () => {
    const ctx = await makeAppToolCtx();
    const pre = await executeTool('propose_new_plan', draft({ preview_only: true }), ctx);
    expect(JSON.parse(pre.content).proposta).toBeUndefined();
    expect(await db.proposals.count()).toBe(0);
    const a = JSON.parse((await executeTool('propose_new_plan', draft(), ctx)).content).proposta;
    const b = JSON.parse((await executeTool('propose_new_plan', draft({ plan_name: 'V2' }), ctx)).content).proposta;
    expect(ctx.created).toEqual([b]);
    expect((await db.proposals.get(a))!.status).toBe('rejected');
    expect((await db.proposals.get(b))!.status).toBe('pending');
  });

  it('recusa quantidades que exigiriam distorcer o plano, alimento inexistente e horário inválido', async () => {
    const ctx = await makeAppToolCtx();
    const small = draft({ meals: [{ name: 'Café', time: '08:00', options: [{ label: 'x', items: [{ key: 'taco:53', grams: 50 }] }] }, { name: 'Almoço', time: '12:00', options: [{ label: 'x', items: [{ key: 'taco:3', grams: 100 }] }] }] });
    const r1 = await executeTool('propose_new_plan', small, ctx);
    expect(r1.isError).toBe(true);
    expect(r1.content).toMatch(/distorce/);
    const r2 = await executeTool('propose_new_plan', draft({ meals: [{ name: 'Café', time: '08:00', options: [{ label: 'x', items: [{ key: 'taco:999999', grams: 50 }] }] }, { name: 'Almoço', time: '12:00', options: [{ label: 'x', items: [{ key: 'taco:3', grams: 100 }] }] }] }), ctx);
    expect(r2.isError).toBe(true);
    expect(r2.content).toMatch(/não encontrados/);
    const r3 = await executeTool('propose_new_plan', draft({ meals: [{ name: 'Café', time: '8h', options: [{ label: 'x', items: [{ key: 'taco:53', grams: 50 }] }] }, { name: 'Almoço', time: '12:00', options: [{ label: 'x', items: [{ key: 'taco:3', grams: 100 }] }] }] }), ctx);
    expect(r3.isError).toBe(true);
    expect(await db.proposals.count()).toBe(0);
  });

  it('sem perfil não monta (precisa das metas); propostas de edição seguem exigindo plano ativo', async () => {
    await db.profile.clear();
    expect((await executeTool('propose_new_plan', draft(), await makeAppToolCtx())).isError).toBe(true);
    await noPlan();
    expect((await executeTool('propose_scale_to_target', { target_kcal: 2000, reason: 'ajuste' }, await makeAppToolCtx())).isError).toBe(true);
  });

  it('a conversa completa: pergunta, depois monta o plano em vários passos (busca → prévia → proposta)', async () => {
    await noPlan();
    const script = [
      tool('a', 'get_profile', {}),
      tool('b', 'search_food', { query: 'arroz' }),
      tool('c', 'propose_new_plan', draft({ preview_only: true })),
      tool('d', 'propose_new_plan', draft()),
      text('Montei uma proposta: aprove ou rejeite no cartão.'),
    ];
    const { fetchImpl, calls } = mockApi((n) => script[n - 1]);
    const r = await sendMessage('Pode montar', await deps(fetchImpl));
    expect(calls).toHaveLength(5);
    expect(r.proposalIds).toHaveLength(1);
    expect(r.text).toMatch(/Montei/);
    expect(await getActivePlan()).toBeNull();
    expect(calls[0].body.tools!.map((t) => t.name)).toEqual(expect.arrayContaining(['ask_user', 'propose_new_plan']));
  });

  it('resposta cortada por limite de tokens avisa em vez de sumir', async () => {
    const { fetchImpl } = mockApi(() => ({ content: [{ type: 'text', text: 'Plano parcial' }], stop_reason: 'max_tokens' }));
    const r = await sendMessage('monta', await deps(fetchImpl));
    expect(r.text).toMatch(/cortada/);
  });
});

describe('ajuste dirigido e resposta vazia', () => {
  it('propose_adjust_items muda só os itens pedidos; aprovar aplica e desfazer volta', async () => {
    const ctx = await makeAppToolCtx();
    const out = await executeTool('propose_adjust_items', { reason: 'baixar carbo', changes: [{ item_id: 'arroz', grams: 100 }, { item_id: 'pao', grams: 30 }] }, ctx);
    expect(out.isError).toBe(false);
    const r = JSON.parse(out.content);
    expect(r.totaisDoDiaDepois.kcal).toBeLessThan(r.totaisDoDiaAntes.kcal);
    expect((await getActivePlan())!.meals[0].options[0].items[0].grams).toBe(175);
    expect(await approveProposal(r.proposta)).toEqual({ ok: true });
    const after = (await getActivePlan())!;
    expect(after.meals[0].options[0].items[0].grams).toBe(100);
    expect(after.meals[0].options[0].items[1].grams).toBe(150);
    expect(after.meals[1].options[0].items[0].grams).toBe(30);
    expect(await undoProposal(r.proposta)).toBe(true);
    expect((await getActivePlan())!.meals[0].options[0].items[0].grams).toBe(175);
  });
  it('item inexistente, "à vontade" ou sem plano voltam como erro', async () => {
    const ctx = await makeAppToolCtx();
    expect((await executeTool('propose_adjust_items', { reason: 'x1', changes: [{ item_id: 'nao-existe', grams: 10 }] }, ctx)).isError).toBe(true);
    await db.plans.clear();
    await setSetting('activePlanId', null);
    expect((await executeTool('propose_adjust_items', { reason: 'x1', changes: [{ item_id: 'arroz', grams: 10 }] }, await makeAppToolCtx())).isError).toBe(true);
  });
  it('resposta final vazia depois de ferramentas: pede de novo em texto, sem ferramentas', async () => {
    const empty = { content: [], stop_reason: 'end_turn' };
    const { fetchImpl, calls } = mockApi((n) => (n === 1 ? tool('a', 'get_plan', {}) : n === 2 ? empty : text('Não existe ferramenta para isso, mas posso ajustar quantidades.')));
    const r = await sendMessage('Melhor abaixar apenas o carbo', await deps(fetchImpl));
    expect(calls).toHaveLength(3);
    expect(calls[2].body.tool_choice).toEqual({ type: 'none' });
    expect(r.text).toMatch(/posso ajustar/);
    const last = calls[2].body.messages.at(-1)!;
    expect(last.role).toBe('user');
    expect(JSON.stringify(last.content)).toMatch(/Responda agora/);
  });
  it('vazia logo na primeira resposta (sem ferramentas) também tenta de novo', async () => {
    const { fetchImpl, calls } = mockApi((n) => (n === 1 ? { content: [], stop_reason: 'end_turn' } : text('Oi! Como posso ajudar?')));
    const r = await sendMessage('oi', await deps(fetchImpl));
    expect(calls).toHaveLength(2);
    expect(r.text).toBe('Oi! Como posso ajudar?');
  });
  it('se criou proposta e a resposta final vem vazia mesmo assim, usa um texto padrão (nunca "não consegui")', async () => {
    const empty = { content: [], stop_reason: 'end_turn' };
    const { fetchImpl } = mockApi((n) => (n === 1 ? tool('a', 'propose_adjust_items', { reason: 'baixar carbo', changes: [{ item_id: 'arroz', grams: 100 }] }) : empty));
    const r = await sendMessage('baixar carbo', await deps(fetchImpl));
    expect(r.proposalIds).toHaveLength(1);
    expect(r.text).toMatch(/Preparei a proposta/);
  });
});

describe('pergunta estruturada (ask_user)', () => {
  it('guarda cabeçalho, descrições e múltipla escolha; aceita opções em texto simples', async () => {
    const ctx = await makeAppToolCtx();
    await executeTool('ask_user', { question: 'O que você não come?', header: 'Restrições', multi_select: true, options: ['Fígado', { label: 'Peixe', description: 'Qualquer tipo' }] }, ctx);
    expect(ctx.question).toEqual({ text: 'O que você não come?', header: 'Restrições', multiSelect: true, options: [{ label: 'Fígado' }, { label: 'Peixe', description: 'Qualquer tipo' }] });
  });
  it('mais de 6 opções é recusado para o modelo corrigir', async () => {
    const out = await executeTool('ask_user', { question: 'Escolha', options: ['1', '2', '3', '4', '5', '6', '7'] }, await makeAppToolCtx());
    expect(out.isError).toBe(true);
  });
});
