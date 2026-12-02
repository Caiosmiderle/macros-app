import { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import type { ChatMessage } from '../../db/schemas';
import { Badge, Button, Icon } from '../../ui';

type Ask = NonNullable<ChatMessage['ask']>;

/**
 * Pergunta do agente como cartão de escolha (estilo AskUserQuestion): toque numa opção para responder
 * (escolha única) ou marque várias e envie. "Outro" abre um campo para digitar a resposta.
 */
export function AskCard({ ask, disabled, onAnswer }: { ask: Ask; disabled?: boolean; onAnswer: (text: string) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [other, setOther] = useState(false);
  const [otherText, setOtherText] = useState('');
  const multi = ask.multiSelect;

  function toggle(label: string) {
    if (!multi) {
      onAnswer(label);
      return;
    }
    setPicked((p) => (p.includes(label) ? p.filter((x) => x !== label) : [...p, label]));
  }

  const answer = [...picked, ...(other && otherText.trim() ? [otherText.trim()] : [])];

  return (
    <div className="ask" role="group" aria-label={ask.header ? `Pergunta: ${ask.header}` : 'Pergunta'}>
      <div className="row row--spread">
        {ask.header ? <Badge tone="accent">{ask.header}</Badge> : <span />}
        <span className="muted">{multi ? 'Escolha uma ou mais' : 'Escolha uma'}</span>
      </div>
      {ask.options.map((o) => {
        const on = picked.includes(o.label);
        return (
          <button key={o.label} type="button" className={`opt-card ask__opt${on ? ' opt-card--selected' : ''}`} disabled={disabled} aria-pressed={multi ? on : undefined} onClick={() => toggle(o.label)}>
            <span className="row">
              {multi && <span className={`ask__mark${on ? ' ask__mark--on' : ''}`} aria-hidden="true">{on && <Icon icon={Check} size={14} />}</span>}
              <span className="strong grow">{o.label}</span>
            </span>
            {o.description && <span className="muted">{o.description}</span>}
          </button>
        );
      })}
      <button type="button" className={`opt-card ask__opt${other ? ' opt-card--selected' : ''}`} disabled={disabled} aria-expanded={other} onClick={() => setOther((v) => !v)}>
        <span className="row">
          <Icon icon={Pencil} size={16} />
          <span className="strong grow">Outro…</span>
        </span>
      </button>
      {other && (
        <input
          className="input"
          aria-label="Sua resposta"
          placeholder="Digite sua resposta"
          value={otherText}
          onChange={(e) => setOtherText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && answer.length) {
              e.preventDefault();
              onAnswer(answer.join(', '));
            }
          }}
          autoComplete="off"
          enterKeyHint="send"
        />
      )}
      {(multi || other) && (
        <Button variant="primary" block disabled={disabled || answer.length === 0} onClick={() => onAnswer(answer.join(', '))}>
          {answer.length > 1 ? `Enviar (${answer.length})` : 'Enviar'}
        </Button>
      )}
    </div>
  );
}
