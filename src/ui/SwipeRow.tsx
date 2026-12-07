import { useRef, useState, type ReactNode, type PointerEvent } from 'react';

const OPEN_PX = 96; // largura da ação revelada
const START_PX = 10; // movimento mínimo para virar arrasto horizontal

interface Props {
  children: ReactNode;
  /** Texto do botão revelado (ex.: "Excluir"). */
  actionLabel: string;
  onAction: () => void;
  tone?: 'danger' | 'accent';
}

/**
 * Linha deslizável: arrastar para a esquerda revela uma ação. É só um atalho: toda linha também precisa de um
 * caminho visível (aqui, tocar na linha abre a edição, onde a mesma ação existe). Rolagem vertical não é afetada.
 */
export function SwipeRow({ children, actionLabel, onAction, tone = 'danger' }: Props) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; base: number; locked: boolean } | null>(null);
  const open = dx <= -OPEN_PX / 2;
  const justDragged = useRef(false); // o clique que o mouse gera ao soltar o arrasto não conta como toque

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, base: open ? -OPEN_PX : 0, locked: false };
  };
  const move = (e: PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (!s.locked) {
      if (Math.abs(mx) < START_PX) return;
      if (Math.abs(my) > Math.abs(mx)) {
        start.current = null; // era rolagem
        return;
      }
      s.locked = true;
      setDragging(true);
    }
    setDx(Math.max(-OPEN_PX, Math.min(0, s.base + mx)));
  };
  const end = () => {
    const s = start.current;
    start.current = null;
    if (!s?.locked) return;
    justDragged.current = true;
    window.setTimeout(() => (justDragged.current = false), 80);
    setDragging(false);
    setDx((cur) => (cur <= -OPEN_PX / 2 ? -OPEN_PX : 0));
  };

  return (
    <div className="swipe">
      <button
        type="button"
        className={`swipe__action swipe__action--${tone} ${dragging ? 'swipe__action--drag' : ''}`}
        // Só a parte já revelada: o cartão é de vidro (translúcido) e a ação não pode aparecer por trás da linha.
        style={{ width: Math.max(0, -dx), visibility: dx === 0 && !dragging ? 'hidden' : 'visible' }}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        onClick={() => {
          setDx(0);
          onAction();
        }}
      >
        {actionLabel}
      </button>
      <div
        className={`swipe__content ${dragging ? 'swipe__content--drag' : ''}`}
        style={{ transform: `translateX(${dx}px)` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onClickCapture={(e) => {
          if (justDragged.current) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          // linha aberta: o primeiro toque só fecha
          if (open) {
            e.preventDefault();
            e.stopPropagation();
            setDx(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
