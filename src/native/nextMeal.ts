import type { Meal } from '../db/schemas';

export interface TodaySummary {
  date: string;
  kcalEaten: number;
  kcalTarget: number | null;
  proteinEaten: number;
  proteinTarget: number | null;
  /** Próxima refeição ainda não feita (nem lançada nem pulada); null quando o dia acabou. */
  next: { id: string; name: string; time: string } | null;
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/**
 * A próxima refeição do dia: a primeira, em ordem de horário, que ainda não foi feita e cujo
 * horário não passou há mais de `toleranceMin` (atrasada um pouco ainda conta como próxima).
 */
export function nextMeal(meals: Meal[], done: Set<string>, nowMin: number, toleranceMin = 120): Meal | null {
  const pending = [...meals]
    .sort((a, b) => minutes(a.time) - minutes(b.time))
    .filter((m) => !done.has(m.id) && minutes(m.time) >= nowMin - toleranceMin);
  return pending[0] ?? null;
}
