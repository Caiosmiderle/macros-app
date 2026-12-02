const nf = (d: number) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const cache = new Map<number, Intl.NumberFormat>();
function f(d: number) {
  let x = cache.get(d);
  if (!x) cache.set(d, (x = nf(d)));
  return x;
}

/** 1234.5 → "1.234,5" */
export function fmt(n: number, decimals = 0): string {
  return f(decimals).format(n);
}

/** +12 / −3 / 0 com sinal explícito (tom neutro; a cor é decidida por quem usa). */
export function fmtSigned(n: number, decimals = 0): string {
  const r = Number(n.toFixed(decimals));
  if (r === 0) return fmt(0, decimals);
  return `${r > 0 ? '+' : '−'}${fmt(Math.abs(r), decimals)}`;
}

/** Aceita "86,5", "86.5" ou vazio. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function formatDateLong(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(y, m - 1, d),
  );
}

export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }).format(
    new Date(y, m - 1, d),
  );
}

const trimCache = new Map<number, Intl.NumberFormat>();
/** Até `maxDecimals` casas, sem zeros inúteis: 175 → "175", 12.5 → "12,5". */
export function fmtTrim(n: number, maxDecimals = 1): string {
  let x = trimCache.get(maxDecimals);
  if (!x) trimCache.set(maxDecimals, (x = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: maxDecimals })));
  return x.format(n);
}
