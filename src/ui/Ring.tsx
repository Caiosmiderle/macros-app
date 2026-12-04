import type { CSSProperties, ReactNode } from 'react';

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

/** Do verde da meta, escurecendo aos poucos: âmbar (115%) → vermelho (130%) → vinho (160%+). */
const OVER_STOPS: { at: number; rgb: [number, number, number] }[] = [
  { at: RING_OVER_TOLERANCE, rgb: [14, 124, 95] },
  { at: 1.15, rgb: [180, 83, 9] },
  { at: 1.3, rgb: [180, 35, 24] },
  { at: 1.6, rgb: [74, 12, 8] },
];

/** Cor do anel para a razão consumido/meta: verde até 105%, depois mistura gradual (RGB) conforme passa da meta. null = cor padrão do tema. */
export function ringColor(ratio: number): string | null {
  if (!(ratio > RING_OVER_TOLERANCE)) return null;
  const last = OVER_STOPS[OVER_STOPS.length - 1];
  if (ratio >= last.at) return `rgb(${last.rgb.join(',')})`;
  const i = OVER_STOPS.findIndex((s) => ratio < s.at) - 1;
  const a = OVER_STOPS[i];
  const b = OVER_STOPS[i + 1];
  const t = (ratio - a.at) / (b.at - a.at);
  return `rgb(${a.rgb.map((v, k) => Math.round(v + (b.rgb[k] - v) * t)).join(',')})`;
}

/** Anel de progresso. Tamanho e cores vêm do tema; passando da meta, a cor vai escurecendo conforme o excesso. */
export function Ring({ value, max, children, ariaLabel }: Props) {
  const pct = max > 0 ? Math.max(0, Math.min(value / max, 1)) : 0;
  const color = max > 0 ? ringColor(value / max) : null;
  return (
    <div className="ring" role="img" aria-label={ariaLabel} style={color ? ({ '--ring-color': color } as CSSProperties) : undefined}>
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
