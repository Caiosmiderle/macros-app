/**
 * Ponte com o app de iPhone (C.A.I. Superapp, repo cai-superapp), que abre este site numa
 * WKWebView e escuta `window.webkit.messageHandlers.imacros`. No navegador comum nada disso
 * existe e todas as funções viram nada.
 */
interface NativeHandler {
  postMessage(message: unknown): void;
}

function handler(): NativeHandler | null {
  if (typeof window === 'undefined') return null; // testes e build fora do navegador
  const w = window as unknown as { webkit?: { messageHandlers?: { imacros?: NativeHandler } } };
  return w.webkit?.messageHandlers?.imacros ?? null;
}

/** true quando o site está dentro do app de iPhone. */
export const isNativeApp = (): boolean => handler() !== null;

export type NativeMessage =
  | { type: 'today'; summary: import('./nextMeal').TodaySummary | null; liveActivity: boolean }
  | { type: 'file'; filename: string; mime: string; text: string }
  | { type: 'backup'; filename: string; text: string }
  | { type: 'route'; path: string }
  | { type: 'haptic'; style: HapticStyle }
  | { type: 'chrome'; tabBar: boolean }
  | { type: 'requestWorkouts'; since: string }
  | { type: 'weight'; date: string; weightKg: number }
  | { type: 'requestKey' };

export type HapticStyle = 'light' | 'medium' | 'success' | 'warning' | 'selection';

export function postNative(message: NativeMessage): void {
  try {
    handler()?.postMessage(message);
  } catch {
    // A ponte some se o app fechar a página no meio; o site segue sem ela.
  }
}

/** Vibração do iPhone (o Safari não vibra); fora do app não faz nada. */
export function haptic(style: HapticStyle = 'light'): void {
  postNative({ type: 'haptic', style });
}

/**
 * true quando o app desenha a barra de abas nativa por cima da página. O app avisa antes de a página
 * carregar (`window.__caiTabBar`); uma versão do app sem a barra continua vendo a do site.
 */
export const nativeTabBar = (): boolean =>
  isNativeApp() && (window as unknown as { __caiTabBar?: boolean }).__caiTabBar === true;

/** Liga ou desliga a Live Activity "Próxima refeição" (só no app de iPhone). */
const LIVE_KEY = 'imacros.liveActivity';
export const liveActivityEnabled = (): boolean => localStorage.getItem(LIVE_KEY) !== '0';
export function setLiveActivityEnabled(on: boolean): void {
  localStorage.setItem(LIVE_KEY, on ? '1' : '0');
  window.dispatchEvent(new Event('imacros-live-activity'));
}
