import type { ReactNode } from 'react';

export type DonutTone = 'protein' | 'carb' | 'fat';

interface Props {
  segments: { tone: DonutTone; pct: number; label: string }[];
  ariaLabel: string;
  children?: ReactNode;
}

const R = 42;
const C = 2 * Math.PI * R;

/** Rosca de participação (SVG próprio). O texto equivalente sempre aparece ao lado, a rosca só ilustra. */
export function Donut({ segments, ariaLabel, children }: Props) {
  let offset = 0;
  return (
    <div className="donut" role="img" aria-label={ariaLabel}>
      <svg viewBox="0 0 100 100">
        <circle className="donut__track" cx="50" cy="50" r={R} fill="none" strokeWidth="14" />
        {segments.map((s) => {
          const len = (Math.max(0, s.pct) / 100) * C;
          const el = (
            <circle
              key={s.tone}
              className={`donut__seg donut__seg--${s.tone}`}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              strokeWidth="14"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 50 50)"
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="donut__center">{children}</div>
    </div>
  );
}
