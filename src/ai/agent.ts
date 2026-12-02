import { addMessage } from '../db/chatRepo';
import { db } from '../db/db';
import type { ChatMessage, Preference } from '../db/schemas';
import { getSetting, setSetting } from '../db/settings';
import { AiError, callClaude, type ApiMessage, type ContentBlock, type ToolResultBlock, type ToolUseBlock } from './client';
import { SYSTEM_PROMPT, SUMMARY_PROMPT } from './system';
import { executeTool, TOOL_DEFS, type ToolCtx } from './tools';

export const MAX_VERBATIM = 12; // acima disto, as mensagens antigas viram resumo
export const KEEP_AFTER_SUMMARY = 6;
export const MAX_VERBATIM_CHARS = 9000;
export const MAX_TOOL_ROUNDS = 10;

export interface ContextPlan {
  /** Mensagens a mandar à IA (começam por "user", alternam papéis). */
  messages: ApiMessage[];
  /** Mensagens antigas que devem ser resumidas antes (null = nada a resumir). */
  toSummarize: ChatMessage[] | null;
}

/** Mescla papéis consecutivos iguais e garante que a primeira mensagem seja do usuário. */
export function toApiMessages(msgs: Pick<ChatMessage, 'role' | 'text'>[]): ApiMessage[] {
  const out: ApiMessage[] = [];
  for (const m of msgs) {
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content = `${last.content as string}\n\n${m.text}`;
    else out.push({ role: m.role, content: m.text });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

/**
 * Em vez de reenviar o histórico inteiro, manda só as mensagens recentes; as antigas viram um resumo
 * (guardado em chatSummary). O resumo só é refeito quando passa de MAX_VERBATIM mensagens ou MAX_VERBATIM_CHARS.
 */
export function planContext(all: ChatMessage[], summarizedUpTo: number): ContextPlan {
  const pending = all.filter((m) => (m.id ?? 0) > summarizedUpTo);
  const chars = pending.reduce((s, m) => s + m.text.length, 0);
  if (pending.length > MAX_VERBATIM || chars > MAX_VERBATIM_CHARS) {
    const cut = Math.max(0, pending.length - KEEP_AFTER_SUMMARY);
    return { messages: toApiMessages(pending.slice(cut)), toSummarize: pending.slice(0, cut) };
  }
  return { messages: toApiMessages(pending), toSummarize: null };
}

export function buildSystem(summary: string, prefs: Preference[], today: string): string {
  const parts = [SYSTEM_PROMPT, `Data de hoje: ${today}.`];
  if (prefs.length) parts.push(`Preferências já conhecidas do usuário:\n${prefs.slice(-25).map((p) => `- (${p.kind}) ${p.text}`).join('\n')}`);
  if (summary) parts.push(`Resumo da conversa anterior (já resumida para economizar contexto):\n${summary}`);
  return parts.join('\n\n');
}

export interface AgentDeps {
  apiKey: string | null;
  model: string;
  maxTokens: number;
  ctx: ToolCtx;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  today?: string;
}

async function summarize(old: ChatMessage[], previous: string, deps: AgentDeps): Promise<string | null> {
  try {
    const text = old.map((m) => `${m.role === 'user' ? 'Usuário' : 'Nutricionista'}: ${m.text}`).join('\n');
    const res = await callClaude({
      apiKey: deps.apiKey,
      model: deps.model,
      fetchImpl: deps.fetchImpl,
      signal: deps.signal,
      body: {
        max_tokens: 350,
        system: SUMMARY_PROMPT,
        messages: [{ role: 'user', content: `${previous ? `Resumo anterior:\n${previous}\n\n` : ''}Conversa a resumir:\n${text}`.slice(0, 20000) }],
      },
    });
    const out = res.content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join('\n').trim();
    return out || null;
  } catch {
    return null; // sem resumo, o contexto recente continua valendo
  }
}

export interface TurnResult {
  text: string;
  proposalIds: string[];
  quickReplies: string[];
}

/** Uma rodada: grava a mensagem do usuário, conversa com a IA (laço de ferramentas) e grava a resposta. */
export async function sendMessage(userText: string, deps: AgentDeps): Promise<TurnResult> {
  await addMessage({ role: 'user', text: userText.slice(0, 4000) });

  let summary = await getSetting('chatSummary');
  let upTo = await getSetting('chatSummarizedUpTo');
  const all = await db.chatMessages.orderBy('id').toArray();
  let plan = planContext(all, upTo);
  if (plan.toSummarize?.length) {
    const s = await summarize(plan.toSummarize, summary, deps);
    if (s) {
      summary = s;
      upTo = plan.toSummarize[plan.toSummarize.length - 1].id ?? upTo;
      await setSetting('chatSummary', s);
      await setSetting('chatSummarizedUpTo', upTo);
      plan = planContext(all, upTo);
    } else {
      plan = { messages: toApiMessages(all.slice(-MAX_VERBATIM)), toSummarize: null };
    }
  }

  const prefs = await deps.ctx.getPreferences();
  const system = buildSystem(summary, prefs, deps.today ?? new Date().toISOString().slice(0, 10));
  const messages: ApiMessage[] = [...plan.messages];
  deps.ctx.created.length = 0;
  deps.ctx.question = null;
  let finalText = '';

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const res = await callClaude({
      apiKey: deps.apiKey,
      model: deps.model,
      fetchImpl: deps.fetchImpl,
      signal: deps.signal,
      body: { max_tokens: deps.maxTokens, system, messages, tools: TOOL_DEFS, tool_choice: { type: 'auto' } },
    });
    const texts = res.content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text);
    const uses = res.content.filter((b): b is ToolUseBlock => b.type === 'tool_use');
    if (texts.length) finalText = texts.join('\n').trim();
    if (res.stop_reason === 'max_tokens' && uses.length === 0) {
      finalText = `${finalText}${finalText ? '\n\n' : ''}(A resposta foi cortada por ficar longa demais. Peça para continuar.)`;
      break;
    }
    if (res.stop_reason !== 'tool_use' || uses.length === 0) break;

    messages.push({ role: 'assistant', content: res.content as ContentBlock[] });
    const results: ToolResultBlock[] = [];
    for (const u of uses) {
      const out = await executeTool(u.name, u.input, deps.ctx);
      results.push({ type: 'tool_result', tool_use_id: u.id, content: out.content, ...(out.isError ? { is_error: true } : {}) });
    }
    messages.push({ role: 'user', content: results });
    if (deps.ctx.question) break; // fez uma pergunta: para aqui e espera a resposta do usuário
    if (round === MAX_TOOL_ROUNDS - 1 && !finalText) finalText = 'Não consegui concluir com as ferramentas. Pode reformular o pedido?';
  }

  // Resposta final vazia (acontece depois de ferramentas): pede de novo, sem ferramentas, uma resposta em texto.
  if (!finalText && !(deps.ctx as ToolCtx).question && messages.length) {
    const nudge = 'Responda agora ao usuário em texto, em poucas frases: diga o que fez ou propôs e por quê, ou explique o que não deu para fazer.';
    const last = messages[messages.length - 1];
    const retry: ApiMessage[] =
      last.role === 'user'
        ? [...messages.slice(0, -1), { role: 'user', content: typeof last.content === 'string' ? `${last.content}\n\n${nudge}` : [...last.content, { type: 'text', text: nudge }] }]
        : [...messages, { role: 'user', content: nudge }];
    try {
      const res = await callClaude({ apiKey: deps.apiKey, model: deps.model, fetchImpl: deps.fetchImpl, signal: deps.signal, body: { max_tokens: deps.maxTokens, system, messages: retry, tools: TOOL_DEFS, tool_choice: { type: 'none' } } });
      finalText = res.content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join('\n').trim();
    } catch (e) {
      if (e instanceof AiError && e.kind === 'aborted') throw e;
    }
  }
  if (!finalText && deps.ctx.created.length) finalText = 'Preparei a proposta acima. Confira o antes e depois e aprove ou rejeite.';

  const q = (deps.ctx as ToolCtx).question;
  const text = q ? [finalText, q.text].filter(Boolean).join('\n\n') : finalText || 'Não consegui responder agora. Tente de novo.';
  const ask = q && q.options.length ? { header: q.header, multiSelect: q.multiSelect, options: q.options } : undefined;
  const proposalIds = [...deps.ctx.created];
  await addMessage({ role: 'assistant', text, proposalIds: proposalIds.length ? proposalIds : undefined, ask });
  return { text, proposalIds, quickReplies: ask ? ask.options.map((o) => o.label) : [] };
}
