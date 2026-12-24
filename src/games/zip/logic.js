// Zip: draw one continuous path that starts at 1, touches the numbered cells
// in ascending order, ends on the highest number, and fills every cell on the
// board exactly once. Some edges are walls the path may not cross.
//
// Formally that is a Hamiltonian path with ordered waypoints, which is the
// source of both the fun and the generator's difficulty.

import { makeRng } from '../../lib/rng.js'

export const edgeKey = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`)

export function neighborsOf(cell, rows, cols, walls) {
  const r = Math.floor(cell / cols)
  const c = cell % cols
  const out = []
  if (r > 0) out.push(cell - cols)
  if (r < rows - 1) out.push(cell + cols)
  if (c > 0) out.push(cell - 1)
  if (c < cols - 1) out.push(cell + 1)
  return walls ? out.filter((n) => !walls.has(edgeKey(cell, n))) : out
}

/* ------------------------------------------------------- random path */

/**
 * A uniformly-ish random Hamiltonian path, built by "backbite": start from a
 * boustrophedon snake (which is trivially Hamiltonian) and repeatedly fold an
 * end of the path onto one of its own neighbours. Each fold reverses a
 * suffix, so the path stays Hamiltonian throughout — thousands of folds later
 * it no longer looks anything like a snake.
 */
function randomHamiltonianPath(rows, cols, rng, folds) {
  let path = []
  for (let r = 0; r < rows; r++) {
    const row = Array.from({ length: cols }, (_, c) => r * cols + c)
    path.push(...(r % 2 === 0 ? row : row.reverse()))
  }

  const position = new Array(rows * cols)
  path.forEach((cell, i) => (position[cell] = i))

  for (let f = 0; f < folds; f++) {
    const fromTail = rng.chance(0.5)
    const end = fromTail ? path[path.length - 1] : path[0]
    const nbrs = neighborsOf(end, rows, cols, null)
    const v = rng.pick(nbrs)
    const i = position[v]

    if (fromTail) {
      if (i === path.length - 2) continue
      const tail = path.splice(i + 1).reverse()
      path.push(...tail)
    } else {
      if (i === 1) continue
      const head = path.splice(0, i).reverse()
      path.unshift(...head)
    }
    path.forEach((cell, k) => (position[cell] = k))
  }

  return path
}

/* ------------------------------------------------------------- solving */

/**
 * Count solutions up to `cap`, returning them so the generator can repair a
 * board against a specific rival path.
 *
 * Three prunes keep this tractable: the next number must be the one we expect,
 * every unvisited cell must still be reachable as one connected blob, and no
 * unvisited cell may be left with fewer open neighbours than it needs.
 */
export function buildAdjacency(puzzle) {
  const { rows, cols } = puzzle
  const walls = new Set(puzzle.walls.map(([a, b]) => edgeKey(a, b)))
  const total = rows * cols
  const adj = new Array(total)
  for (let cell = 0; cell < total; cell++) adj[cell] = neighborsOf(cell, rows, cols, walls)
  return adj
}

export function solve(puzzle, cap = 2, nodeCap = 400000) {
  const { rows, cols, numbers } = puzzle
  const total = rows * cols

  const maxNumber = Math.max(...numbers)
  const start = numbers.indexOf(1)
  const finish = numbers.indexOf(maxNumber)
  if (start < 0 || finish < 0) return { solutions: [], nodes: 0 }

  // Adjacency is computed once. Rebuilding it per search node (hashing a
  // string edge key for every neighbour) was costing more than the search.
  const adj = buildAdjacency(puzzle)

  const visited = new Uint8Array(total)
  const seen = new Int32Array(total) // stamp-marked instead of reallocated
  const queue = new Int32Array(total)
  let stamp = 0
  const path = []
  const solutions = []
  let nodes = 0
  let exhausted = false

  const reachableOk = (from, remaining) => {
    // Flood the unvisited cells from the current position; if any unvisited
    // cell cannot be reached, this branch is already dead.
    stamp++
    let head = 0
    let tail = 0
    let count = 0
    for (const n of adj[from]) {
      if (!visited[n] && seen[n] !== stamp) {
        seen[n] = stamp
        queue[tail++] = n
        count++
      }
    }
    while (head < tail) {
      const cell = queue[head++]
      for (const n of adj[cell]) {
        if (!visited[n] && seen[n] !== stamp) {
          seen[n] = stamp
          queue[tail++] = n
          count++
        }
      }
    }
    if (count !== remaining) return false

    // The path must still be able to leave every cell it enters: an unvisited
    // cell with only one open neighbour can only be a dead end, and exactly
    // one dead end is allowed (the finish).
    let deadEnds = 0
    for (let k = 0; k < tail; k++) {
      const cell = queue[k]
      if (cell === finish) continue
      let open = 0
      for (const n of adj[cell]) {
        if (!visited[n] || n === from) open++
      }
      if (open <= 1 && ++deadEnds > 1) return false
    }
    return true
  }

  const walk = (cell, expected) => {
    if (solutions.length >= cap || exhausted) return
    if (++nodes > nodeCap) {
      exhausted = true
      return
    }

    visited[cell] = 1
    path.push(cell)

    const num = numbers[cell]
    let nextExpected = expected
    let valid = true
    if (num > 0) {
      if (num === expected) nextExpected = expected + 1
      else valid = false
    }

    if (valid) {
      if (path.length === total) {
        if (cell === finish && nextExpected > maxNumber) solutions.push(path.slice())
      } else if (cell !== finish && reachableOk(cell, total - path.length)) {
        for (const n of adj[cell]) {
          if (!visited[n]) walk(n, nextExpected)
          if (solutions.length >= cap || exhausted) break
        }
      }
    }

    visited[cell] = 0
    path.pop()
  }

  walk(start, 1)
  return { solutions, nodes, exhausted }
}

/**
 * Solve using only forced moves — never guessing. A board a person can walk
 * straight through with no decisions is an easy board.
 */
export function forcedSolve(puzzle) {
  const { rows, cols, numbers } = puzzle
  const adj = buildAdjacency(puzzle)
  const total = rows * cols
  const maxNumber = Math.max(...numbers)
  const finish = numbers.indexOf(maxNumber)

  let cell = numbers.indexOf(1)
  if (cell < 0) return { solved: false, filled: 0 }

  const visited = new Array(total).fill(false)
  visited[cell] = true
  let filled = 1
  let expected = 2

  while (filled < total) {
    const options = adj[cell].filter((n) => {
      if (visited[n]) return false
      const num = numbers[n]
      if (num > 0 && num !== expected) return false
      if (n === finish && filled + 1 < total) return false
      return true
    })
    if (options.length !== 1) return { solved: false, filled }

    cell = options[0]
    visited[cell] = true
    if (numbers[cell] > 0) expected++
    filled++
  }

  return { solved: cell === finish, filled }
}

/* ------------------------------------------------------------ generator */

/**
 * Add walls until the intended path is the only solution.
 *
 * Same principle as the Queens repair: any rival path must cross an edge the
 * intended path does not use, so walling that edge kills the rival and leaves
 * the intended path untouched. Progress is guaranteed on every step.
 */
function repairToUnique(puzzle, truePath, rng, maxWalls = 24) {
  const pathEdges = new Set()
  for (let i = 0; i < truePath.length - 1; i++) pathEdges.add(edgeKey(truePath[i], truePath[i + 1]))

  for (let added = 0; added <= maxWalls; added++) {
    const { solutions, exhausted } = solve(puzzle, 2)
    if (exhausted) return false
    if (solutions.length === 0) return false
    if (solutions.length === 1) return true

    const rival = solutions.find((s) => s.some((cell, i) => cell !== truePath[i]))
    if (!rival) return true

    const options = []
    for (let i = 0; i < rival.length - 1; i++) {
      const key = edgeKey(rival[i], rival[i + 1])
      if (!pathEdges.has(key)) options.push([rival[i], rival[i + 1]])
    }
    if (!options.length) return false

    puzzle.walls.push(rng.pick(options))
  }
  return false
}

/** How many numbered cells a board of each difficulty gets. */
const NUMBERS_FOR_DIFFICULTY = { 1: 10, 2: 8, 3: 7, 4: 6, 5: 5 }

/**
 * What makes a Zip board hard is mostly how much of the path it hands you:
 * ten waypoints on a 36-cell board leaves short, nearly-forced hops, while
 * five leaves long stretches you have to reason out. So waypoint count sets
 * the band, and measured search effort nudges a board that turns out to be
 * unusually tame or unusually thorny for its band.
 */
export function rateDifficulty(puzzle) {
  const count = puzzle.numbers.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0)
  const base = count >= 10 ? 1 : count >= 9 ? 2 : count >= 8 ? 2 : count >= 7 ? 3 : count >= 6 ? 4 : 5

  const { nodes, exhausted } = solve(puzzle, 2, 200000)
  if (exhausted) return 5

  let rated = base
  if (nodes <= 80 && base > 1) rated = base - 1
  else if (nodes > 6000) rated = base + 1

  return Math.max(1, Math.min(5, rated))
}

export function generate(rng, difficulty = 3, opts = {}) {
  const rows = opts.rows ?? 6
  const cols = opts.cols ?? 6
  const attempts = opts.attempts ?? 60
  const wantNumbers = opts.numbers ?? NUMBERS_FOR_DIFFICULTY[difficulty] ?? 7
  let fallback = null

  for (let attempt = 0; attempt < attempts; attempt++) {
    const path = randomHamiltonianPath(rows, cols, rng, rows * cols * 12)
    const total = rows * cols

    // Waypoints always include both ends; the rest are spread along the path
    // with a little jitter so they are not evenly spaced.
    const count = Math.max(3, Math.min(wantNumbers, 12))
    const picks = new Set([0, total - 1])
    for (let k = 1; k < count - 1; k++) {
      const ideal = Math.round((k * (total - 1)) / (count - 1))
      const jitter = rng.range(-2, 2)
      const at = Math.max(1, Math.min(total - 2, ideal + jitter))
      picks.add(at)
    }

    const ordered = [...picks].sort((a, b) => a - b)
    const numbers = new Array(total).fill(0)
    ordered.forEach((pathIndex, i) => (numbers[path[pathIndex]] = i + 1))

    const puzzle = { game: 'zip', rows, cols, numbers, walls: [], solution: path }
    if (!repairToUnique(puzzle, path, rng)) continue

    const rated = rateDifficulty(puzzle)
    const result = { ...puzzle, difficulty: rated }
    if (rated === difficulty) return result
    if (!fallback || Math.abs(rated - difficulty) < Math.abs(fallback.difficulty - difficulty)) {
      fallback = result
    }
  }

  return fallback ?? generate(makeRng(rng.int(1e9)), 3, { ...opts, attempts: 120 })
}

/* ------------------------------------------------------------ gameplay */

/** Is `next` a legal continuation of the drawn path? */
export function canExtend(puzzle, drawn, next) {
  if (drawn.includes(next)) return false
  const head = drawn[drawn.length - 1]
  const walls = new Set(puzzle.walls.map(([a, b]) => edgeKey(a, b)))
  if (!neighborsOf(head, puzzle.rows, puzzle.cols, walls).includes(next)) return false

  const num = puzzle.numbers[next]
  if (num > 0) {
    const expected = drawn.filter((c) => puzzle.numbers[c] > 0).length + 1
    if (num !== expected) return false
  }
  return true
}

/**
 * Extend the path to `target`, filling in the squares between when they are in
 * a clear straight line or just round one corner (`via` is the corner to
 * prefer). Returns the same array if there is no legal way there.
 */
export function extendTo(puzzle, drawn, target, { via = -1, reach = Infinity } = {}) {
  const { cols } = puzzle
  const head = drawn[drawn.length - 1]
  const dr = Math.floor(target / cols) - Math.floor(head / cols)
  const dc = (target % cols) - (head % cols)

  const routes = []
  if ((dr === 0) !== (dc === 0)) {
    const distance = Math.abs(dr + dc)
    if (distance > reach) return drawn
    const step = Math.sign(dr) * cols + Math.sign(dc)
    routes.push(Array.from({ length: distance }, (_, i) => head + step * (i + 1)))
  } else if (Math.abs(dr) === 1 && Math.abs(dc) === 1) {
    const corners = [head + dc, head + dr * cols]
    if (corners[1] === via) corners.reverse()
    routes.push(...corners.map((corner) => [corner, target]))
  }

  for (const route of routes) {
    let path = drawn
    for (const cell of route) path = path && canExtend(puzzle, path, cell) ? [...path, cell] : null
    if (path) return path
  }
  return drawn
}

const EDGE = 0.18 // how far into a square a finger must be to count as in it

/**
 * Follow a finger from one point to another, in units of squares. Phones report
 * a fast swipe as a few points far apart, so the line between them is walked
 * rather than only looking at where each point landed.
 *
 * Going back one square rewinds, as does cutting back round a corner. Crossing
 * an older part of the path is ignored, so a quick swipe cannot wipe it out.
 */
export function followDrag(puzzle, drawn, from, to) {
  const { rows, cols } = puzzle
  const clamp = (v, max) => Math.max(0.2, Math.min(max - 0.2, v)) // sliding off the edge still counts
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) * 10))

  let path = drawn
  let via = -1
  let current = -1
  for (let i = 0; i <= steps; i++) {
    if (isSolved(puzzle, path)) return path
    const x = clamp(from.x + ((to.x - from.x) * i) / steps, cols)
    const y = clamp(from.y + ((to.y - from.y) * i) / steps, rows)
    const cell = Math.floor(y) * cols + Math.floor(x)
    if (cell !== current) {
      via = current
      current = cell
    }
    const inside = Math.min(x % 1, 1 - (x % 1), y % 1, 1 - (y % 1)) >= EDGE
    if (!inside) continue

    const at = path.indexOf(cell)
    if (at < 0) path = extendTo(puzzle, path, cell, { via, reach: 2 })
    else if (at < path.length - 1 && at >= path.length - 3) path = path.slice(0, at + 1)
  }
  return path
}

/**
 * What to tell a stuck player. The solution is unique, so the first square that
 * leaves it is a definite mistake: `cell` is then the last good square, to
 * rewind to. Otherwise `cell` is the next square of the path.
 */
export function nextHint(puzzle, drawn) {
  const { solution } = puzzle
  const wrongAt = drawn.findIndex((cell, i) => cell !== solution[i])
  if (wrongAt > 0) return { wrong: true, cell: solution[wrongAt - 1] }
  return { wrong: false, cell: solution[drawn.length] }
}

export function isSolved(puzzle, drawn) {
  const total = puzzle.rows * puzzle.cols
  if (drawn.length !== total) return false
  const maxNumber = Math.max(...puzzle.numbers)
  return puzzle.numbers[drawn[drawn.length - 1]] === maxNumber
}
