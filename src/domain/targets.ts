/** Metas auxiliares do dia (padrões editáveis no futuro; sempre determinísticas). */

/** Fibra: 14 g por 1000 kcal, com piso de 20 g. */
export function fiberTarget(kcal: number): number {
  return Math.max(20, Math.round((14 * kcal) / 1000));
}

/** Água: 35 ml por kg, arredondado para 50 ml. */
export function waterTarget(weightKg: number): number {
  return Math.round((35 * weightKg) / 50) * 50;
}
