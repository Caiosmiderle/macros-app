import { createContext, useCallback, useContext, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { haptic } from '../native/bridge';

export interface SnackOptions {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  /** ms; padrão 6000 (janela do "Desfazer"). */
  duration?: number;
}

interface Ctx {
  show: (o: SnackOptions) => void;
  dismiss: () => void;
}

const SnackCtx = createContext<Ctx | null>(null);

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snack, setSnack] = useState<(SnackOptions & { id: number }) | null>(null);
  const seq = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current);
    setSnack(null);
  }, []);

  const show = useCallback((o: SnackOptions) => {
    window.clearTimeout(timer.current);
    setSnack({ ...o, id: ++seq.current });
    haptic('light');
    timer.current = window.setTimeout(() => setSnack(null), o.duration ?? 6000);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <SnackCtx.Provider value={{ show, dismiss }}>
      {children}
      {snack && <SnackView key={snack.id} snack={snack} dismiss={dismiss} />}
    </SnackCtx.Provider>
  );
}

export function useSnackbar(): Ctx {
  const c = useContext(SnackCtx);
  if (!c) throw new Error('useSnackbar fora do SnackbarProvider');
  return c;
}

const SWIPE_PX = 40;

/** O aviso sai com o botão de fechar ou arrastando para baixo (ou para os lados). */
function SnackView({ snack, dismiss }: { snack: SnackOptions; dismiss: () => void }) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  function down(e: RPointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: RPointerEvent<HTMLDivElement>) {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    setDrag({ x: e.clientX - s.x, y: Math.max(0, e.clientY - s.y) });
  }
  function up(e: RPointerEvent<HTMLDivElement>) {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    start.current = null;
    const d = drag;
    if (d && (d.y > SWIPE_PX || Math.abs(d.x) > SWIPE_PX * 2)) {
      setLeaving(true);
      window.setTimeout(dismiss, 160);
    } else {
      setDrag(null);
    }
  }

  const style = leaving
    ? { transform: `translate(${(drag?.x ?? 0) > 0 ? 120 : (drag?.x ?? 0) < 0 ? -120 : 0}%, ${drag && Math.abs(drag.x) > SWIPE_PX * 2 ? 0 : 120}%)`, opacity: 0, transition: 'transform 160ms ease-in, opacity 160ms ease-in' }
    : drag
      ? { transform: `translate(${drag.x}px, ${drag.y}px)`, opacity: Math.max(0.3, 1 - drag.y / 160), transition: 'none' }
      : undefined;

  return (
    <div className="snack" role="status" aria-live="polite" style={style} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <span className="snack__msg">{snack.message}</span>
      {snack.actionLabel && (
        <button
          type="button"
          className="snack__action"
          onClick={() => {
            snack.onAction?.();
            dismiss();
          }}
        >
          {snack.actionLabel}
        </button>
      )}
      <button type="button" className="snack__close" aria-label="Fechar aviso" onClick={dismiss}>
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
