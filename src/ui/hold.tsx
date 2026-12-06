import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Icon } from './Icon';
import { useSnackbar } from './Snackbar';
import { haptic } from '../native/bridge';

export const HOLD_DELAY_MS = 120; // o preenchimento só aparece depois disto: toque curto não "pisca"
const MOVE_TOLERANCE_PX = 10;

interface Options {
  /** Tempo total para completar (ms). Atalho: ~550. Ação destrutiva: ~900. */
  holdMs?: number;
  onComplete: () => void;
  /** Toque curto (o caminho principal e acessível). */
  onTap?: () => void;
  disabled?: boolean;
}

/**
 * Apertar e segurar. O toque curto continua sendo o caminho principal; segurar é um atalho.
 * Cancela se o dedo se mexer (rolagem) ou sair do elemento. Teclado: segurar Enter/Espaço equivale.
 */
export function useHold({ holdMs = 550, onComplete, onTap, disabled }: Options) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const cb = useRef({ onComplete, onTap });
  cb.current = { onComplete, onTap };

  const cancel = useCallback(() => {
    window.clearTimeout(timer.current);
    origin.current = null;
    setHolding(false);
  }, []);

  const begin = useCallback(() => {
    fired.current = false;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      fired.current = true;
      setHolding(false);
      origin.current = null;
      try {
        navigator.vibrate?.(15); // só Android; no iOS não existe
        haptic('medium'); // no app de iPhone
      } catch {
        /* ignora */
      }
      cb.current.onComplete();
    }, holdMs);
  }, [holdMs]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const bind = {
    onPointerDown: (e: PointerEvent) => {
      if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      origin.current = { x: e.clientX, y: e.clientY };
      begin();
    },
    onPointerMove: (e: PointerEvent) => {
      const o = origin.current;
      if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > MOVE_TOLERANCE_PX) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onClick: (e: React.MouseEvent) => {
      if (fired.current) {
        // o toque que terminou o "segurar" não conta como toque curto
        e.preventDefault();
        e.stopPropagation();
        fired.current = false;
        return;
      }
      if (!disabled) cb.current.onTap?.();
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (disabled || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      begin();
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const wasFired = fired.current;
      cancel();
      if (!wasFired && !disabled) cb.current.onTap?.();
      fired.current = false;
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };

  const style = { '--hold-ms': `${holdMs}ms`, '--hold-delay': `${HOLD_DELAY_MS}ms` } as CSSProperties;
  return { bind, holding, style };
}

interface HoldRowProps extends Options {
  children: ReactNode;
  className?: string;
  tone?: 'accent' | 'danger';
  ariaLabel: string;
  /** Dica lida por leitor de tela. */
  hint: string;
}

/** Linha tocável que preenche enquanto é segurada. */
export function HoldRow({ children, className = '', tone = 'accent', ariaLabel, hint, ...opts }: HoldRowProps) {
  const { bind, holding, style } = useHold(opts);
  return (
    <button
      type="button"
      className={`hold hold--${tone} ${holding ? 'hold--active' : ''} ${className}`}
      style={style}
      aria-label={ariaLabel}
      aria-description={hint}
      disabled={opts.disabled}
      {...bind}
    >
      {children}
    </button>
  );
}

interface HoldButtonProps {
  label: string;
  icon?: LucideIcon;
  holdMs?: number;
  onComplete: () => void;
  /** Toque curto só avisa como confirmar. */
  hint?: string;
  variant?: 'danger' | 'primary';
}

/** Botão de ação destrutiva: precisa segurar (padrão 900 ms). Toque curto mostra a dica. */
export function HoldButton({ label, icon, holdMs = 900, onComplete, hint = 'Segure para confirmar', variant = 'danger' }: HoldButtonProps) {
  const snack = useSnackbar();
  const { bind, holding, style } = useHold({ holdMs, onComplete, onTap: () => snack.show({ message: hint, duration: 2500 }) });
  return (
    <button
      type="button"
      className={`btn btn--${variant} btn--block hold hold--danger ${holding ? 'hold--active' : ''}`}
      style={style}
      aria-description={hint}
      {...bind}
    >
      {icon && <Icon icon={icon} />}
      <span>{holding ? 'Segurando…' : label}</span>
    </button>
  );
}
