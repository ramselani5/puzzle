// Queens: place one crown in every row, every column and every colour region
// of an n x n board, with no two crowns touching — not even diagonally.
//
// Because there is exactly one crown per row, two crowns can only ever touch
// if they sit in consecutive rows. So the whole adjacency rule collapses to:
// |col(r) - col(r+1)| >= 2. Every solver below leans on that.

import { makeRng } from '../../lib/rng.js'

export const idx = (n, r, c) => r * n + c

/* ------------------------------------------------------------- solutions */

/**
 * A random crown placement: a permutation of columns, one per row, where
 * consecutive rows are at least two columns apart. Randomised backtracking —
 * for the board sizes we use this succeeds almost immediately.
 */
function randomPlacement(n, rng) {
  const cols = new Array(n).fill(-1)
  const used = new Array(n).fill(false)

  const place = (r) => {
    if (r === n) return true
    for (const c of rng.shuffle([...Array(n).keys()])) {
      if (used[c]) continue
      if (r > 0 && Math.abs(cols[r - 1] - c) < 2) continue
      cols[r] = c
      used[c] = true
      if (place(r + 1)) return true
      used[c] = false
      cols[r] = -1
    }
    return false
  }

  return place(0) ? cols : null
}

/**
 * Find up to `cap` solutions. Confirming there is exactly one is what makes a
 * puzzle fair; having the *second* solution in hand is what lets the generator
 * repair a board instead of discarding it.
 */
export function solve(n, regions, cap = 2) {
  const cols = new Array(n).fill(-1)
  const usedCol = new Array(n).fill(false)
  const usedRegion = new Array(n).fill(false)
  const found = []

  const walk = (r, prevCol) => {
    if (found.length >= cap) return
    if (r === n) {
      found.push(cols.slice())
      return
    }
    for (let c = 0; c < n; c++) {
      if (usedCol[c]) continue
      if (prevCol >= 0 && Math.abs(prevCol - c) < 2) continue
      const g = regions[idx(n, r, c)]
      if (usedRegion[g]) continue
      cols[r] = c
      usedCol[c] = true
      usedRegion[g] = true
      walk(r + 1, c)
      usedCol[c] = false
      usedRegion[g] = false
      cols[r] = -1
      if (found.length >= cap) return
    }
  }

  walk(0, -1)
  return found
}

export function countSolutions(n, regions, cap = 2) {
  return solve(n, regions, cap).length
}

/** Would region `g` stay in one piece if `cell` were taken out of it? */
function contiguousWithout(n, regions, g, cell) {
  const members = []
  for (let i = 0; i < n * n; i++) if (regions[i] === g && i !== cell) members.push(i)
  if (members.length === 0) return false

  const inRegion = new Set(members)
  const queue = [members[0]]
  const seen = new Set(queue)
  while (queue.length) {
    const i = queue.pop()
    const r = Math.floor(i / n)
    const c = i % n
    const nbrs = []
    if (r > 0) nbrs.push(idx(n, r - 1, c))
    if (r < n - 1) nbrs.push(idx(n, r + 1, c))
    if (c > 0) nbrs.push(idx(n, r, c - 1))
    if (c < n - 1) nbrs.push(idx(n, r, c + 1))
    for (const j of nbrs) {
      if (inRegion.has(j) && !seen.has(j)) {
        seen.add(j)
        queue.push(j)
      }
    }
  }
  return seen.size === members.length
}

/**
 * Edit a board until its solution is unique, without ever invalidating the
 * intended solution.
 *
 * The trick: if an unwanted second solution exists, it must place a crown on
 * some cell the intended solution leaves empty. Move that cell into a
 * neighbouring region and the rival solution now has two crowns in one
 * region — dead. The intended solution survives untouched, because moving a
 * cell it doesn't crown leaves every region holding exactly one of its crowns.
 *
 * Each step kills at least one rival, so this converges, and it keeps the
 * interesting region shapes that generate-and-reject throws away.
 */
function repairToUnique(n, regions, solution, rng, maxSteps = 80) {
  for (let step = 0; step < maxSteps; step++) {
    const sols = solve(n, regions, 2)
    if (sols.length === 0) return false
    if (sols.length === 1) return true

    const alt = sols.find((s) => s.some((c, r) => c !== solution[r]))
    if (!alt) return true

    const moves = []
    for (let r = 0; r < n; r++) {
      const c = alt[r]
      if (solution[r] === c) continue
      const cell = idx(n, r, c)
      const g = regions[cell]
      if (!contiguousWithout(n, regions, g, cell)) continue

      const nbrs = []
      if (r > 0) nbrs.push(idx(n, r - 1, c))
      if (r < n - 1) nbrs.push(idx(n, r + 1, c))
      if (c > 0) nbrs.push(idx(n, r, c - 1))
      if (c < n - 1) nbrs.push(idx(n, r, c + 1))
      for (const j of nbrs) {
        if (regions[j] !== g) moves.push([cell, regions[j]])
      }
    }

    if (!moves.length) return false
    const [cell, target] = rng.pick(moves)
    regions[cell] = target
  }
  return countSolutions(n, regions, 2) === 1
}

/* --------------------------------------------------------------- regions */

/**
 * Grow n contiguous colour regions, each seeded on one crown of the solution,
 * by randomised multi-source flood fill. Seeding on the crowns guarantees the
 * placement stays a valid solution; the randomness is what makes the shapes
 * interesting.
 *
 * `bias` controls raggedness: a high bias keeps expanding the same region for
 * a while, producing long tendrils; a low bias grows all regions evenly into
 * blobby shapes. Ragged regions generally make harder puzzles.
 */
function growRegions(n, placement, rng, bias) {
  const regions = new Array(n * n).fill(-1)
  const frontiers = []

  placement.forEach((c, r) => {
    regions[idx(n, r, c)] = r
    frontiers.push([idx(n, r, c)])
  })

  let remaining = n * n - n
  let lastRegion = rng.int(n)

  while (remaining > 0) {
    const active = []
    for (let g = 0; g < n; g++) if (frontiers[g].length) active.push(g)
    if (!active.length) return null // boxed in; caller retries

    const g = active.includes(lastRegion) && rng.chance(bias) ? lastRegion : rng.pick(active)
    lastRegion = g

    const frontier = frontiers[g]
    const pick = rng.int(frontier.length)
    const cell = frontier[pick]
    const r = Math.floor(cell / n)
    const c = cell % n

    const open = []
    if (r > 0 && regions[idx(n, r - 1, c)] === -1) open.push(idx(n, r - 1, c))
    if (r < n - 1 && regions[idx(n, r + 1, c)] === -1) open.push(idx(n, r + 1, c))
    if (c > 0 && regions[idx(n, r, c - 1)] === -1) open.push(idx(n, r, c - 1))
    if (c < n - 1 && regions[idx(n, r, c + 1)] === -1) open.push(idx(n, r, c + 1))

    if (!open.length) {
      frontier.splice(pick, 1) // fully enclosed, retire it
      continue
    }

    const target = rng.pick(open)
    regions[target] = g
    frontier.push(target)
    remaining--
  }

  return regions
}

/* ---------------------------------------------------- human-style solving */

const RULES = { SINGLES: 1, CONFINEMENT: 2, TOUCH: 3 }

/**
 * Solve the way a person does: maintain candidate cells and repeatedly apply
 * deduction rules, never guessing. Returns which rule tiers were needed and
 * whether logic alone was enough. That is what difficulty actually measures —
 * not board size, but the hardest technique required.
 *
 * Rules, in increasing sophistication:
 *  1. SINGLES      a row/column/region with one candidate left must hold the crown.
 *  2. CONFINEMENT  if every candidate of a region lies in one row, no other cell
 *                  in that row can hold a crown (and the three symmetric cases).
 *  3. TOUCH        if every candidate of some unit touches cell X, then whichever
 *                  cell that unit uses will touch X, so X cannot hold a crown.
 */
export function logicSolve(n, regions, maxRule = RULES.TOUCH) {
  const cand = new Array(n * n).fill(true)
  const placed = new Array(n).fill(-1) // placed[row] = col
  const usedUnits = { row: new Set(), col: new Set(), region: new Set() }
  const tiers = new Set()
  const uses = { [RULES.SINGLES]: 0, [RULES.CONFINEMENT]: 0, [RULES.TOUCH]: 0 }
  let steps = 0

  const cellsOf = {
    row: (r) => Array.from({ length: n }, (_, c) => idx(n, r, c)),
    col: (c) => Array.from({ length: n }, (_, r) => idx(n, r, c)),
    region: (g) => {
      const out = []
      for (let i = 0; i < n * n; i++) if (regions[i] === g) out.push(i)
      return out
    },
  }

  const place = (cell) => {
    const r = Math.floor(cell / n)
    const c = cell % n
    placed[r] = c
    usedUnits.row.add(r)
    usedUnits.col.add(c)
    usedUnits.region.add(regions[cell])
    for (let i = 0; i < n * n; i++) {
      const rr = Math.floor(i / n)
      const cc = i % n
      const touching = Math.abs(rr - r) <= 1 && Math.abs(cc - c) <= 1
      if (rr === r || cc === c || regions[i] === regions[cell] || touching) cand[i] = false
    }
    cand[cell] = 'crown'
  }

  const candidatesIn = (cells) => cells.filter((i) => cand[i] === true)

  const units = () => {
    const list = []
    for (let r = 0; r < n; r++) if (!usedUnits.row.has(r)) list.push(cellsOf.row(r))
    for (let c = 0; c < n; c++) if (!usedUnits.col.has(c)) list.push(cellsOf.col(c))
    for (let g = 0; g < n; g++) if (!usedUnits.region.has(g)) list.push(cellsOf.region(g))
    return list
  }

  while (placed.filter((c) => c >= 0).length < n) {
    steps++
    if (steps > 500) break
    let progress = false

    // Rule 1: naked singles in any unit.
    for (const cells of units()) {
      const open = candidatesIn(cells)
      if (open.length === 0) return { solved: false, tiers, uses, contradiction: true, steps }
      if (open.length === 1) {
        tiers.add(RULES.SINGLES)
        uses[RULES.SINGLES]++
        place(open[0])
        progress = true
        break
      }
    }
    if (progress) continue

    // Rule 2: confinement, both directions between regions and lines.
    if (maxRule >= RULES.CONFINEMENT) {
      for (let g = 0; g < n && !progress; g++) {
        if (usedUnits.region.has(g)) continue
        const open = candidatesIn(cellsOf.region(g))
        const rows = new Set(open.map((i) => Math.floor(i / n)))
        const cols = new Set(open.map((i) => i % n))
        if (rows.size === 1) {
          const r = [...rows][0]
          for (const i of cellsOf.row(r)) {
            if (cand[i] === true && regions[i] !== g) {
              cand[i] = false
              progress = true
            }
          }
        }
        if (cols.size === 1) {
          const c = [...cols][0]
          for (const i of cellsOf.col(c)) {
            if (cand[i] === true && regions[i] !== g) {
              cand[i] = false
              progress = true
            }
          }
        }
        if (progress) {
          tiers.add(RULES.CONFINEMENT)
          uses[RULES.CONFINEMENT]++
        }
      }
      if (progress) continue

      for (const [kind, size] of [
        ['row', n],
        ['col', n],
      ]) {
        for (let u = 0; u < size && !progress; u++) {
          if (usedUnits[kind].has(u)) continue
          const open = candidatesIn(cellsOf[kind](u))
          const regs = new Set(open.map((i) => regions[i]))
          if (regs.size === 1) {
            const g = [...regs][0]
            for (const i of cellsOf.region(g)) {
              const inUnit = kind === 'row' ? Math.floor(i / n) === u : i % n === u
              if (cand[i] === true && !inUnit) {
                cand[i] = false
                progress = true
              }
            }
            if (progress) {
              tiers.add(RULES.CONFINEMENT)
              uses[RULES.CONFINEMENT]++
            }
          }
        }
        if (progress) break
      }
      if (progress) continue
    }

    // Rule 3: a cell every candidate of some unit would touch is dead.
    if (maxRule >= RULES.TOUCH) {
      const allUnits = units()
      for (let i = 0; i < n * n && !progress; i++) {
        if (cand[i] !== true) continue
        const r = Math.floor(i / n)
        const c = i % n
        for (const cells of allUnits) {
          const open = candidatesIn(cells)
          if (open.length < 2 || open.includes(i)) continue
          const allTouch = open.every((j) => {
            const jr = Math.floor(j / n)
            const jc = j % n
            return Math.abs(jr - r) <= 1 && Math.abs(jc - c) <= 1
          })
          if (allTouch) {
            cand[i] = false
            tiers.add(RULES.TOUCH)
            uses[RULES.TOUCH]++
            progress = true
            break
          }
        }
      }
      if (progress) continue
    }

    return { solved: false, tiers, uses, steps }
  }

  return { solved: placed.every((c) => c >= 0), tiers, uses, steps }
}

/**
 * Map the techniques a board needs onto a 1-5 scale, one level per genuine
 * step up in sophistication:
 *
 *   1  singles alone are enough
 *   2  needs confinement, but only once or twice
 *   3  needs confinement repeatedly, all the way through
 *   4  needs the touch rule
 *   5  pure logic is not enough — requires trial and error
 */
export function rateDifficulty(n, regions) {
  if (logicSolve(n, regions, RULES.SINGLES).solved) return 1

  const confine = logicSolve(n, regions, RULES.CONFINEMENT)
  if (confine.solved) return confine.uses[RULES.CONFINEMENT] <= 2 ? 2 : 3

  if (logicSolve(n, regions, RULES.TOUCH).solved) return 4
  return 5
}

/* ------------------------------------------------------------- generator */

const SIZE_FOR_DIFFICULTY = { 1: 7, 2: 8, 3: 8, 4: 9, 5: 9 }

/**
 * Generate a Queens board of a target difficulty. Boards are cheap to make and
 * cheap to rate, so we simply keep making them until one lands on target,
 * widening what we accept as the attempt budget runs down.
 */
export function generate(rng, difficulty = 3, opts = {}) {
  const n = opts.n ?? SIZE_FOR_DIFFICULTY[difficulty] ?? 8
  const attempts = opts.attempts ?? 220
  let fallback = null

  for (let attempt = 0; attempt < attempts; attempt++) {
    const placement = randomPlacement(n, rng)
    if (!placement) continue

    // Ragged regions tend to make harder puzzles, blobby ones easier, so bias
    // the growth toward the target before repairing.
    const bias = difficulty >= 4 ? 0.8 : difficulty >= 3 ? 0.6 : 0.35
    const regions = growRegions(n, placement, rng, bias)
    if (!regions) continue
    if (!repairToUnique(n, regions, placement, rng)) continue

    const rated = rateDifficulty(n, regions)
    const puzzle = { game: 'queens', n, regions, solution: placement, difficulty: rated }

    if (rated === difficulty) return puzzle
    // Keep the nearest miss so we always return something playable.
    if (!fallback || Math.abs(rated - difficulty) < Math.abs(fallback.difficulty - difficulty)) {
      fallback = puzzle
    }
  }

  return fallback ?? generate(makeRng(rng.int(1e9)), 3, { ...opts, attempts: 400 })
}

/* ------------------------------------------------------------ validation */

/**
 * Rule violations among the crowns currently on the board, for live feedback.
 * Takes an arbitrary set of crowned cells, because a player can place two in
 * a row even though a solution never would.
 */
export function findConflicts(n, regions, cells) {
  const bad = new Set()

  const byRow = new Map()
  const byCol = new Map()
  const byRegion = new Map()
  const push = (map, key, value) => {
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(value)
  }

  for (const i of cells) {
    push(byRow, Math.floor(i / n), i)
    push(byCol, i % n, i)
    push(byRegion, regions[i], i)
  }
  for (const group of [...byRow.values(), ...byCol.values(), ...byRegion.values()]) {
    if (group.length > 1) group.forEach((i) => bad.add(i))
  }
  for (const i of cells) {
    for (const j of cells) {
      if (i === j) continue
      const dr = Math.abs(Math.floor(i / n) - Math.floor(j / n))
      const dc = Math.abs((i % n) - (j % n))
      if (dr <= 1 && dc <= 1) {
        bad.add(i)
        bad.add(j)
      }
    }
  }

  return bad
}

/**
 * n crowns with no conflicts is necessarily the solution: with no duplicates
 * in any row, column or region, n crowns must occupy each exactly once.
 */
export function isSolved(n, regions, cells) {
  if (cells.length !== n) return false
  return findConflicts(n, regions, cells).size === 0
}

/** Cells a crown would make illegal — used to auto-place marks. */
export function shadowOf(n, regions, cell) {
  const r = Math.floor(cell / n)
  const c = cell % n
  const g = regions[cell]
  const out = []
  for (let i = 0; i < n * n; i++) {
    if (i === cell) continue
    const rr = Math.floor(i / n)
    const cc = i % n
    const touching = Math.abs(rr - r) <= 1 && Math.abs(cc - c) <= 1
    if (rr === r || cc === c || regions[i] === g || touching) out.push(i)
  }
  return out
}
