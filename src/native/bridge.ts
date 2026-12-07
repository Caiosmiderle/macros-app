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
  // liveActivity sempre false: o Caio não quer a Live Activity do imacros (07/12/2026). O campo
  // fica porque o C.A.I. build-6 liga a atividade quando ele falta; o resumo agora vai para o widget.
  | { type: 'today'; summary: import('./nextMeal').TodaySummary | null; liveActivity: false }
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

