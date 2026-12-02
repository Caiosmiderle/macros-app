import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from './Button';
import { useSnackbar } from './Snackbar';
import { lockScroll } from './scrollLock';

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

const DISMISS_PX = 110; // arrastou o cabeçalho para baixo além disto: fecha
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function BottomSheet({ open, title, onClose, children, footer, auto }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { dismiss } = useSnackbar();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [drag, setDrag] = useState(0);
  // presença: a sheet continua montada por 180 ms para a animação de saída (com o último conteúdo, sem piscar vazio)
  const [mounted, setMounted] = useState(open);
  const lastChildren = useRef({ children, footer, title });
  if (open) lastChildren.current = { children, footer, title };
  const dragStart = useRef<{ y: number; t: number } | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = window.setTimeout(() => setMounted(false), 180);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    dismiss(); // um aviso antigo não deve cobrir a sheet recém-aberta
    ref.current?.focus();
    const unlock = lockScroll(); // a página atrás não rola (iOS inclusive)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !ref.current) return;
      // prende o foco dentro da sheet
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open && !mounted) return null;
  const shown = open ? { children, footer, title } : lastChildren.current;

  // Arrastar o cabeçalho para baixo fecha; o botão Fechar e o backdrop continuam sendo o caminho principal.
  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStart.current = { y: e.clientY, t: Date.now() };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const s = dragStart.current;
    if (s) setDrag(Math.max(0, e.clientY - s.y));
  };
  const end = () => {
    const s = dragStart.current;
    dragStart.current = null;
    if (!s) return;
    const fast = drag > 40 && drag / Math.max(1, Date.now() - s.t) > 0.6; // px/ms
    if (drag > DISMISS_PX || fast) closeRef.current();
    setDrag(0);
  };

  return createPortal(
    <>
      <div className={`sheet-backdrop ${open ? '' : 'sheet-backdrop--closing'}`} onClick={open ? onClose : undefined} aria-hidden="true" />
      <div
        ref={ref}
        className={`sheet ${auto ? 'sheet--auto' : ''} ${drag ? 'sheet--drag' : ''} ${open ? '' : 'sheet--closing'}`}
        style={drag ? { transform: `translateY(${drag}px)` } : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={shown.title}
        tabIndex={-1}
      >
        <div className="sheet__head" onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
          <span className="sheet__grip" aria-hidden="true" />
          <h2 className="sheet__title">{shown.title}</h2>
          <Button variant="ghost" icon={X} onClick={onClose} aria-label="Fechar" />
        </div>
        <div className="sheet__body">{shown.children}</div>
        {shown.footer && <div className="sheet__foot">{shown.footer}</div>}
      </div>
    </>,
    document.body,
  );
}
