import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Icon } from './Icon';

interface Props {
  header: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  /** Rótulo acessível do botão de expandir. */
  label: string;
}

/** Seção que expande e recolhe (grid 0fr→1fr, ≤ 250 ms). Conteúdo fechado fica inerte (sem foco). */
export function Collapsible({ header, children, defaultOpen = false, label }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="collapsible">
      <button type="button" className="collapsible__head" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((o) => !o)}>
        <div className="grow">{header}</div>
        <span className={`collapsible__chevron ${open ? 'collapsible__chevron--open' : ''}`}>
          <Icon icon={ChevronDown} />
        </span>
      </button>
      <div id={id} className="collapsible__body" data-open={open} inert={!open}>
        <div className="collapsible__inner">{children}</div>
      </div>
    </div>
  );
}
