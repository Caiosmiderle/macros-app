import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Sparkles } from 'lucide-react';
import { AiError, friendlyError } from '../../ai/client';
import { bytesToBase64, importPlanWithAI, MAX_PDF_BYTES, type ImportSource } from '../../ai/importAI';
import { getApiKey } from '../../db/secrets';
import { getSetting } from '../../db/settings';
import { buildDraft } from '../../plan/draft';
import { BottomSheet, Button, Notice } from '../../ui';
import { buildPool, setDraft } from './draftStore';

/** Importar de texto colado ou PDF: a IA só ESTRUTURA o plano; a revisão item a item continua obrigatória. */
export function ImportAIButton({ variant = 'secondary' }: { variant?: 'primary' | 'secondary' }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [pdf, setPdf] = useState<{ name: string; base64: string; bytes: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  async function pickPdf(f: File | undefined) {
    if (!f) return;
    setError(null);
    if (f.size > MAX_PDF_BYTES) {
      setError('O PDF passa de 10 MB. Use um arquivo menor ou cole o texto.');
      return;
    }
    setPdf({ name: f.name, base64: bytesToBase64(new Uint8Array(await f.arrayBuffer())), bytes: f.size });
    if (input.current) input.current.value = '';
  }

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const source: ImportSource = pdf ? { kind: 'pdf', base64: pdf.base64, bytes: pdf.bytes } : { kind: 'text', text };
      const [apiKey, model] = await Promise.all([getApiKey(), getSetting('model')]);
      const plan = await importPlanWithAI(source, { apiKey, model });
      setDraft(buildDraft(plan, await buildPool()));
      setOpen(false);
      navigate('/plano/revisar');
    } catch (e) {
      setError(e instanceof AiError || e instanceof Error ? friendlyError(e) : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant={variant} size="lg" block icon={Sparkles} onClick={() => setOpen(true)}>
        Importar de texto ou PDF (IA)
      </Button>
      <BottomSheet
        open={open}
        title="Importar com a IA"
        onClose={() => !busy && setOpen(false)}
        footer={
          <>
            <Button disabled={busy} onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" disabled={busy || (!pdf && text.trim().length < 20)} onClick={() => void run()}>
              {busy ? 'Estruturando…' : 'Estruturar'}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Notice tone="info">A IA só transcreve o plano para o formato do app (não calcula nada). Você revisa item a item antes de salvar, e o app confere os macros com os do PDF. O conteúdo vai para a Anthropic pela sua chave.</Notice>
          <Button block icon={FileText} onClick={() => input.current?.click()}>
            {pdf ? `PDF: ${pdf.name}` : 'Escolher PDF'}
          </Button>
          <input ref={input} type="file" accept="application/pdf,.pdf" hidden aria-label="Escolher PDF do plano" onChange={(e) => void pickPdf(e.target.files?.[0])} />
          <p className="muted">ou cole o texto do plano:</p>
          <textarea className="input" rows={7} aria-label="Texto do plano" placeholder="Café da manhã 06:30, opção 1: pão francês 1 un (50 g)…" value={text} onChange={(e) => { setText(e.target.value); if (pdf) setPdf(null); }} />
          {error && <Notice tone="error">{error}</Notice>}
        </div>
      </BottomSheet>
    </>
  );
}
