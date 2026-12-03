import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { parseNumber } from '../lib/format';
import { Icon } from './Icon';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, htmlFor, children }: FieldProps) {
  return (
    <div className="field">
      <label className="field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? <p className="field__error" role="alert">{error}</p> : hint ? <p className="field__hint">{hint}</p> : null}
    </div>
  );
}

type TextProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  error?: string | null;
};

export function TextInput({ label, hint, error, value, onChange, ...rest }: TextProps) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <input
        id={id}
        className={`input ${error ? 'input--invalid' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...rest}
      />
    </Field>
  );
}

interface NumProps {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  unit?: string;
  hint?: ReactNode;
  error?: string | null;
  placeholder?: string;
}

const toText = (n: number | null) => (n == null ? '' : String(n).replace('.', ','));

/** Campo numérico que aceita vírgula (teclado decimal do celular). */
export function NumberInput({ label, value, onChange, unit, hint, error, placeholder }: NumProps) {
  const id = useId();
  const [text, setText] = useState(toText(value));
  const [seen, setSeen] = useState(value);
  // Sincroniza o texto durante o render (sem quadro intermediário desatualizado) quando o valor muda por fora.
  if (value !== seen) {
    setSeen(value);
    if (parseNumber(text) !== value) setText(toText(value));
  }
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <div className="input-wrap">
        <input
          id={id}
          className={`input ${unit ? 'input--with-unit' : ''} ${error ? 'input--invalid' : ''}`}
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parseNumber(e.target.value));
          }}
        />
        {unit && <span className="input__unit">{unit}</span>}
      </div>
    </Field>
  );
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & {
  label: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  options: { value: string; label: string }[];
};

export function Select({ label, hint, options, onChange, ...rest }: SelectProps) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <div className="input-wrap">
        <select id={id} className="input" onChange={(e) => onChange(e.target.value)} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="input__chevron">
          <Icon icon={ChevronDown} />
        </span>
      </div>
    </Field>
  );
}

/**
 * Data/hora com o texto desenhado pelo app (pt-BR, 24 h, centralizado) e o input nativo por cima, invisível:
 * o toque abre o seletor do sistema, mas o formato não depende da região do aparelho (no iPhone em inglês
 * aparecia "3 Dec 2026" e "07:00 AM", com o texto colado no topo do campo).
 */
function PickerInput({ id, type, value, onChange, invalid }: { id: string; type: 'date' | 'time'; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  const face = type === 'date' ? (value ? value.split('-').reverse().join('/') : 'Escolher data') : value || '--:--';
  return (
    <div className="picker">
      <span className={`input picker__face ${invalid ? 'input--invalid' : ''}`} aria-hidden="true">
        {face}
      </span>
      <input id={id} type={type} className="picker__native" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function DateInput({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string | null }) {
  const id = useId();
  return (
    <Field label={label} error={error} htmlFor={id}>
      <PickerInput id={id} type="date" value={value} onChange={onChange} invalid={!!error} />
    </Field>
  );
}

export function TimeInput({ label, value, onChange, id: given }: { label: string; value: string; onChange: (v: string) => void; id?: string }) {
  const auto = useId();
  const id = given ?? auto;
  return (
    <Field label={label} htmlFor={id}>
      <PickerInput id={id} type="time" value={value} onChange={onChange} />
    </Field>
  );
}
