interface Props {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Nome acessível completo (ex.: "Almoço: Opção 1"). */
  label: string;
}

/** Interruptor liga/desliga com alvo de 48 px (role="switch"). */
export function Switch({ checked, onChange, label }: Props) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <span className="switch__track" aria-hidden="true">
        <span className="switch__knob" />
      </span>
    </button>
  );
}
