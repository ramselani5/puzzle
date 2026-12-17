// Wend: six scrambled letters hide a six-letter word. Tap letters to spell
// words; any real word you can make counts as a bonus find, but the round is
// won by finding a word that uses all six.
//
// Like Word Hunt there is no solver to measure difficulty against, so it is
// modelled from what makes an anagram hard to see:
//
//   - more distinct letters means more arrangements to sift through
//   - no familiar ending (-er, -ly, -ing ...) to anchor on
//   - very few or very many vowels, which hide the word's syllable shape
//   - awkward letters that rarely sit where you first put them
//
// The bands are the quintiles of the target list itself, computed once, so
// each level draws from about a fifth of the words however the list grows.

import { TARGETS, SHORT } from './words.js'
import { ANSWERS } from '../wordhunt/answers.js'

export const LENGTH = 6
export const MIN_WORD = 3
/** Revealing all six would hand over the answer, so hints stop one short. */
export const MAX_HINTS = LENGTH - 1

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u'])
const AWKWARD = new Set(['j', 'q', 'x', 'z', 'v', 'k', 'w', 'y'])
const ANCHORS = ['ing', 'er', 'ed', 'ly', 'en', 'le', 'al', 'on', 're', 'un', 'in', 'ex']

export const DICTIONARY = new Set([...SHORT, ...ANSWERS, ...TARGETS])
const TARGET_SET = new Set(TARGETS)

/* ---------------------------------------------------------------- letters */

function counts(word) {
  const map = new Map()
  for (const ch of word) map.set(ch, (map.get(ch) ?? 0) + 1)
  return map
}

/** Whether word can be spelled from the rack, using each tile at most once. */
export function canSpell(word, rack) {
  const have = counts(rack.join ? rack.join('') : rack)
  for (const [ch, n] of counts(word)) if ((have.get(ch) ?? 0) < n) return false
  return true
}

const sameLetters = (a, b) => a.length === b.length && [...a].sort().join('') === [...b].sort().join('')

/**
 * A word wins if it uses every tile and is a real six-letter word. Accepting
 * any such anagram matters: if the target is LISTEN, typing SILENT is just as
 * correct and it would be maddening to be told otherwise.
 */
export function isWinningWord(word, target) {
  return word === target || (sameLetters(word, target) && TARGET_SET.has(word))
}

/** Every dictionary word the rack can make, shortest first then A to Z. */
export function wordsFrom(rack) {
  const out = []
  for (const word of DICTIONARY) {
    if (word.length >= MIN_WORD && word.length <= LENGTH && canSpell(word, rack)) out.push(word)
  }
  return out.sort((a, b) => a.length - b.length || a.localeCompare(b))
}

/** What happens when a word is submitted: 'win', 'bonus', 'repeat', or a reason it was refused. */
export function judge(word, target, found) {
  if (word.length < MIN_WORD) return { kind: 'short' }
  if (isWinningWord(word, target)) return { kind: 'win' }
  if (!DICTIONARY.has(word)) return { kind: 'unknown' }
  if (found.includes(word)) return { kind: 'repeat' }
  return { kind: 'bonus' }
}

/* ------------------------------------------------------------- difficulty */

export function difficultyScore(word) {
  const letters = [...word]
  const distinct = new Set(letters).size
  const vowels = letters.filter((ch) => VOWELS.has(ch)).length
  const awkward = letters.filter((ch) => AWKWARD.has(ch)).length
  const anchored = ANCHORS.some((a) => word.endsWith(a) || word.startsWith(a))

  return (
    distinct * 1.2 +
    (anchored ? 0 : 2.5) +
    (vowels <= 1 ? 1.5 : 0) +
    (vowels >= 4 ? 1 : 0) +
    awkward * 0.6
  )
}

let bands = null
function getBands() {
  if (bands) return bands
  const scores = TARGETS.map(difficultyScore).sort((a, b) => a - b)
  bands = [0.2, 0.4, 0.6, 0.8].map((q) => scores[Math.floor(q * scores.length)])
  return bands
}

export function rateDifficulty(word) {
  const score = difficultyScore(word)
  const cut = getBands()
  for (let i = 0; i < cut.length; i++) if (score < cut[i]) return i + 1
  return 5
}

let pools = null
function getPools() {
  if (pools) return pools
  pools = { 1: [], 2: [], 3: [], 4: [], 5: [] }
  for (const word of TARGETS) pools[rateDifficulty(word)].push(word)
  return pools
}

export const poolSizes = () => Object.fromEntries(Object.entries(getPools()).map(([d, p]) => [d, p.length]))

/* ---------------------------------------------------------------- sharing */

/** 🟩 per letter found unaided, 🟨 per letter given away by a hint. */
export function shareGrid(hints, bonus, won) {
  if (!won) return `${'⬛'.repeat(LENGTH)}\n${bonus} bonus`
  return `${'🟨'.repeat(hints)}${'🟩'.repeat(LENGTH - hints)}\n${bonus} bonus`
}

/* -------------------------------------------------------------- generator */

// Same light scramble as Word Hunt, so the answer is not in plain sight in
// localStorage or the network tab. A courtesy against spoilers, not security.
const rot13 = (text) =>
  text.replace(/[a-z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 97 + 13) % 26) + 97))

export const revealAnswer = (puzzle) => rot13(puzzle.token)

/** Shuffle until the rack does not already spell a winning word. */
export function scramble(word, rng) {
  let rack = rng.shuffle([...word])
  for (let tries = 0; tries < 20 && isWinningWord(rack.join(''), word); tries++) rack = rng.shuffle([...word])
  return rack
}

export function generate(rng, difficulty = 3) {
  const pool = getPools()[difficulty]
  const word = pool?.length ? rng.pick(pool) : rng.pick(TARGETS)
  const rack = scramble(word, rng)

  return {
    game: 'wend',
    length: LENGTH,
    rack,
    token: rot13(word),
    // Counted once here so the page can show "3 of 17" without scanning the
    // dictionary on every render.
    bonusTotal: wordsFrom(rack).filter((w) => !isWinningWord(w, word)).length,
    difficulty: rateDifficulty(word),
  }
}
