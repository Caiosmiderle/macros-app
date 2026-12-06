/**
 * Ponte com o app de iPhone (C.A.I. Superapp, repo cai-superapp), que abre este site numa
 * WKWebView e escuta `window.webkit.messageHandlers.imacros`. No navegador comum nada disso
 * existe e todas as funções viram nada.
 */
interface NativeHandler {
  postMessage(message: unknown): void;
}

function handler(): NativeHandler | null {
  const w = window as unknown as { webkit?: { messageHandlers?: { imacros?: NativeHandler } } };
  return w.webkit?.messageHandlers?.imacros ?? null;
}

/** true quando o site está dentro do app de iPhone. */
export const isNativeApp = (): boolean => handler() !== null;

export type NativeMessage =
  | { type: 'today'; summary: import('./nextMeal').TodaySummary | null; liveActivity: boolean }
  | { type: 'file'; filename: string; mime: string; text: string }
  | { type: 'backup'; filename: string; text: string };

export function postNative(message: NativeMessage): void {
  try {
    handler()?.postMessage(message);
  } catch {
    // A ponte some se o app fechar a página no meio; o site segue sem ela.
  }
}

/** Liga ou desliga a Live Activity "Próxima refeição" (só no app de iPhone). */
const LIVE_KEY = 'imacros.liveActivity';
export const liveActivityEnabled = (): boolean => localStorage.getItem(LIVE_KEY) !== '0';
export function setLiveActivityEnabled(on: boolean): void {
  localStorage.setItem(LIVE_KEY, on ? '1' : '0');
  window.dispatchEvent(new Event('imacros-live-activity'));
}
