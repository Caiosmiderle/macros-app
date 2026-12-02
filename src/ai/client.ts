/** Cliente mínimo da API de mensagens da Anthropic, chamado direto do navegador (BYOK). */

export const API_URL = 'https://api.anthropic.com/v1/messages';
export const API_VERSION = '2023-06-01';

export interface TextBlock {
  type: 'text';
  text: string;
}
export interface ToolUseBlock {
  type: 'tool_use';
  id: string;
  name: string;
  input: unknown;
}
export interface ToolResultBlock {
  type: 'tool_result';
  tool_use_id: string;
  content: string;
  is_error?: boolean;
}
export interface DocumentBlock {
  type: 'document';
  source: { type: 'base64'; media_type: 'application/pdf'; data: string };
}
export type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock | DocumentBlock;

export interface ApiMessage {
  role: 'user' | 'assistant';
  content: string | ContentBlock[];
}

export interface ToolDef {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface ApiBody {
  max_tokens: number;
  system?: string;
  messages: ApiMessage[];
  tools?: ToolDef[];
  tool_choice?: { type: 'auto' } | { type: 'none' } | { type: 'tool'; name: string };
}

export interface ApiResponse {
  content: (TextBlock | ToolUseBlock)[];
  stop_reason: string;
  usage?: { input_tokens: number; output_tokens: number };
}

export type AiErrorKind = 'no-key' | 'auth' | 'rate' | 'credit' | 'bad-request' | 'network' | 'server' | 'too-big' | 'invalid' | 'aborted';

export class AiError extends Error {
  constructor(
    public kind: AiErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'AiError';
  }
}

/** Mensagens em pt-BR para o usuário (nunca incluem a chave). */
export function friendlyError(e: unknown): string {
  if (e instanceof AiError) {
    switch (e.kind) {
      case 'no-key':
        return 'Falta a chave da IA. Cole em Perfil → Configurações → Chave da IA.';
      case 'auth':
        return 'A chave da IA foi recusada. Confira se copiou inteira e se ainda está ativa no Console da Anthropic.';
      case 'rate':
        return 'Muitas requisições em pouco tempo. Aguarde um instante e tente de novo.';
      case 'credit':
        return 'A conta da Anthropic está sem saldo ou atingiu o limite de gasto configurado para esta chave.';
      case 'network':
        return 'Sem conexão com a IA. O resto do app continua funcionando offline.';
      case 'too-big':
        return 'A conversa ficou grande demais para enviar. Comece uma nova conversa (as preferências ficam salvas).';
      case 'aborted':
        return 'Cancelado.';
      default:
        return e.message || 'A IA não conseguiu responder agora.';
    }
  }
  return 'Algo deu errado ao falar com a IA.';
}

/** Estimativa grosseira de tokens de entrada (≈3,5 caracteres por token em português). */
export function estimateTokens(body: ApiBody): number {
  return Math.ceil(JSON.stringify({ s: body.system, m: body.messages, t: body.tools }).length / 3.5);
}

export const MAX_INPUT_TOKENS = 60_000;

export interface CallOptions {
  apiKey: string | null;
  model: string;
  body: ApiBody;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

/**
 * Chama a API. A chave só vai no cabeçalho `x-api-key`: não é gravada em log, URL nem em mensagens de erro.
 * O teto de tokens de saída vem em `body.max_tokens` (quem chama define); a entrada é limitada por MAX_INPUT_TOKENS.
 */
export async function callClaude({ apiKey, model, body, fetchImpl = fetch, signal }: CallOptions): Promise<ApiResponse> {
  if (!apiKey) throw new AiError('no-key', 'Sem chave');
  if (estimateTokens(body) > MAX_INPUT_TOKENS) throw new AiError('too-big', 'Conversa grande demais');
  let res: Response;
  try {
    res = await fetchImpl(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': API_VERSION,
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model, ...body }),
      signal,
    });
  } catch (e) {
    if ((e as { name?: string })?.name === 'AbortError') throw new AiError('aborted', 'Cancelado');
    throw new AiError('network', 'Falha de rede');
  }
  if (!res.ok) {
    let detail = '';
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      detail = j?.error?.message ?? '';
    } catch {
      /* corpo não é JSON */
    }
    if (res.status === 401 || res.status === 403) throw new AiError('auth', detail || 'Chave recusada');
    if (res.status === 429) throw new AiError('rate', detail || 'Limite de requisições');
    if (res.status === 400 && /credit|balance|billing/i.test(detail)) throw new AiError('credit', detail);
    if (res.status === 400 || res.status === 404 || res.status === 413) throw new AiError('bad-request', detail ? `A IA recusou o pedido: ${detail}` : 'A IA recusou o pedido.');
    throw new AiError('server', 'A IA está indisponível agora. Tente de novo em instantes.');
  }
  const json = (await res.json()) as ApiResponse;
  if (!json || !Array.isArray(json.content)) throw new AiError('invalid', 'Resposta inesperada da IA.');
  return json;
}
