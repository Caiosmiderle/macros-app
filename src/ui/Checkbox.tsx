import type { ReactNode } from 'react';

interface Props {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Rótulo acessível (leitor de tela). */
  label: string;
  children?: ReactNode;
}

/** Caixa de seleção com alvo de 48 px e traço animado (160 ms). O input nativo continua focável e anunciado. */
export function Checkbox({ checked, onChange, label, children }: Props) {
  return (
    <label className="check">
      <input type="checkbox" className="check__input" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      <span className="check__box" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
        </svg>
      </span>
      {children}
    </label>
  );
}

/** Caixa de seleção com texto ao lado; tocar no texto também marca (o input continua sendo o controle acessível). */
export function CheckRow({ checked, onChange, label, children }: Props) {
  return (
    <div className="row">
      <Checkbox checked={checked} onChange={onChange} label={label} />
      <div className="grow check-row__text" onClick={() => onChange(!checked)}>
        {children}
      </div>
    </div>
  );
}
