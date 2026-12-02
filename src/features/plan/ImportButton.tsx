import { useRef, useState } from 'react';
import { FileUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, Notice } from '../../ui';
import { startImport } from './draftStore';

/** Escolher o arquivo do plano (JSON) → casar com a base → abrir a revisão. */
export function ImportButton({ label = 'Importar plano (arquivo)', variant = 'primary' }: { label?: string; variant?: 'primary' | 'secondary' }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function onPick(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    setError(null);
    const r = await startImport(f);
    setBusy(false);
    if (input.current) input.current.value = '';
    if (r.ok) navigate('/plano/revisar');
    else setError(r.error);
  }

  return (
    <div className="stack stack--tight">
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label={label} onChange={(e) => void onPick(e.target.files?.[0])} />
      <Button variant={variant} size="lg" block icon={FileUp} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? 'Lendo…' : label}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
