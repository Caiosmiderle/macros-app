import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from './Button';
import { useSnackbar } from './Snackbar';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Rodapé fixo (botões de ação). */
  footer?: ReactNode;
  /** Altura conforme o conteúdo (até 85% da tela). */
  auto?: boolean;
}

export function BottomSheet({ open, title, onClose, children, footer, auto }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { dismiss } = useSnackbar();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    dismiss(); // um aviso antigo não deve cobrir a sheet recém-aberta
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;
  return createPortal(
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className={`sheet ${auto ? 'sheet--auto' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="sheet__head">
          <h2 className="sheet__title">{title}</h2>
          <Button variant="ghost" icon={X} onClick={onClose} aria-label="Fechar" />
        </div>
        <div className="sheet__body">{children}</div>
        {footer && <div className="sheet__foot">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}
