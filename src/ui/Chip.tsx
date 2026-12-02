import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  children: ReactNode;
}

/** Chip tocável (alternável). Para um rótulo sem ação use <Badge>. */
export function Chip({ selected, children, className = '', ...rest }: Props) {
  return (
    <button type="button" className={`chip ${className}`} aria-pressed={!!selected} {...rest}>
      {children}
    </button>
  );
}

/** Selo informativo (não tocável): "da dieta", "calculada", "desatualizado"... */
export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'accent' | 'warn' | 'error'; children: ReactNode }) {
  const t = tone === 'neutral' ? '' : `chip--${tone}`;
  return <span className={`chip chip--static ${t}`}>{children}</span>;
}
