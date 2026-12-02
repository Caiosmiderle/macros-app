/** Matemática dos gráficos (SVG próprio, sem biblioteca): escalas, marcas "bonitas" e caminho com lacunas. */

export interface Scale {
  (v: number): number;
  domain: [number, number];
}

export function scaleLinear(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0;
  const f = ((v: number) => (span === 0 ? (r0 + r1) / 2 : r0 + ((v - d0) / span) * (r1 - r0))) as Scale;
  f.domain = domain;
  return f;
}

/** Marcas de eixo com passos "redondos" (1, 2, 5 × 10ⁿ) cobrindo [min, max]. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const rough = (max - min) / Math.max(1, count);
  const pow = 10 ** Math.floor(Math.log10(rough));
  const f = rough / pow;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) out.push(Math.round(v / step) * step);
  return out;
}

export interface Pt {
  x: number;
  y: number | null;
}

/** Caminho SVG de uma linha; pontos sem valor (y = null) quebram a linha em vez de ligar por cima do vazio. */
export function linePath(points: Pt[]): string {
  let d = '';
  let pen = false;
  for (const p of points) {
    if (p.y == null || !Number.isFinite(p.y)) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${round(p.x)},${round(p.y)} `;
    pen = true;
  }
  return d.trim();
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Domínio do eixo Y com folga (nunca colapsa quando todos os valores são iguais). */
export function paddedDomain(values: number[], padRatio = 0.08, minSpan = 1): [number, number] {
  const v = values.filter((n) => Number.isFinite(n));
  if (!v.length) return [0, 1];
  let lo = Math.min(...v);
  let hi = Math.max(...v);
  if (hi - lo < minSpan) {
    const mid = (hi + lo) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
  }
  const pad = (hi - lo) * padRatio;
  return [lo - pad, hi + pad];
}

/** Índice do ponto mais próximo de um x (para leitura por toque). */
export function nearestIndex(xs: number[], x: number): number {
  let best = -1;
  let bd = Infinity;
  xs.forEach((v, i) => {
    const d = Math.abs(v - x);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
