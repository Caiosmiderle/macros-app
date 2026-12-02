import { useCallback, useLayoutEffect, useRef, useState } from 'react';

const NEAR_BOTTOM_PX = 80;

/**
 * Segue a saída do chat (rola para o fim quando chega mensagem) e SOLTA quando o usuário rola para cima:
 * aí aparece "novas mensagens" em vez de puxar a tela de volta.
 */
export function usePinnedScroll(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const [unseen, setUnseen] = useState(false);

  const toBottom = useCallback((smooth: boolean) => {
    const el = ref.current;
    if (!el) return;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }, []);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    if (pinned.current) setUnseen(false);
  }, []);

  useLayoutEffect(() => {
    if (pinned.current) toBottom(true);
    else setUnseen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const jump = useCallback(() => {
    pinned.current = true;
    setUnseen(false);
    toBottom(true);
  }, [toBottom]);

  return { ref, onScroll, unseen, jump };
}
