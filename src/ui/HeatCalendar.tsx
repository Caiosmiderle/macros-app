import { heatRows, type HeatCell } from '../domain/consistency';

interface Props {
  cells: HeatCell[];
  ariaLabel: string;
}

const WEEK = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Calendário de constância, uma cor só em 3 intensidades. Cada célula traz o dia do mês; a legenda fica no texto. */
export function HeatCalendar({ cells, ariaLabel }: Props) {
  const rows = heatRows(cells);
  return (
    <div className="heat" role="img" aria-label={ariaLabel}>
      <div className="heat__row heat__row--head" aria-hidden="true">
        {WEEK.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
      {rows.map((row, r) => (
        <div className="heat__row" key={r} aria-hidden="true">
          {row.map((c, i) => (c ? <span key={c.date} className={`heat__cell heat__cell--${c.level}`}>{c.day}</span> : <span key={`e${i}`} className="heat__cell heat__cell--empty" />))}
        </div>
      ))}
    </div>
  );
}
