/**
 * Travas de app nativo: sem zoom (inclusive no iOS, que ignora user-scalable=no),
 * sem menu de contexto por toque longo fora dos campos de texto.
 * A seleção de texto é bloqueada por CSS (base.css).
 */
const EDITABLE = 'input, textarea, [contenteditable="true"]';

export function installNativeLocks(root: Document = document): () => void {
  const block = (e: Event) => e.preventDefault();
  const opts: AddEventListenerOptions = { passive: false };

  const onTouchMove = (e: TouchEvent) => {
    if (e.touches.length > 1) e.preventDefault();
  };
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) e.preventDefault();
  };
  const onContextMenu = (e: Event) => {
    const t = e.target as Element | null;
    if (!t?.closest?.(EDITABLE)) e.preventDefault();
  };
  const onDragStart = (e: Event) => {
    if ((e.target as Element | null)?.tagName === 'IMG') e.preventDefault();
  };

  root.addEventListener('gesturestart', block, opts);
  root.addEventListener('gesturechange', block, opts);
  root.addEventListener('gestureend', block, opts);
  root.addEventListener('touchmove', onTouchMove, opts);
  root.addEventListener('wheel', onWheel, opts);
  root.addEventListener('contextmenu', onContextMenu);
  root.addEventListener('dragstart', onDragStart);

  return () => {
    root.removeEventListener('gesturestart', block);
    root.removeEventListener('gesturechange', block);
    root.removeEventListener('gestureend', block);
    root.removeEventListener('touchmove', onTouchMove);
    root.removeEventListener('wheel', onWheel);
    root.removeEventListener('contextmenu', onContextMenu);
    root.removeEventListener('dragstart', onDragStart);
  };
}
