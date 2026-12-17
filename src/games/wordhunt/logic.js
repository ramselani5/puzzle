// Word Hunt: find the hidden five-letter word in six guesses.
//
// Difficulty here cannot come from a solver — there is nothing to deduce, only
// to guess — so it is modelled from the properties that actually make a word
// hard to corner:
//
//   - repeated letters, which waste a guess and hide information
//   - rare letters, which players reach for last
//   - few vowels, giving the early guesses less to bite on
//   - a large "neighbourhood": how many other real words differ in just one
//     position. This is the -IGHT trap — once you know _IGHT you may still
//     have eight candidates and only two guesses left.

import { ANSWERS } from './answers.js'
import { ALLOWED } from './allowed.js'

export const LENGTH = 5
export const MAX_GUESSES = 6

const RARE = new Set(['j', 'q', 'x', 'z', 'v', 'k', 'w'])
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u'])

/**
 * For each position, how many dictionary words share the other four letters.
 * Built once and memoised: 16,000 words times five positions is fast, but not
 * something to repeat per puzzle.
 */
let neighbourIndex = null
function getNeighbourIndex() {
  if (neighbourIndex) return neighbourIndex
  neighbourIndex = Array.from({ length: LENGTH }, () => new Map())
  for (const word of ALLOWED) {
    for (let i = 0; i < LENGTH; i++) {
      const key = word.slice(0, i) + '.' + word.slice(i + 1)
      const map = neighbourIndex[i]
      map.set(key, (map.get(key) ?? 0) + 1)
    }
  }
  return neighbourIndex
}

export function neighbourCount(word) {
  const index = getNeighbourIndex()
  let total = 0
  for (let i = 0; i < LENGTH; i++) {
    const key = word.slice(0, i) + '.' + word.slice(i + 1)
    total += (index[i].get(key) ?? 1) - 1 // exclude the word itself
  }
  return total
}

export function difficultyScore(word) {
  const distinct = new Set(word).size
  const rare = [...word].filter((ch) => RARE.has(ch)).length
  const vowels = [...word].filter((ch) => VOWELS.has(ch)).length

  return (
    (LENGTH - distinct) * 4 + // a repeated letter is the single biggest factor
    rare * 2 +
    Math.max(0, 2 - vowels) * 3 +
    neighbourCount(word) * 0.45
  )
}

// The measured quintiles of the curated answer list (scores run 0 to 17.3),
// so each difficulty draws from a pool of roughly 210 words rather than the
// lopsided split that round-number thresholds produced.
// tools/check-words.mjs prints the current spread.
const BANDS = [3.2, 4.9, 6.7, 8.9]

export function rateDifficulty(word) {
  const score = difficultyScore(word)
  for (let i = 0; i < BANDS.length; i++) if (score < BANDS[i]) return i + 1
  return 5
}

let byDifficulty = null
function getPools() {
  if (byDifficulty) return byDifficulty
  byDifficulty = { 1: [], 2: [], 3: [], 4: [], 5: [] }
  for (const word of ANSWERS) byDifficulty[rateDifficulty(word)].push(word)
  return byDifficulty
}

/* ---------------------------------------------------------------- scoring */

/**
 * Green / yellow / grey for a guess, handling repeated letters the way players
 * expect: exact matches are claimed first, then each remaining letter can only
 * go yellow while unmatched copies of it are left in the answer.
 */
export function scoreGuess(guess, answer) {
  const result = new Array(LENGTH).fill('absent')
  const left = new Map()

  for (let i = 0; i < LENGTH; i++) {
    if (guess[i] === answer[i]) result[i] = 'correct'
    else left.set(answer[i], (left.get(answer[i]) ?? 0) + 1)
  }

  for (let i = 0; i < LENGTH; i++) {
    if (result[i] === 'correct') continue
    const remaining = left.get(guess[i]) ?? 0
    if (remaining > 0) {
      result[i] = 'present'
      left.set(guess[i], remaining - 1)
    }
  }

  return result
}

export function isValidGuess(word) {
  return word.length === LENGTH && ALLOWED.has(word.toLowerCase())
}

/** In hard mode every revealed hint must be reused. Returns a reason, or null. */
export function hardModeViolation(guess, previousGuesses, answer) {
  for (const previous of previousGuesses) {
    const marks = scoreGuess(previous, answer)
    for (let i = 0; i < LENGTH; i++) {
      if (marks[i] === 'correct' && guess[i] !== previous[i]) {
        return `Letter ${i + 1} must be ${previous[i].toUpperCase()}`
      }
      if (marks[i] === 'present' && !guess.includes(previous[i])) {
        return `Guess must contain ${previous[i].toUpperCase()}`
      }
    }
  }
  return null
}

/** Letter states for the on-screen keyboard; green beats yellow beats grey. */
export function keyboardState(guesses, answer) {
  const rank = { absent: 1, present: 2, correct: 3 }
  const state = {}
  for (const guess of guesses) {
    const marks = scoreGuess(guess, answer)
    for (let i = 0; i < LENGTH; i++) {
      const ch = guess[i]
      if (!state[ch] || rank[marks[i]] > rank[state[ch]]) state[ch] = marks[i]
    }
  }
  return state
}

/** The emoji grid everyone pastes into the group chat. */
export function shareGrid(guesses, answer) {
  const glyph = { correct: '🟩', present: '🟨', absent: '⬜' }
  return guesses.map((g) => scoreGuess(g, answer).map((m) => glyph[m]).join('')).join('\n')
}

/* -------------------------------------------------------------- generator */

// A light scramble so the answer is not sitting in plain sight in the network
// tab or in localStorage. This is a courtesy against accidental spoilers, not
// security — anyone who wants to peek still can.
const rot13 = (text) =>
  text.replace(/[a-z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 97 + 13) % 26) + 97))

export const revealAnswer = (puzzle) => rot13(puzzle.token)

export function generate(rng, difficulty = 3) {
  const pools = getPools()
  const pool = pools[difficulty]?.length ? pools[difficulty] : ANSWERS
  const word = pool[rng.int(pool.length)]

  return {
    game: 'wordhunt',
    length: LENGTH,
    maxGuesses: MAX_GUESSES,
    token: rot13(word),
    difficulty: rateDifficulty(word),
  }
}
