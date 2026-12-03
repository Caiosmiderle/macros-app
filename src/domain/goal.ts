export type Goal = 'cut' | 'maintain' | 'bulk';

export const GOAL_LABEL: Record<Goal, string> = { cut: 'Perder gordura', maintain: 'Manter', bulk: 'Ganhar massa' };

/** Perfis antigos não têm objetivo: eram todos de perda. */
export const goalOf = (p: { goal?: Goal | null }): Goal => p.goal ?? 'cut';

/**
 * Ritmo na convenção interna do app: positivo = perda, negativo = ganho, 0 = manter.
 * O ritmo guardado no perfil é sempre a magnitude (% do peso por semana); o objetivo dá o sinal.
 */
export function signedPace(goal: Goal, pct: number): number {
  return goal === 'cut' ? pct : goal === 'bulk' ? -pct : 0;
}

/** Atalhos de ritmo sugeridos na tela de Perfil. */
export const PACE_PRESETS: Record<Exclude<Goal, 'maintain'>, { label: string; pct: number }[]> = {
  cut: [
    { label: '0,25–0,5%', pct: 0.4 },
    { label: '0,5–0,75% · indicado', pct: 0.6 },
    { label: 'até 1%', pct: 0.9 },
  ],
  bulk: [
    { label: 'até 0,25% · lean', pct: 0.2 },
    { label: '0,25–0,4% · indicado', pct: 0.3 },
    { label: 'até 0,5%', pct: 0.5 },
  ],
};

export const PHASE_LABEL: Record<Goal, string> = { cut: 'Cut', maintain: 'Manutenção', bulk: 'Bulk' };

/** Fase real, pelas calorias: dieta vs gasto estimado. Dentro de ±5% do gasto é manutenção. */
export function phaseFromCalories(kcal: number, tdee: number): { phase: Goal; diff: number } {
  const diff = kcal - tdee;
  const phase: Goal = Math.abs(diff) <= tdee * 0.05 ? 'maintain' : diff < 0 ? 'cut' : 'bulk';
  return { phase, diff };
}

/** Gordura a partir da qual ganhar massa tende a render bastante gordura junto (só informativo). */
export const BULK_BF_NOTE_PCT = { M: 20, F: 30 } as const;
