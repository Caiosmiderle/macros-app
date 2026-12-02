import { z } from 'zod';
import { PlanImportSchema, parsePlanImport, type PlanImport } from '../plan/importSchema';
import { AiError, callClaude, type ApiMessage, type ContentBlock, type ToolDef } from './client';
import { IMPORT_PROMPT } from './system';

export const IMPORT_MAX_TOKENS = 8000; // teto explícito desta chamada (um plano inteiro cabe com folga)
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_TEXT_CHARS = 60_000;

export type ImportSource = { kind: 'text'; text: string } | { kind: 'pdf'; base64: string; bytes: number };

function submitTool(): ToolDef {
  const schema = z.toJSONSchema(PlanImportSchema) as Record<string, unknown>;
  delete schema.$schema;
  return { name: 'submit_plan', description: 'Entrega o plano alimentar transcrito, no formato exigido. Chame uma única vez.', input_schema: schema };
}

/** Converte bytes em base64 sem estourar a pilha em arquivos grandes. */
export function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(bin);
}

export interface ImportDeps {
  apiKey: string | null;
  model: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

/**
 * Pede à IA para ESTRUTURAR (não calcular) o plano. A saída é forçada via tool use e validada pelo mesmo schema do
 * arquivo de importação; se vier inválida, o erro volta ao modelo uma vez para ele corrigir. O resultado ainda passa
 * pela revisão item a item antes de salvar.
 */
export async function importPlanWithAI(source: ImportSource, deps: ImportDeps): Promise<PlanImport> {
  if (source.kind === 'pdf' && source.bytes > MAX_PDF_BYTES) throw new AiError('too-big', 'O PDF passa de 10 MB. Use um arquivo menor ou cole o texto.');
  if (source.kind === 'text' && source.text.length > MAX_TEXT_CHARS) throw new AiError('too-big', 'O texto é muito longo. Cole só o plano alimentar.');
  if (source.kind === 'text' && source.text.trim().length < 20) throw new AiError('bad-request', 'Cole o texto do plano alimentar.');

  const doc: ContentBlock = source.kind === 'pdf' ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: source.base64 } } : { type: 'text', text: `Plano alimentar:\n\n${source.text}` };
  const messages: ApiMessage[] = [{ role: 'user', content: [doc, { type: 'text', text: 'Transcreva este plano para o formato da ferramenta submit_plan.' }] }];
  const tool = submitTool();
  let lastError = 'Formato inválido.';

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await callClaude({
      apiKey: deps.apiKey,
      model: deps.model,
      fetchImpl: deps.fetchImpl,
      signal: deps.signal,
      body: { max_tokens: IMPORT_MAX_TOKENS, system: IMPORT_PROMPT, messages, tools: [tool], tool_choice: { type: 'tool', name: 'submit_plan' } },
    });
    const use = res.content.find((b) => b.type === 'tool_use');
    if (!use || use.type !== 'tool_use') {
      lastError = 'A IA não devolveu o plano estruturado.';
      messages.push({ role: 'assistant', content: res.content });
      messages.push({ role: 'user', content: 'Chame a ferramenta submit_plan com o plano.' });
      continue;
    }
    const parsed = parsePlanImport(JSON.stringify(use.input));
    if (parsed.ok) return parsed.plan;
    lastError = parsed.error;
    messages.push({ role: 'assistant', content: res.content });
    messages.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: use.id, is_error: true, content: `Formato inválido: ${parsed.error}. Corrija e chame submit_plan de novo.` }] });
  }
  throw new AiError('invalid', `A IA não conseguiu estruturar o plano: ${lastError}`);
}
