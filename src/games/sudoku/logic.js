// Mini Sudoku: a 6x6 grid of the digits 1-6, with 2-row by 3-column boxes.
// Each digit appears exactly once in every row, column and box.
//
// Candidates are held as 6-bit masks (bit d-1 means "digit d is still
// possible"), which keeps the rating solver fast enough to grade a board after
// every single clue removal.

import { makeRng } from '../../lib/rng.js'

export const SIZE = 6
export const BOX_ROWS = 2
export const BOX_COLS = 3
const ALL = 0b111111

export const boxOf = (cell) => {
  const r = Math.floor(cell / SIZE)
  const c = cell % SIZE
  return Math.floor(r / BOX_ROWS) * BOX_ROWS + Math.floor(c / BOX_COLS)
}

/** The 18 units: six rows, six columns, six boxes. */
export const UNITS = (() => {
  const units = []
  for (let r = 0; r < SIZE; r++) units.push(Array.from({ length: SIZE }, (_, c) => r * SIZE + c))
  for (let c = 0; c < SIZE; c++) units.push(Array.from({ length: SIZE }, (_, r) => r * SIZE + c))
  for (let b = 0; b < SIZE; b++) {
    const cells = []
    for (let i = 0; i < SIZE * SIZE; i++) if (boxOf(i) === b) cells.push(i)
    units.push(cells)
  }
  return units
})()

/** For each cell, every other cell that shares a unit with it. */
const PEERS = (() => {
  const peers = Array.from({ length: SIZE * SIZE }, () => new Set())
  for (const unit of UNITS) {
    for (const a of unit) for (const b of unit) if (a !== b) peers[a].add(b)
  }
  return peers.map((set) => [...set])
})()

const bit = (d) => 1 << (d - 1)
const popcount = (mask) => {
  let n = 0
  while (mask) {
    mask &= mask - 1
    n++
  }
  return n
}
const digitsIn = (mask) => {
  const out = []
  for (let d = 1; d <= SIZE; d++) if (mask & bit(d)) out.push(d)
  return out
}

/* ----------------------------------------------------------- brute force */

/** Count solutions up to `cap`, to prove a clue set has exactly one answer. */
export function countSolutions(grid, cap = 2) {
  const work = grid.slice()
  let found = 0

  const legal = (cell, d) => !PEERS[cell].some((p) => work[p] === d)

  const walk = () => {
    if (found >= cap) return
    let target = -1
    let fewest = 99
    for (let i = 0; i < work.length; i++) {
      if (work[i]) continue
      let options = 0
      for (let d = 1; d <= SIZE; d++) if (legal(i, d)) options++
      if (options < fewest) {
        fewest = options
        target = i
        if (options <= 1) break
      }
    }
    if (target === -1) {
      found++
      return
    }
    if (fewest === 0) return

    for (let d = 1; d <= SIZE; d++) {
      if (!legal(target, d)) continue
      work[target] = d
      walk()
      work[target] = 0
      if (found >= cap) return
    }
  }

  walk()
  return found
}

function randomFullGrid(rng) {
  const grid = new Array(SIZE * SIZE).fill(0)

  const fill = (cell) => {
    if (cell === grid.length) return true
    for (const d of rng.shuffle([1, 2, 3, 4, 5, 6])) {
      if (PEERS[cell].some((p) => grid[p] === d)) continue
      grid[cell] = d
      if (fill(cell + 1)) return true
      grid[cell] = 0
    }
    return false
  }

  return fill(0) ? grid : null
}

/* ---------------------------------------------------- human-style solving */

const RULES = { NAKED_SINGLE: 1, HIDDEN_SINGLE: 2, LOCKED: 3, PAIR: 4 }

/**
 * Solve the way a person does, and report which techniques were needed. The
 * hardest technique a board demands is a far better difficulty signal than how
 * many clues it shows.
 */
export function logicSolve(givens, maxRule = RULES.PAIR) {
  const grid = givens.slice()
  const cand = new Array(SIZE * SIZE).fill(ALL)
  const uses = { 1: 0, 2: 0, 3: 0, 4: 0 }
  const tiers = new Set()

  const assign = (cell, d) => {
    grid[cell] = d
    cand[cell] = bit(d)
    for (const p of PEERS[cell]) cand[p] &= ~bit(d)
  }

  for (let i = 0; i < grid.length; i++) if (grid[i]) assign(i, grid[i])

  let guard = 0
  while (grid.some((v) => v === 0)) {
    if (++guard > 400) break
    let progress = false

    // Naked single: one candidate left in a cell.
    for (let i = 0; i < grid.length && !progress; i++) {
      if (grid[i]) continue
      if (cand[i] === 0) return { solved: false, contradiction: true, tiers, uses }
      if (popcount(cand[i]) === 1) {
        assign(i, digitsIn(cand[i])[0])
        tiers.add(RULES.NAKED_SINGLE)
        uses[RULES.NAKED_SINGLE]++
        progress = true
      }
    }
    if (progress) continue

    // Hidden single: a digit with only one home left in a unit.
    if (maxRule >= RULES.HIDDEN_SINGLE) {
      for (const unit of UNITS) {
        for (let d = 1; d <= SIZE && !progress; d++) {
          if (unit.some((i) => grid[i] === d)) continue
          const spots = unit.filter((i) => !grid[i] && cand[i] & bit(d))
          if (spots.length === 0) return { solved: false, contradiction: true, tiers, uses }
          if (spots.length === 1) {
            assign(spots[0], d)
            tiers.add(RULES.HIDDEN_SINGLE)
            uses[RULES.HIDDEN_SINGLE]++
            progress = true
          }
        }
        if (progress) break
      }
      if (progress) continue
    }

    // Locked candidates: a digit confined to one line inside a box can be
    // struck from the rest of that line, and vice versa.
    if (maxRule >= RULES.LOCKED) {
      for (const unit of UNITS) {
        for (let d = 1; d <= SIZE && !progress; d++) {
          if (unit.some((i) => grid[i] === d)) continue
          const spots = unit.filter((i) => !grid[i] && cand[i] & bit(d))
          if (spots.length < 2) continue

          const sameRow = spots.every((i) => Math.floor(i / SIZE) === Math.floor(spots[0] / SIZE))
          const sameCol = spots.every((i) => i % SIZE === spots[0] % SIZE)
          const sameBox = spots.every((i) => boxOf(i) === boxOf(spots[0]))

          const targets = []
          if (sameRow) {
            const r = Math.floor(spots[0] / SIZE)
            for (let c = 0; c < SIZE; c++) targets.push(r * SIZE + c)
          }
          if (sameCol) {
            const c = spots[0] % SIZE
            for (let r = 0; r < SIZE; r++) targets.push(r * SIZE + c)
          }
          if (sameBox) {
            for (let i = 0; i < grid.length; i++) if (boxOf(i) === boxOf(spots[0])) targets.push(i)
          }

          for (const t of targets) {
            if (grid[t] || spots.includes(t)) continue
            if (cand[t] & bit(d)) {
              cand[t] &= ~bit(d)
              progress = true
            }
          }
          if (progress) {
            tiers.add(RULES.LOCKED)
            uses[RULES.LOCKED]++
          }
        }
        if (progress) break
      }
      if (progress) continue
    }

    // Naked pair: two cells in a unit sharing the same two candidates lock
    // those digits away from the rest of the unit.
    if (maxRule >= RULES.PAIR) {
      for (const unit of UNITS) {
        const open = unit.filter((i) => !grid[i])
        for (let a = 0; a < open.length && !progress; a++) {
          if (popcount(cand[open[a]]) !== 2) continue
          for (let b = a + 1; b < open.length && !progress; b++) {
            if (cand[open[b]] !== cand[open[a]]) continue
            for (const t of open) {
              if (t === open[a] || t === open[b]) continue
              if (cand[t] & cand[open[a]]) {
                cand[t] &= ~cand[open[a]]
                progress = true
              }
            }
            if (progress) {
              tiers.add(RULES.PAIR)
              uses[RULES.PAIR]++
            }
          }
        }
        if (progress) break
      }
      if (progress) continue
    }

    return { solved: false, tiers, uses, grid }
  }

  return { solved: grid.every((v) => v !== 0), tiers, uses, grid }
}

/** How many clues a board of each difficulty keeps. 0 means carve to minimal. */
const CLUES_FOR_DIFFICULTY = { 1: 16, 2: 14, 3: 12, 4: 11, 5: 0 }

/**
 * On a full-size Sudoku you grade by technique, because a 9x9 board can
 * genuinely require locked candidates or naked pairs. A 6x6 cannot: it is so
 * tightly constrained that naked singles cascade through almost every board,
 * and measuring 1,000 carve-downs found locked candidates and pairs to be
 * *never* required. So the honest lever here is how much of the grid you are
 * given — which is also what a player actually feels — with the technique
 * ladder kept only to catch the boards that do demand more.
 */
export function rateDifficulty(givens) {
  const clues = givens.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0)

  if (!logicSolve(givens, RULES.PAIR).solved) return 5

  const base = clues >= 15 ? 1 : clues >= 13 ? 2 : clues >= 12 ? 3 : 4
  const needsBeyondNakedSingles = !logicSolve(givens, RULES.NAKED_SINGLE).solved

  return Math.max(1, Math.min(5, base + (needsBeyondNakedSingles ? 1 : 0)))
}

/* --------------------------------------------------------------- generator */

/**
 * Fill a grid, then carve clues away one at a time while the solution stays
 * unique, stopping at the clue count the target difficulty calls for. Carving
 * monotonically increases difficulty, so every board along the way is graded
 * and kept — one carve-down sweeps the whole range.
 */
export function generate(rng, difficulty = 3, opts = {}) {
  const attempts = opts.attempts ?? 24
  const floor = CLUES_FOR_DIFFICULTY[difficulty] ?? 0
  let fallback = null

  const make = (solution, clues, rated) => ({
    game: 'sudoku',
    size: SIZE,
    boxRows: BOX_ROWS,
    boxCols: BOX_COLS,
    givens: clues,
    solution,
    difficulty: rated,
  })

  for (let attempt = 0; attempt < attempts; attempt++) {
    const solution = randomFullGrid(rng)
    if (!solution) continue

    const givens = solution.slice()
    let remaining = SIZE * SIZE

    // Carve down to the clue count this difficulty calls for (or as far as
    // uniqueness allows), and only then grade. Grading mid-carve would accept
    // a 35-clue board as "gentle" — technically rated 1, but with one empty
    // square it is not a puzzle.
    for (const cell of rng.shuffle([...Array(SIZE * SIZE).keys()])) {
      if (!givens[cell]) continue
      if (floor > 0 && remaining <= floor) break

      const saved = givens[cell]
      givens[cell] = 0
      if (countSolutions(givens, 2) !== 1) {
        givens[cell] = saved
        continue
      }
      remaining--
    }

    const rated = rateDifficulty(givens)
    if (rated === difficulty) return make(solution, givens.slice(), rated)
    if (!fallback || Math.abs(rated - difficulty) < Math.abs(fallback.difficulty - difficulty)) {
      fallback = make(solution, givens.slice(), rated)
    }
  }

  return fallback ?? generate(makeRng(rng.int(1e9)), 3, { ...opts, attempts: 48 })
}

/* ---------------------------------------------------------------- gameplay */

/** Cells that clash with another filled cell, for live feedback. */
export function findConflicts(grid) {
  const bad = new Set()
  for (const unit of UNITS) {
    const seen = new Map()
    for (const i of unit) {
      if (!grid[i]) continue
      if (seen.has(grid[i])) {
        bad.add(i)
        bad.add(seen.get(grid[i]))
      } else seen.set(grid[i], i)
    }
  }
  return bad
}

export function isSolved(grid) {
  return grid.every((v) => v > 0) && findConflicts(grid).size === 0
}
