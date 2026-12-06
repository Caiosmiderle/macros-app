import { describe, expect, it } from 'vitest';
import { nextMeal } from './nextMeal';

const meals = [
  { id: 'jantar', name: 'Jantar', time: '20:00' },
  { id: 'cafe', name: 'Café', time: '07:30' },
  { id: 'almoco', name: 'Almoço', time: '12:30' },
];

describe('nextMeal', () => {
  it('pega a primeira não feita pelo horário', () => {
    expect(nextMeal(meals, new Set(), 6 * 60)?.id).toBe('cafe');
    expect(nextMeal(meals, new Set(['cafe']), 8 * 60)?.id).toBe('almoco');
  });

  it('atrasada até a tolerância ainda é a próxima', () => {
    expect(nextMeal(meals, new Set(['cafe']), 14 * 60)?.id).toBe('almoco');
    expect(nextMeal(meals, new Set(['cafe']), 15 * 60)?.id).toBe('jantar');
  });

  it('sem refeição pendente devolve null', () => {
    expect(nextMeal(meals, new Set(['cafe', 'almoco', 'jantar']), 9 * 60)).toBeNull();
    expect(nextMeal(meals, new Set(), 23 * 60)).toBeNull();
  });
});
