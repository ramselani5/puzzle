// Pinpoint: five clue words, revealed one at a time, all belonging to one
// category. Name the category. The fewer clues you need, the better you score.
//
// Difficulty is editorial rather than computed — see categories.js — so this
// module is mostly about matching a typed guess generously enough that a
// player who clearly knows the answer is never told they are wrong.

export const MAX_CLUES = 5

/** Fold a guess down to bare letters so punctuation and spacing never matter. */
export function normalise(text) {
  return (text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Collapse the whole trailing run of s's rather than a single one. Applied to
 * both the guess and the keyword, this makes "chess", "chesss" and "chesses"
 * agree — stripping exactly one s instead left the keyword at "ches" while a
 * typo'd guess stayed at "chess", and they no longer matched.
 */
const singular = (word) => (word.length > 3 ? word.replace(/s+$/, '') : word)

/**
 * Does this guess name the category?
 *
 * Deliberately lenient: a player typing "clouds", "types of cloud" or
 * "cloud formations" all clearly know the answer, and being told otherwise is
 * the worst possible outcome in a guessing game. A guess matches if any
 * accepted keyword appears in it, or if the guess appears in a keyword, with
 * trailing plurals ignored on both sides.
 */
export function matches(guess, category) {
  const clean = normalise(guess)
  if (!clean) return false

  const words = clean.split(' ').map(singular)
  const haystack = ' ' + words.join(' ') + ' '

  for (const keyword of category.a) {
    const key = normalise(keyword)
    const keyWords = key.split(' ').map(singular)
    const needle = ' ' + keyWords.join(' ') + ' '

    if (haystack.includes(needle)) return true
    if (needle.includes(haystack.trim()) && clean.length >= 3) return true
  }

  // Also accept the full category name, however it is phrased.
  const name = normalise(category.c)
  if (name && (clean === name || name.includes(clean)) && clean.length >= 4) return true

  return false
}

/** Score out of 5: naming it on the first clue is worth the most. */
export function scoreFor(cluesUsed) {
  return Math.max(0, MAX_CLUES + 1 - cluesUsed)
}

export function shareGrid(cluesUsed, won) {
  const squares = Array.from({ length: MAX_CLUES }, (_, i) =>
    i === cluesUsed - 1 && won ? '🟩' : i < cluesUsed ? '🟥' : '⬜',
  )
  return squares.join('')
}

/* -------------------------------------------------------------- generator */

import { CATEGORIES } from './categories.js'

let pools = null
function getPools() {
  if (pools) return pools
  pools = { 1: [], 2: [], 3: [], 4: [], 5: [] }
  for (const category of CATEGORIES) pools[category.d].push(category)
  return pools
}

export function generate(rng, difficulty = 3) {
  const byLevel = getPools()
  const pool = byLevel[difficulty]?.length ? byLevel[difficulty] : CATEGORIES
  const category = pool[rng.int(pool.length)]

  // Decoys for the "I give up" reveal and for nudging a stuck player; drawn
  // from other categories so they are plausible but wrong.
  const decoys = rng
    .shuffle(CATEGORIES.filter((c) => c.c !== category.c))
    .slice(0, 3)
    .map((c) => c.c)

  return {
    game: 'pinpoint',
    category: category.c,
    clues: category.w,
    accept: category.a,
    options: rng.shuffle([category.c, ...decoys]),
    difficulty: category.d,
  }
}
