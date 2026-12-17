// Tango: fill a 6x6 grid with suns and moons so that
//   - every row and column holds exactly three of each,
//   - no three identical symbols sit next to each other in a line, and
//   - every "=" pair matches while every "x" pair differs.
//
// Unlike Mini Sudoku, this puzzle has a real technique ladder: the balance and
// no-three rules interact, so a line can often only be completed a handful of
// ways, and intersecting those ways is the deduction that makes the game click.

import { makeRng } from '../../lib/rng.js'

export const SIZE = 6
export const SUN = 1
export const MOON = 2
const other = (v) => (v === SUN ? MOON : SUN)

export const rowCells = (r) => Array.from({ length: SIZE }, (_, c) => r * SIZE + c)
export const colCells = (c) => Array.from({ length: SIZE }, (_, r) => r * SIZE + c)
export const LINES = [
  ...Array.from({ length: SIZE }, (_, r) => rowCells(r)),
  ...Array.from({ length: SIZE }, (_, c) => colCells(c)),
]

/**
 * Every legal way to fill a line: three of each symbol, never three in a row.
 * There are only 20 balanced arrangements and most survive, so precomputing
 * them makes line reasoning essentially free.
 */
export const PATTERNS = (() => {
  const out = []
  for (let mask = 0; mask < 1 << SIZE; mask++) {
    const line = Array.from({ length: SIZE }, (_, i) => (mask & (1 << i) ? SUN : MOON))
    if (line.filter((v) => v === SUN).length !== SIZE / 2) continue
    let runs = true
    for (let i = 0; i + 2 < SIZE; i++) {
      if (line[i] === line[i + 1] && line[i + 1] === line[i + 2]) {
        runs = false
        break
      }
    }
    if (runs) out.push(line)
  }
  return out
})()

/* --------------------------------------------------------------- helpers */

/** Signs that join two consecutive cells of the given line. */
function signsInLine(cells, signs) {
  const index = new Map(cells.map((cell, i) => [cell, i]))
  const out = []
  for (const sign of signs) {
    const ia = index.get(sign.a)
    const ib = index.get(sign.b)
    if (ia == null || ib == null) continue
    if (Math.abs(ia - ib) === 1) out.push({ i: Math.min(ia, ib), eq: sign.eq })
  }
  return out
}

function completionsFor(cells, values, lineSigns) {
  return PATTERNS.filter((pattern) => {
    for (let i = 0; i < SIZE; i++) {
      const known = values[cells[i]]
      if (known && known !== pattern[i]) return false
    }
    for (const { i, eq } of lineSigns) {
      if ((pattern[i] === pattern[i + 1]) !== eq) return false
    }
    return true
  })
}

/** Rule violations in the current board, for live feedback. */
export function findConflicts(puzzle, values) {
  const bad = new Set()

  for (const cells of LINES) {
    const filled = cells.filter((i) => values[i])
    for (const v of [SUN, MOON]) {
      const of = cells.filter((i) => values[i] === v)
      if (of.length > SIZE / 2) of.forEach((i) => bad.add(i))
    }
    for (let i = 0; i + 2 < SIZE; i++) {
      const [a, b, c] = [cells[i], cells[i + 1], cells[i + 2]]
      if (values[a] && values[a] === values[b] && values[b] === values[c]) {
        bad.add(a)
        bad.add(b)
        bad.add(c)
      }
    }
    void filled
  }

  for (const { a, b, eq } of puzzle.signs) {
    if (!values[a] || !values[b]) continue
    if ((values[a] === values[b]) !== eq) {
      bad.add(a)
      bad.add(b)
    }
  }

  return bad
}

export function isSolved(puzzle, values) {
  return values.every((v) => v > 0) && findConflicts(puzzle, values).size === 0
}

/* ----------------------------------------------------------- brute force */

/** Count solutions up to `cap`, to prove the clue set has one answer. */
export function countSolutions(puzzle, cap = 2) {
  const values = puzzle.givens.slice()
  const signsByCell = new Map()
  for (const sign of puzzle.signs) {
    if (!signsByCell.has(sign.a)) signsByCell.set(sign.a, [])
    if (!signsByCell.has(sign.b)) signsByCell.set(sign.b, [])
    signsByCell.get(sign.a).push({ peer: sign.b, eq: sign.eq })
    signsByCell.get(sign.b).push({ peer: sign.a, eq: sign.eq })
  }

  let found = 0

  const legal = (cell, v) => {
    const r = Math.floor(cell / SIZE)
    const c = cell % SIZE

    for (const cells of [rowCells(r), colCells(c)]) {
      let same = 0
      for (const i of cells) if (i !== cell && values[i] === v) same++
      if (same + 1 > SIZE / 2) return false
    }

    // No three in a row, checked around the cell just filled.
    for (const cells of [rowCells(r), colCells(c)]) {
      const pos = cells.indexOf(cell)
      for (let s = Math.max(0, pos - 2); s + 2 < SIZE && s <= pos; s++) {
        const three = [cells[s], cells[s + 1], cells[s + 2]].map((i) => (i === cell ? v : values[i]))
        if (three.every((x) => x === v)) return false
      }
    }

    for (const { peer, eq } of signsByCell.get(cell) ?? []) {
      if (!values[peer]) continue
      if ((values[peer] === v) !== eq) return false
    }
    return true
  }

  const walk = (cell) => {
    if (found >= cap) return
    while (cell < values.length && values[cell]) cell++
    if (cell === values.length) {
      found++
      return
    }
    for (const v of [SUN, MOON]) {
      if (!legal(cell, v)) continue
      values[cell] = v
      walk(cell + 1)
      values[cell] = 0
      if (found >= cap) return
    }
  }

  walk(0)
  return found
}

/* ---------------------------------------------------- human-style solving */

const RULES = { BASIC: 1, LINE: 2, CONTRADICTION: 3 }

/**
 * Solve with human techniques only, reporting which were needed:
 *
 *  BASIC          a sign with one side known fixes the other; two identical
 *                 neighbours force the opposite beside them; a line with three
 *                 of a symbol is finished with the other.
 *  LINE           enumerate every legal completion of a line and keep what all
 *                 of them agree on — "this row can only go two ways".
 *  CONTRADICTION  assume a value, propagate, and if it breaks take the other.
 */
export function logicSolve(puzzle, maxRule = RULES.CONTRADICTION) {
  const values = puzzle.givens.slice()
  const uses = { 1: 0, 2: 0, 3: 0 }
  const tiers = new Set()

  const propagate = (vals, upto) => {
    let guard = 0
    while (guard++ < 300) {
      let progress = false

      // BASIC: signs.
      for (const { a, b, eq } of puzzle.signs) {
        if (vals[a] && !vals[b]) {
          vals[b] = eq ? vals[a] : other(vals[a])
          progress = true
        } else if (vals[b] && !vals[a]) {
          vals[a] = eq ? vals[b] : other(vals[b])
          progress = true
        } else if (vals[a] && vals[b] && (vals[a] === vals[b]) !== eq) {
          return 'contradiction'
        }
      }

      // BASIC: counts and no-three patterns.
      for (const cells of LINES) {
        for (const v of [SUN, MOON]) {
          const of = cells.filter((i) => vals[i] === v)
          if (of.length > SIZE / 2) return 'contradiction'
          if (of.length === SIZE / 2) {
            for (const i of cells) {
              if (!vals[i]) {
                vals[i] = other(v)
                progress = true
              }
            }
          }
        }
        for (let i = 0; i + 2 < SIZE; i++) {
          const trio = [cells[i], cells[i + 1], cells[i + 2]]
          const known = trio.map((j) => vals[j])
          const blanks = trio.filter((j) => !vals[j])
          if (blanks.length !== 1) {
            if (blanks.length === 0 && known[0] === known[1] && known[1] === known[2]) return 'contradiction'
            continue
          }
          const filled = known.filter(Boolean)
          if (filled[0] === filled[1]) {
            vals[blanks[0]] = other(filled[0])
            progress = true
          }
        }
      }

      if (progress) {
        uses[RULES.BASIC]++
        tiers.add(RULES.BASIC)
        continue
      }

      // LINE: intersect every legal completion of each line.
      if (upto >= RULES.LINE) {
        for (const cells of LINES) {
          const lineSigns = signsInLine(cells, puzzle.signs)
          const options = completionsFor(cells, vals, lineSigns)
          if (options.length === 0) return 'contradiction'
          for (let i = 0; i < SIZE; i++) {
            if (vals[cells[i]]) continue
            const first = options[0][i]
            if (options.every((p) => p[i] === first)) {
              vals[cells[i]] = first
              progress = true
            }
          }
          if (progress) break
        }
        if (progress) {
          uses[RULES.LINE]++
          tiers.add(RULES.LINE)
          continue
        }
      }

      return vals.every((v) => v > 0) ? 'solved' : 'stuck'
    }
    return 'stuck'
  }

  let state = propagate(values, Math.min(maxRule, RULES.LINE))

  // CONTRADICTION: one level of "what if", which is where the hardest boards live.
  while (state === 'stuck' && maxRule >= RULES.CONTRADICTION) {
    let advanced = false
    for (let cell = 0; cell < values.length && !advanced; cell++) {
      if (values[cell]) continue
      for (const v of [SUN, MOON]) {
        const trial = values.slice()
        trial[cell] = v
        if (propagate(trial, RULES.LINE) === 'contradiction') {
          values[cell] = other(v)
          uses[RULES.CONTRADICTION]++
          tiers.add(RULES.CONTRADICTION)
          advanced = true
          break
        }
      }
    }
    if (!advanced) break
    state = propagate(values, RULES.LINE)
  }

  return { solved: state === 'solved', state, tiers, uses, values }
}

/**
 * Measuring a few hundred boards showed three natural tiers — boards that fall
 * to basic rules, boards that need line enumeration, and boards that need a
 * "what if" — so the first two are split by how much of that work they demand,
 * and any board needing an assumption is Fiendish.
 *
 *   1  basic rules, a handful of passes
 *   2  basic rules, but a long grind of them
 *   3  needs line enumeration once or twice
 *   4  needs line enumeration repeatedly
 *   5  needs assuming a value and finding the contradiction
 */
export function rateDifficulty(puzzle) {
  const basic = logicSolve(puzzle, RULES.BASIC)
  if (basic.solved) return basic.uses[RULES.BASIC] <= 3 ? 1 : 2

  const line = logicSolve(puzzle, RULES.LINE)
  if (line.solved) return line.uses[RULES.LINE] <= 2 ? 3 : 4

  return 5
}

/* --------------------------------------------------------------- generator */

function randomFullGrid(rng) {
  const values = new Array(SIZE * SIZE).fill(0)

  const fits = (cell, v) => {
    const r = Math.floor(cell / SIZE)
    const c = cell % SIZE
    for (const cells of [rowCells(r), colCells(c)]) {
      let same = 0
      for (const i of cells) if (i !== cell && values[i] === v) same++
      if (same + 1 > SIZE / 2) return false
      const pos = cells.indexOf(cell)
      for (let s = Math.max(0, pos - 2); s + 2 < SIZE && s <= pos; s++) {
        const trio = [cells[s], cells[s + 1], cells[s + 2]].map((i) => (i === cell ? v : values[i]))
        if (trio.every((x) => x === v)) return false
      }
    }
    return true
  }

  const fill = (cell) => {
    if (cell === values.length) return true
    for (const v of rng.shuffle([SUN, MOON])) {
      if (!fits(cell, v)) continue
      values[cell] = v
      if (fill(cell + 1)) return true
      values[cell] = 0
    }
    return false
  }

  return fill(0) ? values : null
}

/** All adjacent pairs, as candidate sign positions. */
function allPairs() {
  const pairs = []
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const cell = r * SIZE + c
      if (c < SIZE - 1) pairs.push([cell, cell + 1])
      if (r < SIZE - 1) pairs.push([cell, cell + SIZE])
    }
  }
  return pairs
}

// Tuned against the measured tier distribution: signs add information without
// revealing a square, and the given-cell floor controls how much of the grid
// you start with. Together they aim each difficulty at its tier.
const SIGNS_FOR_DIFFICULTY = { 1: 9, 2: 7, 3: 8, 4: 8, 5: 9 }
const GIVENS_FLOOR = { 1: 12, 2: 8, 3: 6, 4: 4, 5: 4 }

/**
 * Build a solution, scatter signs that agree with it, then strip given cells
 * for as long as the answer stays unique. Signs carry information without
 * giving away a square outright, which is why a hard Tango can show very few
 * symbols and still be fair.
 */
export function generate(rng, difficulty = 3, opts = {}) {
  const attempts = opts.attempts ?? 40
  const signTarget = opts.signs ?? SIGNS_FOR_DIFFICULTY[difficulty] ?? 8
  const floor = opts.floor ?? GIVENS_FLOOR[difficulty] ?? 4
  let fallback = null

  for (let attempt = 0; attempt < attempts; attempt++) {
    const solution = randomFullGrid(rng)
    if (!solution) continue

    const signs = rng
      .shuffle(allPairs())
      .slice(0, signTarget)
      .map(([a, b]) => ({ a, b, eq: solution[a] === solution[b] }))

    const puzzle = { game: 'tango', size: SIZE, givens: solution.slice(), signs, solution }

    let remaining = SIZE * SIZE
    for (const cell of rng.shuffle([...Array(SIZE * SIZE).keys()])) {
      if (floor > 0 && remaining <= floor) break
      const saved = puzzle.givens[cell]
      if (!saved) continue
      puzzle.givens[cell] = 0
      if (countSolutions(puzzle, 2) !== 1) {
        puzzle.givens[cell] = saved
        continue
      }
      remaining--
    }

    const rated = rateDifficulty(puzzle)
    const result = { ...puzzle, difficulty: rated }
    if (rated === difficulty) return result
    if (!fallback || Math.abs(rated - difficulty) < Math.abs(fallback.difficulty - difficulty)) {
      fallback = result
    }
  }

  return fallback ?? generate(makeRng(rng.int(1e9)), 3, { ...opts, attempts: 80 })
}
