import { postNative } from '../native/bridge';

let locks = 0;
let saved: { y: number; bodyStyle: string } | null = null;

/**
 * Trava a rolagem da página atrás de uma sheet. No iOS `overflow: hidden` no body não basta: o body vira
 * `position: fixed` na posição atual e a rolagem é restaurada ao soltar. Contador: sheets empilhadas não se atrapalham.
 */
export function lockScroll(): () => void {
  const main = document.querySelector<HTMLElement>('.shell__main');
  if (locks === 0) {
    saved = { y: main?.scrollTop ?? 0, bodyStyle: document.body.style.cssText };
    if (main) main.style.overflowY = 'hidden';
    postNative({ type: 'chrome', tabBar: false }); // a barra nativa não cobre o rodapé da sheet
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0 && saved) {
      if (main) {
        main.style.overflowY = '';
        main.scrollTop = saved.y;
      }
      saved = null;
      postNative({ type: 'chrome', tabBar: true });
    }
  };
}
