// Wend: themed words wind through a 6×6 grid of letters. Trace each word
// through neighbouring squares (up, down, left, right); a word that matches
// locks in its own colour. Find every word to finish. Squares no word uses
// are greyed out from the start, so the board shows how much room is left.
//
// Pure logic, no React — the same code generates puzzles in Node and checks
// moves in the browser.

import { THEMES } from './themes.js'

export const SIZE = 6
export const CELLS = SIZE * SIZE
export const BLOCK = '.'
export const MIN_WORD = 4
export const MAX_WORD = 10

/** Word colours, in the order words are found. */
export const COLORS = ['#e3b53a', '#e05072', '#9b5de0', '#6bb83a', '#3fa7e0', '#f08a3c']

/* ------------------------------------------------------------------ grid */

export const rowOf = (cell) => Math.floor(cell / SIZE)
export const colOf = (cell) => cell % SIZE

export function neighbours(cell) {
  const r = rowOf(cell)
  const c = colOf(cell)
  const out = []
  if (r > 0) out.push(cell - SIZE)
  if (r < SIZE - 1) out.push(cell + SIZE)
  if (c > 0) out.push(cell - 1)
  if (c < SIZE - 1) out.push(cell + 1)
  return out
}

export const adjacent = (a, b) => neighbours(a).includes(b)

export const spell = (grid, path) => path.map((cell) => grid[cell]).join('')

/* ---------------------------------------------------------------- solver */

/** Every path over free squares that spells word. Letters prune this hard. */
export function placements(word, grid, free) {
  const out = []
  const path = []
  const used = new Set()
  const walk = (cell, i) => {
    if (!free.has(cell) || used.has(cell) || grid[cell] !== word[i]) return
    path.push(cell)
    used.add(cell)
    if (i === word.length - 1) out.push(path.slice())
    else for (const next of neighbours(cell)) walk(next, i + 1)
    path.pop()
    used.delete(cell)
  }
  for (const cell of free) walk(cell, 0)
  return out
}

/**
 * Fit every remaining word onto the free squares without overlaps. Returns a
 * { word: path } map, or null when there is no way to do it. The most
 * constrained word goes first, so the search stays tiny on a 36-square board.
 */
export function solve(grid, words, free) {
  if (!words.length) return {}
  let best = null
  for (const word of words) {
    const options = placements(word, grid, free)
    if (!options.length) return null
    if (!best || options.length < best.options.length) best = { word, options }
  }
  const rest = words.filter((w) => w !== best.word)
  for (const path of best.options) {
    const left = new Set(free)
    for (const cell of path) left.delete(cell)
    const solution = solve(grid, rest, left)
    if (solution) return { ...solution, [best.word]: path }
  }
  return null
}

/** Squares not greyed out and not already taken by a found word. */
export function freeCells(grid, found) {
  const taken = new Set(found.flatMap((f) => f.path))
  const free = new Set()
  for (let i = 0; i < CELLS; i++) if (grid[i] !== BLOCK && !taken.has(i)) free.add(i)
  return free
}

/**
 * What tracing path means right now.
 *   { kind: 'found', word }   — locks in
 *   { kind: 'blocks', word }  — a real answer, but this route would leave no
 *                               room for the others, so it is refused
 *   { kind: 'none' }
 * A route other than the intended one is fine as long as everything else still
 * fits; telling a player their correct word is wrong would be maddening.
 */
export function judgePath(grid, words, found, path) {
  const text = spell(grid, path)
  const done = new Set(found.map((f) => f.word))
  const word = words.find((w) => w === text && !done.has(w))
  if (!word) return { kind: 'none' }
  const free = freeCells(grid, found)
  for (const cell of path) free.delete(cell)
  const rest = words.filter((w) => w !== word && !done.has(w))
  return solve(grid, rest, free) ? { kind: 'found', word } : { kind: 'blocks', word }
}

/**
 * Whether a partly traced path can still become a word in some complete
 * solution. Used by the hint to say "on track" or "that will not work".
 */
export function pathIsOnTrack(grid, words, found, path) {
  const prefix = spell(grid, path)
  const done = new Set(found.map((f) => f.word))
  const free = freeCells(grid, found)
  for (const word of words) {
    if (done.has(word) || !word.startsWith(prefix)) continue
    for (const option of placements(word, grid, free)) {
      if (!path.every((cell, i) => option[i] === cell)) continue
      const left = new Set(free)
      for (const cell of option) left.delete(cell)
      if (solve(grid, words.filter((w) => w !== word && !done.has(w)), left)) return true
    }
  }
  return false
}

/* ---------------------------------------------------------------- sharing */

/** One square per word in list order: green if found unaided, yellow if hinted. */
export function shareGrid(words, hints) {
  return words.map((w) => ((hints[w] ?? 0) > 0 ? '🟨' : '🟩')).join('')
}

/** List order under the board: shortest first, then A to Z. */
export const listOrder = (words) => words.slice().sort((a, b) => a.length - b.length || a.localeCompare(b))

/* -------------------------------------------------------------- generator */

// The same light scramble Word Hunt uses, so the answers are not sitting in
// plain sight in localStorage or the network tab. A courtesy, not security.
const rot13 = (text) =>
  text.replace(/[a-z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 97 + 13) % 26) + 97))

export const revealWords = (puzzle) => puzzle.tokens.map(rot13)

/**
 * Difficulty is set by construction rather than measured afterwards, because
 * the levers are direct: more words, more of the board filled (fewer grey
 * squares to rule things out), and paths that turn more often instead of
 * running in straight lines.
 */
export const LEVELS = {
  1: { count: 4, min: 22, max: 26, straight: 0.75 },
  2: { count: 4, min: 25, max: 29, straight: 0.6 },
  3: { count: 5, min: 26, max: 30, straight: 0.5 },
  4: { count: 5, min: 29, max: 32, straight: 0.35 },
  5: { count: 6, min: 31, max: 34, straight: 0.2 },
}

function pickWords(rng, level) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const theme = rng.pick(THEMES)
    const chosen = rng.shuffle(theme.words).slice(0, level.count)
    const total = chosen.reduce((n, w) => n + w.length, 0)
    if (total >= level.min && total <= level.max) return { theme: theme.name, words: chosen }
  }
  return null
}

/** Random self-avoiding walk of the given length, biased to run straight. */
function walk(rng, taken, start, length, straight, budget) {
  const path = [start]
  const used = new Set([start])
  const step = () => {
    if (path.length === length) return true
    if (budget.left-- <= 0) return false
    const last = path[path.length - 1]
    let options = rng.shuffle(neighbours(last).filter((c) => !taken.has(c) && !used.has(c)))
    if (path.length > 1 && rng() < straight) {
      const ahead = last + (last - path[path.length - 2])
      options = options.includes(ahead) && adjacent(last, ahead) ? [ahead, ...options.filter((c) => c !== ahead)] : options
    }
    for (const next of options) {
      path.push(next)
      used.add(next)
      if (step()) return true
      path.pop()
      used.delete(next)
    }
    return false
  }
  return step() ? path : null
}

/** Wind every word into the grid, longest first, backtracking when stuck. */
function pack(rng, words, straight) {
  const order = words.slice().sort((a, b) => b.length - a.length)
  const taken = new Set()
  const paths = {}
  const budget = { left: 40000 }

  const place = (i) => {
    if (i === order.length) return true
    const word = order[i]
    const starts = rng.shuffle([...Array(CELLS).keys()].filter((c) => !taken.has(c)))
    for (const start of starts.slice(0, 12)) {
      const path = walk(rng, taken, start, word.length, straight, budget)
      if (!path) continue
      path.forEach((c) => taken.add(c))
      paths[word] = path
      if (place(i + 1)) return true
      path.forEach((c) => taken.delete(c))
      delete paths[word]
      if (budget.left <= 0) return false
    }
    return false
  }

  return place(0) ? paths : null
}

export function generate(rng, difficulty = 3) {
  const level = LEVELS[difficulty] ?? LEVELS[3]

  for (let attempt = 0; attempt < 50; attempt++) {
    const picked = pickWords(rng, level)
    if (!picked) continue
    const paths = pack(rng, picked.words, level.straight)
    if (!paths) continue

    const grid = new Array(CELLS).fill(BLOCK)
    for (const [word, path] of Object.entries(paths)) path.forEach((cell, i) => (grid[cell] = word[i]))

    // Belt and braces: the board must be solvable by the same code that
    // judges the player's moves.
    const free = new Set(grid.flatMap((ch, i) => (ch === BLOCK ? [] : [i])))
    if (!solve(grid, picked.words, free)) continue

    return {
      game: 'wend',
      size: SIZE,
      theme: picked.theme,
      grid: grid.join(''),
      tokens: listOrder(picked.words).map(rot13),
      difficulty,
    }
  }
  throw new Error('Wend: could not build a board')
}
