import { fmt } from '../lib/format';

export type BarKind = 'kcal' | 'protein' | 'carb' | 'fat' | 'fiber' | 'water';

interface Props {
  kind: BarKind;
  label: string;
  value: number;
  max: number;
  unit?: string;
  decimals?: number;
}

/** Barra com rótulo e números ("consumido / meta"): a cor nunca é a única pista. */
export function Bar({ kind, label, value, max, unit = 'g', decimals = 0 }: Props) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={`bar bar--${kind}`}>
      <div className="bar__head">
        <span className="bar__label">
          <span className="bar__dot" aria-hidden="true" />
          {label}
        </span>
        <span className="bar__nums num">
          <strong>{fmt(value, decimals)}</strong> <small>/ {fmt(max, decimals)} {unit}</small>
        </span>
      </div>
      <div
        className="bar__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
        aria-valuenow={Math.round(value)}
      >
        <div className="bar__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
