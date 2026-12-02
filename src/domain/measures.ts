export interface Measure {
  /** Rótulo da medida caseira ("colher de sopa", "unidade"). */
  name: string;
  /** Gramas (ou ml) de UMA medida. */
  grams: number;
}

/** Gramas de `qty` medidas. */
export const gramsFromMeasure = (m: Measure, qty: number): number => m.grams * qty;

const nf = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/** "2 colheres de sopa" não é gerado: guardamos o texto como "2 × colher de sopa" para ficar fiel ao rótulo. */
export function measureText(m: Measure, qty: number): string {
  return `${nf.format(qty)} × ${m.name}`;
}
