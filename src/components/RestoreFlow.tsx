import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { parseBackup, restoreBackup, type BackupFile } from '../db/backup';
import { Badge, BottomSheet, Button, Notice, useSnackbar } from '../ui';
import { formatDateShort } from '../lib/format';

const LABELS: Record<string, string> = {
  profile: 'Perfil',
  weights: 'Pesagens',
  bodyComps: 'Composição corporal',
  workouts: 'Treinos',
  customFoods: 'Alimentos customizados',
  settings: 'Configurações',
};

/** Escolher arquivo → validar schema/versão → resumo → confirmar → substituir tudo. */
export function RestoreFlow({ label = 'Restaurar de arquivo' }: { label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<BackupFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const snack = useSnackbar();

  async function onPick(f: File | undefined) {
    if (!f) return;
    setError(null);
    const text = await f.text();
    const r = parseBackup(text);
    if (r.ok) setFile(r.file);
    else setError(r.error);
    if (input.current) input.current.value = '';
  }

  async function confirm() {
    if (!file) return;
    setBusy(true);
    try {
      await restoreBackup(file);
      setFile(null);
      snack.show({ message: 'Backup restaurado.' });
    } catch {
      setError('Não foi possível restaurar. Seus dados atuais foram mantidos.');
      setFile(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack stack--tight">
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => void onPick(e.target.files?.[0])}
        aria-label={label}
      />
      <Button icon={Upload} block onClick={() => input.current?.click()}>
        {label}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
      <BottomSheet
        open={!!file}
        auto
        title="Restaurar backup?"
        onClose={() => setFile(null)}
        footer={
          <>
            <Button onClick={() => setFile(null)}>Cancelar</Button>
            <Button variant="primary" disabled={busy} onClick={() => void confirm()}>
              Substituir dados
            </Button>
          </>
        }
      >
        {file && (
          <div className="stack">
            <Notice tone="warn">Isso substitui TODOS os dados atuais deste aparelho pelos do arquivo. A chave da IA é mantida.</Notice>
            <p className="muted">
              Backup de {formatDateShort(file.exportedAt.slice(0, 10))} · versão {file.schemaVersion}
            </p>
            <div className="chip-row">
              {Object.entries(file.tables).map(([name, rows]) => (
                <Badge key={name} tone={rows.length ? 'accent' : 'neutral'}>
                  {LABELS[name] ?? name}: {rows.length}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
