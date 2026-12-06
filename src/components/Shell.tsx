import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { nativeTabBar } from '../native/bridge';
import { NavBar } from '../ui';
import { BackupReminder } from './BackupReminder';
import { ErrorBoundary } from './ErrorBoundary';

const TEXT_TYPES = new Set(['text', 'search', 'number', 'email', 'tel', 'url', 'password', '']);

/** Elemento que abre o teclado virtual (campo de texto, número ou textarea; data/checkbox não abrem). */
function opensKeyboard(el: Element | null): boolean {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly;
  if (el instanceof HTMLInputElement) return !el.readOnly && TEXT_TYPES.has(el.type);
  return el instanceof HTMLElement && el.isContentEditable;
}

/**
 * Acompanha o teclado virtual. No iOS (inclusive instalado) a janela de layout não encolhe: só a visualViewport.
 * Por isso o shell é fixo, ocupa a altura visível e acompanha o deslocamento (--vvt). A barra inferior some
 * enquanto um campo de texto tem foco, sem depender de limiar de altura (que falhava no iPhone).
 */
function useVisualViewport() {
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    let focused = opensKeyboard(document.activeElement);
    let blurTimer: number | undefined;
    const apply = () => {
      if (vv) {
        root.style.setProperty('--vvh', `${vv.height}px`);
        root.style.setProperty('--vvt', `${vv.offsetTop}px`);
      }
      const shrunk = vv ? window.innerHeight - vv.height > 120 : false;
      root.classList.toggle('kb-open', focused || shrunk);
    };
    const settle = () => {
      // Espera antes de devolver a barra: trocar de campo não deve piscar, e tocar num botão (ex.: Enviar) com o
      // teclado aberto tira o foco no toque; se o layout mexesse nesse instante, o dedo soltaria fora do botão.
      window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        focused = opensKeyboard(document.activeElement);
        apply();
        if (!focused) window.scrollTo(0, 0);
      }, 400);
    };
    const onFocusIn = (e: FocusEvent) => {
      if (opensKeyboard(e.target as Element)) {
        window.clearTimeout(blurTimer);
        focused = true;
        apply();
        window.scrollTo(0, 0);
      } else {
        settle(); // foco foi para um botão/link: a barra só volta depois do toque terminar
      }
    };
    const onFocusOut = settle;
    const onViewport = () => {
      apply();
      if (focused) window.scrollTo(0, 0);
    };
    apply();
    vv?.addEventListener('resize', onViewport);
    vv?.addEventListener('scroll', onViewport);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      window.clearTimeout(blurTimer);
      vv?.removeEventListener('resize', onViewport);
      vv?.removeEventListener('scroll', onViewport);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      root.style.removeProperty('--vvh');
      root.style.removeProperty('--vvt');
      root.classList.remove('kb-open');
    };
  }, []);
}

export function Shell() {
  useVisualViewport();
  const { pathname } = useLocation();
  const chat = pathname === '/chat';
  const native = nativeTabBar();
  useEffect(() => {
    // No app de iPhone a barra de abas é nativa (vidro) e fica por cima da página.
    document.documentElement.classList.toggle('native-tabbar', native);
  }, [native]);
  useEffect(() => {
    // o aviso (snackbar) não pode cobrir o campo de mensagem do chat
    document.documentElement.classList.toggle('route-chat', chat);
    return () => document.documentElement.classList.remove('route-chat');
  }, [chat]);
  return (
    <div className="shell">
      <main className={`shell__main ${chat ? 'shell__main--chat' : ''}`}>
        <div className={`screen ${chat ? 'screen--chat' : ''}`}>
          {!chat && <BackupReminder />}
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
      {!native && <NavBar />}
    </div>
  );
}
