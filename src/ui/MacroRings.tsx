import type { CSSProperties } from 'react';
import { ringColor } from './Ring';

export interface RingSpec {
  /** Nome lido pelo leitor de tela ("Calorias", "Proteína"...). */
  label: string;
  value: number;
  max: number;
  /** Cor do anel (token do tema). */
  color: string;
}

const VIEW = 200;
const STROKE = 17;
const GAP = 3;

/**
 * Anéis concêntricos, de fora para dentro (o primeiro é o de kcal). Cada anel mostra a fração da meta;
 * passando da meta, o de fora escurece como o anel antigo (ringColor) e os outros ficam cheios.
 */
export function MacroRings({ rings, ariaLabel }: { rings: RingSpec[]; ariaLabel: string }) {
  return (
    <div className="rings" role="img" aria-label={ariaLabel}>
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`}>
        {rings.map((r, i) => {
          const radius = VIEW / 2 - STROKE / 2 - i * (STROKE + GAP);
          const c = 2 * Math.PI * radius;
          const ratio = r.max > 0 ? r.value / r.max : 0;
          const pct = Math.max(0, Math.min(ratio, 1));
          const over = i === 0 ? ringColor(ratio) : null;
          return (
            <g key={r.label} style={{ '--ring': r.color } as CSSProperties}>
              <circle className="rings__track" cx={VIEW / 2} cy={VIEW / 2} r={radius} fill="none" strokeWidth={STROKE} />
              {pct > 0 && (
                <circle
                  className="rings__value"
                  cx={VIEW / 2}
                  cy={VIEW / 2}
                  r={radius}
                  fill="none"
                  stroke={over ?? r.color}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  strokeDasharray={`${pct * c} ${c}`}
                  transform={`rotate(-90 ${VIEW / 2} ${VIEW / 2})`}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
