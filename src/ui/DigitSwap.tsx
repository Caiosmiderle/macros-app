import { useEffect, useRef } from 'react';
import { fmt } from '../lib/format';

/**
 * Número em que só os dígitos que mudam entram deslizando (≤ 200 ms). Não anima na 1ª exibição nem com
 * reduced-motion (a regra global já zera a duração). Para valores que saltam de 1 em 1 (contadores).
 */
export function DigitSwap({ value, decimals = 0, className }: { value: number; decimals?: number; className?: string }) {
  const text = fmt(value, decimals);
  const prev = useRef(text);
  const changed = (i: number) => {
    // compara da direita para a esquerda: 9 → 10 troca os dois dígitos, 10 → 11 só o último
    const p = prev.current;
    return p !== text && p[p.length - 1 - i] !== text[text.length - 1 - i];
  };
  useEffect(() => {
    prev.current = text;
  }, [text]);
  return (
    <span className={`digits ${className ?? ''}`}>
      {text.split('').map((c, idx) => {
        const fromRight = text.length - 1 - idx;
        return (
          <span key={`${fromRight}:${c}`} className={`digits__c ${changed(fromRight) ? 'digits__c--in' : ''}`}>
            {c}
          </span>
        );
      })}
    </span>
  );
}
