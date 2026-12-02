import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { linePath, nearestIndex, niceTicks, paddedDomain, scaleLinear } from '../../domain/chartMath';
import { addDays, daysBetween } from '../../domain/dates';
import { dayLabel } from '../../lib/format';

export interface SeriesPoint {
  date: string;
  value: number | null;
}
export interface Series {
  name: string;
  tone: 'accent' | 'text' | 'protein' | 'muted';
  kind: 'line' | 'dots' | 'hollow';
  points: SeriesPoint[];
}
export interface RefLine {
  value: number;
  label: string;
}

interface Props {
  title: string;
  series: Series[];
  refs?: RefLine[];
  format: (v: number) => string;
  /** Unidade mostrada na leitura por toque (ex.: kg). */
  unit?: string;
  from: string;
  to: string;
}

const W = 340;
const H = 190;
const M = { l: 40, r: 12, t: 12, b: 26 };

/**
 * Gráfico de linhas em SVG próprio: lacunas viram quebra de linha (dia sem pesagem não é "zero"), toque lê o valor,
 * a legenda é sempre visível e há uma tabela de dados para leitor de tela.
 */
export function LineChart({ title, series, refs = [], format, unit = '', from, to }: Props) {
  const total = Math.max(1, daysBetween(from, to));
  const x = useMemo(() => scaleLinear([0, total], [M.l, W - M.r]), [total]);
  const allValues = [...series.flatMap((s) => s.points.map((p) => p.value).filter((v): v is number => v != null)), ...refs.map((r) => r.value)];
  const [lo, hi] = paddedDomain(allValues, 0.1, 1);
  const y = useMemo(() => scaleLinear([lo, hi], [H - M.b, M.t]), [lo, hi]);
  const ticks = niceTicks(lo, hi, 4).filter((t) => t >= lo - 1e-6 && t <= hi + 1e-6);
  const [active, setActive] = useState<string | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  const dates = useMemo(() => [...new Set(series.flatMap((s) => s.points.filter((p) => p.value != null).map((p) => p.date)))].sort(), [series]);
  const xs = dates.map((d) => daysBetween(from, d));

  function pick(e: PointerEvent) {
    const r = svg.current?.getBoundingClientRect();
    if (!r || !dates.length) return;
    const vx = ((e.clientX - r.left) / r.width) * W;
    const day = ((vx - M.l) / (W - M.l - M.r)) * total;
    setActive(dates[nearestIndex(xs, day)] ?? null);
  }

  const labelDates = [from, addDays(from, Math.round(total / 2)), to];
  const readout = active ? series.map((s) => ({ s, p: s.points.find((p) => p.date === active) })).filter((r) => r.p?.value != null) : [];

  return (
    <div className="chart">
      <p className="chart__readout num" aria-live="polite">
        {active ? (
          <>
            <strong>{dayLabel(active)}</strong>
            {readout.map((r) => ` · ${r.s.name}: ${format(r.p!.value as number)}${unit ? ` ${unit}` : ''}`).join('')}
          </>
        ) : (
          <span className="muted">Toque no gráfico para ver o valor de um dia.</span>
        )}
      </p>
      <svg ref={svg} className="chart__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="chart__grid" x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} />
            <text className="chart__tick" x={M.l - 6} y={y(t) + 4} textAnchor="end">
              {format(t)}
            </text>
          </g>
        ))}
        {refs.map((r) => (
          <g key={r.label}>
            <line className="chart__ref" x1={M.l} x2={W - M.r} y1={y(r.value)} y2={y(r.value)} />
            <text className="chart__tick chart__tick--ref" x={W - M.r} y={y(r.value) - 4} textAnchor="end">
              {r.label}
            </text>
          </g>
        ))}
        {labelDates.map((d, i) => (
          <text key={d + i} className="chart__tick" x={x(daysBetween(from, d))} y={H - 8} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}>
            {dayLabel(d).slice(4)}
          </text>
        ))}
        {active && <line className="chart__guide" x1={x(daysBetween(from, active))} x2={x(daysBetween(from, active))} y1={M.t} y2={H - M.b} />}
        {series.map((s) =>
          s.kind === 'line' ? (
            <path key={s.name} className={`chart__line chart__line--${s.tone}`} d={linePath(s.points.map((p) => ({ x: x(daysBetween(from, p.date)), y: p.value == null ? null : y(p.value) })))} />
          ) : (
            s.points.filter((p) => p.value != null).map((p) => (
              <circle key={`${s.name}-${p.date}`} className={`chart__dot chart__dot--${s.tone} ${s.kind === 'hollow' ? 'chart__dot--hollow' : ''}`} cx={x(daysBetween(from, p.date))} cy={y(p.value as number)} r={s.kind === 'hollow' ? 5 : 3} />
            ))
          ),
        )}
      </svg>
      <div className="chart__legend">
        {series.map((s) => (
          <span key={s.name} className="chart__key">
            <span className={`chart__swatch chart__swatch--${s.tone} ${s.kind === 'hollow' ? 'chart__swatch--hollow' : ''}`} />
            {s.name}
          </span>
        ))}
        {refs.map((r) => (
          <span key={r.label} className="chart__key">
            <span className="chart__swatch chart__swatch--ref" />
            {r.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Data</th>
            {series.map((s) => (
              <th key={s.name}>{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dates.map((d) => (
            <tr key={d}>
              <td>{dayLabel(d)}</td>
              {series.map((s) => {
                const v = s.points.find((p) => p.date === d)?.value;
                return <td key={s.name}>{v == null ? '' : format(v)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
