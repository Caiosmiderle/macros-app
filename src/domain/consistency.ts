/** Matemática pura dos cartões de constância e distribuição (sem interface). */

export interface MacroGrams {
  proteinG: number;
  carbG: number;
  fatG: number;
}

export interface MacroShare {
  proteinPct: number;
  carbPct: number;
  fatPct: number;
  /** kcal vindas dos macros (4·P + 4·C + 9·G). */
  kcal: number;
}

/**
 * Participação de cada macro nas calorias (4/4/9), em % inteiros que somam exatamente 100
 * (maior resto). Sem dados (tudo zero) → null.
 */
export function macroShare(m: MacroGrams): MacroShare | null {
  const kp = Math.max(0, m.proteinG) * 4;
  const kc = Math.max(0, m.carbG) * 4;
  const kf = Math.max(0, m.fatG) * 9;
  const total = kp + kc + kf;
  if (total <= 0) return null;
  const raw = [kp, kc, kf].map((k) => (k / total) * 100);
  const floor = raw.map(Math.floor);
  let left = 100 - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, rem: r - floor[i] })).sort((a, b) => b.rem - a.rem);
  for (const o of order) {
    if (left <= 0) break;
    floor[o.i] += 1;
    left -= 1;
  }
  return { proteinPct: floor[0], carbPct: floor[1], fatPct: floor[2], kcal: total };
}

export type HeatLevel = 0 | 1 | 2;

/** 0 = sem registro · 1 = registrou, fora da faixa · 2 = dentro de ±tolerância da meta. */
export function adherenceLevel(kcal: number | null, target: number | null, tolerance = 0.1): HeatLevel {
  if (kcal == null) return 0;
  if (target == null || target <= 0) return 1;
  return Math.abs(kcal - target) <= target * tolerance ? 2 : 1;
}

export interface HeatCell {
  date: string;
  level: HeatLevel;
  /** Dia do mês (rótulo da célula). */
  day: number;
}

/** Dia da semana (0 = domingo) de uma data ISO, sem fuso. */
export function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Linhas de 7 colunas (domingo a sábado); a primeira linha é preenchida com null até o dia da semana inicial. */
export function heatRows(cells: HeatCell[]): (HeatCell | null)[][] {
  if (cells.length === 0) return [];
  const padded: (HeatCell | null)[] = [...Array<null>(weekdayOf(cells[0].date)).fill(null), ...cells];
  const rows: (HeatCell | null)[][] = [];
  for (let i = 0; i < padded.length; i += 7) {
    const row = padded.slice(i, i + 7);
    while (row.length < 7) row.push(null);
    rows.push(row);
  }
  return rows;
}
