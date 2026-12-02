import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { Button } from './Button';
import { useSnackbar } from './Snackbar';

/** Botão Copiar: "Copiar" → "Copiado" por 1,5 s. `getText` é lido só na hora do toque. */
export function CopyButton({ getText, label = 'Copiar', variant = 'ghost' }: { getText: () => string; label?: string; variant?: 'ghost' | 'secondary' }) {
  const [done, setDone] = useState(false);
  const t = useRef<number | undefined>(undefined);
  const snack = useSnackbar();
  useEffect(() => () => window.clearTimeout(t.current), []);
  return (
    <Button
      variant={variant}
      icon={done ? Check : Copy}
      aria-label={done ? 'Copiado' : label}
      onClick={async () => {
        const ok = await copyText(getText());
        if (!ok) {
          snack.show({ message: 'Não consegui copiar neste aparelho.' });
          return;
        }
        setDone(true);
        window.clearTimeout(t.current);
        t.current = window.setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? 'Copiado' : label}
    </Button>
  );
}
