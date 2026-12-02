import { useState } from 'react';
import { niceTicks, scaleLinear } from '../../domain/chartMath';
import { dayLabel } from '../../lib/format';

export interface Bar {
  date: string;
  value: number | null;
}

interface Props {
  title: string;
  bars: Bar[];
  target: number | null;
  targetLabel: string;
  tone: 'accent' | 'protein';
  format: (v: number) => string;
  unit: string;
}

const W = 340;
const H = 180;
const M = { l: 40, r: 10, t: 12, b: 26 };

/** Barras por dia contra a meta (linha tracejada com rótulo). Dia sem registro fica vazio, não zero. */
export function BarChart({ title, bars, target, targetLabel, tone, format, unit }: Props) {
  const values = bars.map((b) => b.value).filter((v): v is number => v != null);
  const max = Math.max(target ?? 0, ...values, 1) * 1.12;
  const y = scaleLinear([0, max], [H - M.b, M.t]);
  const ticks = niceTicks(0, max, 4).filter((t) => t <= max);
  const slot = (W - M.l - M.r) / Math.max(1, bars.length);
  const bw = Math.min(26, slot * 0.64);
  const [active, setActive] = useState<number | null>(null);
  const a = active != null ? bars[active] : null;

  return (
    <div className="chart">
      <p className="chart__readout num" aria-live="polite">
        {a ? (
          <>
            <strong>{dayLabel(a.date)}</strong> · {a.value == null ? 'sem registro' : `${format(a.value)} ${unit}`}
            {a.value != null && target ? ` · ${Math.round((a.value / target) * 100)}% da meta` : ''}
          </>
        ) : (
          <span className="muted">Toque numa barra para ver o valor do dia.</span>
        )}
      </p>
      <svg className="chart__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} onPointerLeave={() => setActive(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="chart__grid" x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} />
            <text className="chart__tick" x={M.l - 6} y={y(t) + 4} textAnchor="end">
              {format(t)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx = M.l + slot * i + slot / 2;
          return (
            <g key={b.date} onPointerDown={() => setActive(i)} onPointerEnter={() => setActive(i)}>
              <rect className="chart__hit" x={cx - slot / 2} y={M.t} width={slot} height={H - M.t - M.b} />
              {b.value != null && <rect className={`chart__bar chart__bar--${tone} ${active === i ? 'chart__bar--on' : ''}`} x={cx - bw / 2} y={y(b.value)} width={bw} height={Math.max(1, H - M.b - y(b.value))} rx={3} />}
              {(bars.length <= 10 || i % 2 === 0) && (
                <text className="chart__tick" x={cx} y={H - 8} textAnchor="middle">
                  {dayLabel(b.date).slice(0, 3)}
                </text>
              )}
            </g>
          );
        })}
        {target != null && (
          <g>
            <line className="chart__ref" x1={M.l} x2={W - M.r} y1={y(target)} y2={y(target)} />
            <text className="chart__tick chart__tick--ref" x={W - M.r} y={y(target) - 4} textAnchor="end">
              {targetLabel}
            </text>
          </g>
        )}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Data</th>
            <th>{unit}</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((b) => (
            <tr key={b.date}>
              <td>{dayLabel(b.date)}</td>
              <td>{b.value == null ? 'sem registro' : format(b.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
