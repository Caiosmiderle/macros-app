import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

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
  const [snack, setSnack] = useState<SnackOptions | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current);
    setSnack(null);
  }, []);

  const show = useCallback((o: SnackOptions) => {
    window.clearTimeout(timer.current);
    setSnack(o);
    timer.current = window.setTimeout(() => setSnack(null), o.duration ?? 6000);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <SnackCtx.Provider value={{ show, dismiss }}>
      {children}
      {snack && (
        <div className="snack" role="status" aria-live="polite">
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
        </div>
      )}
    </SnackCtx.Provider>
  );
}

export function useSnackbar(): Ctx {
  const c = useContext(SnackCtx);
  if (!c) throw new Error('useSnackbar fora do SnackbarProvider');
  return c;
}
