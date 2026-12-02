import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, Brain, KeyRound, RotateCcw, Send, Square } from 'lucide-react';
import { sendMessage } from '../../ai/agent';
import { AiError, friendlyError } from '../../ai/client';
import { makeAppToolCtx } from '../../ai/tools';
import { clearChat, useMessages } from '../../db/chatRepo';
import { useActivePlan } from '../../db/planRepo';
import { getApiKey, useApiKeyMask } from '../../db/secrets';
import { getSetting } from '../../db/settings';
import { useProposals } from '../../db/chatRepo';
import { BottomSheet, Button, Chip, EmptyState, Icon, Notice, PageHeader } from '../../ui';
import { MessageBubble, TypingIndicator } from './MessageBubble';
import { PreferencesSheet } from './PreferencesSheet';
import { ProposalCard } from './ProposalCard';
import { usePinnedScroll } from './usePinnedScroll';
import { useOnline } from '../../lib/useOnline';
import { MessageCircle } from 'lucide-react';

const STARTERS = ['Montar minha dieta do zero', 'Quero ajustar minha dieta', 'Revisar minha meta de calorias', 'Montar uma opção de ceia com mais proteína'];

export function ChatPage() {
  const messages = useMessages();
  const { mask, loading: keyLoading } = useApiKeyMask();
  const { plan } = useActivePlan();
  const navigate = useNavigate();
  const online = useOnline();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memory, setMemory] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  const proposalIds = messages.flatMap((m) => m.proposalIds ?? []);
  const proposals = useProposals(proposalIds);
  const { ref, onScroll, unseen, jump } = usePinnedScroll([messages.length, busy, proposals.size]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  async function send(raw: string) {
    const t = raw.trim();
    if (!t || busy || !online) return;
    setText('');
    setError(null);
    setBusy(true);
    abort.current = new AbortController();
    try {
      const [apiKey, model, maxTokens, ctx] = await Promise.all([getApiKey(), getSetting('model'), getSetting('maxOutputTokens'), makeAppToolCtx()]);
      await sendMessage(t, { apiKey, model, maxTokens, ctx, signal: abort.current.signal });
    } catch (e) {
      if (!(e instanceof AiError && e.kind === 'aborted')) setError(friendlyError(e));
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  if (!keyLoading && !mask) {
    return (
      <>
        <PageHeader title="Chat" />
        <EmptyState
          icon={KeyRound}
          title="Falta a chave da IA"
          text="O chat usa a sua chave da Anthropic, guardada só neste aparelho. Crie uma chave dedicada com limite de gasto baixo e cole nas Configurações."
          action={
            <Button variant="primary" size="lg" onClick={() => navigate('/config')}>
              Abrir Configurações
            </Button>
          }
        />
      </>
    );
  }

  return (
    <div className="chat">
      <div className="chat__head">
        <h1 className="page-head__title">Chat</h1>
        <div className="row">
          <Button variant="secondary" icon={Brain} aria-label="O que lembro de você" onClick={() => setMemory(true)} />
          <Button variant="secondary" icon={RotateCcw} aria-label="Nova conversa" disabled={messages.length === 0 || busy} onClick={() => setConfirmClear(true)} />
        </div>
      </div>

      <div className="chat__list" ref={ref} onScroll={onScroll} role="log" aria-live="polite" aria-label="Conversa com a nutricionista">
        {messages.length === 0 && !busy && (
          <div className="stack">
            <EmptyState icon={MessageCircle} title="Converse com sua nutricionista" text="Ela faz as perguntas como numa consulta, uma por vez, e monta a dieta do zero ou ajusta a que você já tem. Só propõe: quem aprova é você." />
            <Notice tone="info">As mensagens, o perfil e o plano vão para a Anthropic pela sua chave para a IA responder. Os números vêm sempre do app.</Notice>
            <div className="chip-row">
              {STARTERS.map((s) => (
                <Chip key={s} onClick={() => void send(s)}>
                  {s}
                </Chip>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={m.id} className="stack">
            <MessageBubble m={m} />
            {(m.proposalIds ?? []).map((id) => {
              const p = proposals.get(id);
              return p ? <ProposalCard key={id} proposal={p} plan={plan} /> : null;
            })}
            {i === messages.length - 1 && !busy && m.role === 'assistant' && m.quickReplies?.length ? (
              <div className="chip-row" role="group" aria-label="Respostas rápidas">
                {m.quickReplies.map((q) => (
                  <Chip key={q} onClick={() => void send(q)} disabled={!online}>
                    {q}
                  </Chip>
                ))}
              </div>
            ) : null}
          </div>
        ))}
        {busy && <TypingIndicator />}
        {error && <Notice tone="error">{error}</Notice>}
      </div>

      {!online && (
        <div className="chat__offline">
          <Notice tone="warn">Sem internet. O chat precisa de conexão; o resto do app funciona offline.</Notice>
        </div>
      )}

      {unseen && (
        <button type="button" className="chat__jump" onClick={jump} aria-label="Ir para as novas mensagens">
          <Icon icon={ArrowDown} size={20} /> Novas mensagens
        </button>
      )}

      <form
        className="chat__composer"
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
      >
        <textarea
          ref={area}
          className="input chat__input"
          rows={1}
          placeholder="Escreva sua mensagem…"
          aria-label="Mensagem"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          enterKeyHint="send"
        />
        {busy ? (
          <Button variant="secondary" icon={Square} aria-label="Cancelar" onClick={() => abort.current?.abort()} />
        ) : (
          <Button variant="primary" icon={Send} aria-label="Enviar" disabled={!text.trim() || !online} type="submit" />
        )}
      </form>

      <PreferencesSheet open={memory} onClose={() => setMemory(false)} />
      <BottomSheet
        open={confirmClear}
        auto
        title="Nova conversa?"
        onClose={() => setConfirmClear(false)}
        footer={
          <>
            <Button onClick={() => setConfirmClear(false)}>Cancelar</Button>
            <Button
              variant="primary"
              onClick={async () => {
                await clearChat();
                setConfirmClear(false);
              }}
            >
              Apagar conversa
            </Button>
          </>
        }
      >
        <p>As mensagens e o resumo saem daqui. As preferências que guardei continuam (você pode apagá-las em "O que lembro de você"). O plano não muda.</p>
      </BottomSheet>
    </div>
  );
}
