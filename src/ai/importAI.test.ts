import { describe, expect, it } from 'vitest';
import { AiError } from './client';
import { bytesToBase64, importPlanWithAI, IMPORT_MAX_TOKENS, MAX_PDF_BYTES } from './importAI';

const valid = {
  format: 'macros-plan', version: 1, plan: { name: 'Plano X' },
  meals: [{ id: 'cafe', name: 'Café', time: '07:00', options: [{ id: 'o1', label: 'Opção 1', items: [{ id: 'i1', name: 'Pão francês', grams: 50, unit: 'g', qty: '1 un', free: false }] }] }],
};

function mock(script: (n: number) => unknown) {
  const calls: { body: any }[] = [];
  const fetchImpl = (async (_u: string, init: RequestInit) => {
    calls.push({ body: JSON.parse(init.body as string) });
    return { ok: true, status: 200, json: async () => script(calls.length) } as Response;
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}
const use = (input: unknown) => ({ content: [{ type: 'tool_use', id: 'u1', name: 'submit_plan', input }], stop_reason: 'tool_use' });
const deps = (fetchImpl: typeof fetch) => ({ apiKey: 'sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ-1234', model: 'm', fetchImpl });

describe('importar plano com a IA', () => {
  it('texto: saída forçada em tool use, teto de tokens e schema do arquivo de importação', async () => {
    const { fetchImpl, calls } = mock(() => use(valid));
    const plan = await importPlanWithAI({ kind: 'text', text: 'Café da manhã 07:00: pão francês 1 un (50 g)' }, deps(fetchImpl));
    expect(plan.meals[0].options[0].items[0].name).toBe('Pão francês');
    const b = calls[0].body;
    expect(b.tool_choice).toEqual({ type: 'tool', name: 'submit_plan' });
    expect(b.max_tokens).toBe(IMPORT_MAX_TOKENS);
    expect(b.tools[0].input_schema.type).toBe('object');
    expect(b.tools[0].input_schema.$schema).toBeUndefined();
    expect(b.system).toMatch(/NÃO calcule/);
  });
  it('PDF: manda o documento em base64', async () => {
    const { fetchImpl, calls } = mock(() => use(valid));
    await importPlanWithAI({ kind: 'pdf', base64: 'QUJD', bytes: 3 }, deps(fetchImpl));
    const doc = calls[0].body.messages[0].content[0];
    expect(doc).toEqual({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'QUJD' } });
  });
  it('saída inválida: devolve o erro ao modelo, que corrige na 2ª tentativa', async () => {
    const { fetchImpl, calls } = mock((n) => (n === 1 ? use({ ...valid, meals: [] }) : use(valid)));
    const plan = await importPlanWithAI({ kind: 'text', text: 'x'.repeat(40) }, deps(fetchImpl));
    expect(plan.plan.name).toBe('Plano X');
    expect(calls).toHaveLength(2);
    const retry = calls[1].body.messages.at(-1).content[0];
    expect(retry.is_error).toBe(true);
    expect(retry.content).toMatch(/Formato inválido/);
  });
  it('inválida duas vezes: falha com erro claro (sem salvar nada)', async () => {
    const { fetchImpl } = mock(() => use({ nada: true }));
    await expect(importPlanWithAI({ kind: 'text', text: 'x'.repeat(40) }, deps(fetchImpl))).rejects.toMatchObject({ kind: 'invalid' });
  });
  it('resposta sem a ferramenta também tenta de novo e depois falha', async () => {
    const { fetchImpl, calls } = mock(() => ({ content: [{ type: 'text', text: 'Aqui está o plano em texto' }], stop_reason: 'end_turn' }));
    await expect(importPlanWithAI({ kind: 'text', text: 'x'.repeat(40) }, deps(fetchImpl))).rejects.toBeInstanceOf(AiError);
    expect(calls).toHaveLength(2);
  });
  it('limites: PDF grande, texto grande ou curto demais, sem chave', async () => {
    const { fetchImpl, calls } = mock(() => use(valid));
    await expect(importPlanWithAI({ kind: 'pdf', base64: 'x', bytes: MAX_PDF_BYTES + 1 }, deps(fetchImpl))).rejects.toMatchObject({ kind: 'too-big' });
    await expect(importPlanWithAI({ kind: 'text', text: 'a'.repeat(70_000) }, deps(fetchImpl))).rejects.toMatchObject({ kind: 'too-big' });
    await expect(importPlanWithAI({ kind: 'text', text: 'curto' }, deps(fetchImpl))).rejects.toMatchObject({ kind: 'bad-request' });
    await expect(importPlanWithAI({ kind: 'text', text: 'x'.repeat(40) }, { apiKey: null, model: 'm', fetchImpl })).rejects.toMatchObject({ kind: 'no-key' });
    expect(calls).toHaveLength(0);
  });
  it('base64 de arquivo grande não estoura a pilha', () => {
    const big = new Uint8Array(300_000).fill(65);
    expect(bytesToBase64(big).length).toBe(Math.ceil(300_000 / 3) * 4);
    expect(bytesToBase64(new TextEncoder().encode('ABC'))).toBe('QUJD');
  });
});
