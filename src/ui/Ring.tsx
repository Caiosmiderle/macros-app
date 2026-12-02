import type { ReactNode } from 'react';

interface Props {
  value: number;
  max: number;
  /** Conteúdo central (número principal). */
  children?: ReactNode;
  ariaLabel: string;
}

/** Passar da meta em até 5% não é "estourar": o anel só vira atenção acima disso. */
export const RING_OVER_TOLERANCE = 1.05;
const VIEW = 200;
const STROKE = 18;
const R = (VIEW - STROKE) / 2;
const C = 2 * Math.PI * R;

/** Anel de progresso. Tamanho e cores vêm do tema; passou de 105% troca para o tom de atenção. */
export function Ring({ value, max, children, ariaLabel }: Props) {
  const pct = max > 0 ? Math.max(0, Math.min(value / max, 1)) : 0;
  const over = max > 0 && value > max * RING_OVER_TOLERANCE;
  return (
    <div className={`ring ${over ? 'ring--over' : ''}`} role="img" aria-label={ariaLabel}>
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`}>
        <circle className="ring__track" cx={VIEW / 2} cy={VIEW / 2} r={R} fill="none" strokeWidth={STROKE} />
        {pct > 0 && (
        <circle
          className="ring__value"
          cx={VIEW / 2}
          cy={VIEW / 2}
          r={R}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${pct * C} ${C}`}
          transform={`rotate(-90 ${VIEW / 2} ${VIEW / 2})`}
        />
        )}
      </svg>
      <div className="ring__center">{children}</div>
    </div>
  );
}
