import type { TextSize } from '../db/settings';

const LS_KEY = 'macros.textSize';
const VALID: TextSize[] = ['small', 'normal', 'large'];

export function applyTextSize(size: TextSize): void {
  document.documentElement.dataset.textSize = size;
  try {
    localStorage.setItem(LS_KEY, size);
  } catch {
    /* localStorage pode estar indisponível; o valor oficial fica no IndexedDB */
  }
}

/** Aplica o tamanho salvo antes do 1º render, para não piscar. */
export function applyStoredTextSize(): void {
  let size: TextSize = 'normal';
  try {
    const v = localStorage.getItem(LS_KEY) as TextSize | null;
    if (v && VALID.includes(v)) size = v;
  } catch {
    /* ignora */
  }
  document.documentElement.dataset.textSize = size;
}
