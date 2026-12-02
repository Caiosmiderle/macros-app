import type { ChatMessage } from '../../db/schemas';
import { CopyButton } from '../../ui';
import { renderSafeText } from './safeText';

/** Mensagem do agente em card claro; a minha em verde claro. Entra com um pop-up curto saindo do canto de quem fala. */
export function MessageBubble({ m }: { m: ChatMessage }) {
  const mine = m.role === 'user';
  return (
    <div className={`msg ${mine ? 'msg--user' : 'msg--agent'}`}>
      <div className="msg__bubble">{renderSafeText(m.text)}</div>
      {!mine && (
        <div className="msg__tools">
          <CopyButton getText={() => m.text} label="Copiar" />
        </div>
      )}
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="msg msg--agent" role="status" aria-label="A nutricionista está digitando">
      <div className="msg__bubble typing">
        <span />
        <span />
        <span />
        <em className="typing__text shimmer" aria-hidden="true">Pensando…</em>
      </div>
    </div>
  );
}
