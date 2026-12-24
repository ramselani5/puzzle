// Where a puzzle comes from.
//
// The daily puzzle is looked up in Supabase first, so puzzles can be curated,
// retuned or hand-authored without redeploying the site. If that table has no
// row for today — or Supabase is not configured at all — the same generator
// runs locally against a seed derived from the date, which gives every player
// the identical board anyway. The site therefore works before the backend
// exists, and keeps working if it goes down.
//
// Practice puzzles are unlimited and always generated locally. Their seed is the
// date, the difficulty and a running number, so practice 1, 2, 3... of a day are
// the same boards on every device, and a fresh set arrives with each new day.

import { makeRng } from './rng.js'
import { fetchPuzzle } from './supabase.js'
import { difficultyForDate, DIFFICULTY_LABELS } from './difficulty.js'

export { difficultyForDate, DIFFICULTY_LABELS }

export async function getDailyPuzzle(game, dateKey) {
  const difficulty = difficultyForDate(dateKey)

  const remote = await fetchPuzzle(game.id, dateKey).catch(() => null)
  if (remote) return { ...remote, source: 'remote' }

  const rng = makeRng(`${game.id}:${dateKey}`)
  return { ...game.generate(rng, difficulty), source: 'local' }
}

export function getPracticePuzzle(game, dateKey, difficulty, number) {
  const rng = makeRng(`${game.id}:${dateKey}:practice:${difficulty}:${number}`)
  return { ...game.generate(rng, difficulty), source: 'practice' }
}
