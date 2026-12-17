// The weekday difficulty curve.
//
// Kept free of any browser dependency so the offline generator in tools/ and
// the app itself grade puzzles identically — a puzzle generated on a laptop
// and one generated in the browser for the same date come out the same.

import { weekday } from './date.js'

/**
 * Sunday-first. Monday opens gently and the week builds to a hard Saturday,
 * with Sunday sitting mid-pack — the shape the big daily puzzles use, because
 * it rewards showing up all week rather than cherry-picking a day.
 */
export const CURVE = [3, 1, 2, 2, 3, 4, 5]

export function difficultyForDate(dateKey) {
  return CURVE[weekday(dateKey)]
}

export const DIFFICULTY_LABELS = {
  1: 'Gentle',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Fiendish',
}
