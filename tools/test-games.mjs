// Regression tests for every game engine.
//
//   npm test
//
// These exercise the same functions the React components call, so they catch
// the failures that actually break a game: a puzzle with no unique solution, a
// legal move being rejected, a wall that does not block, or a difficulty level
// that cannot be reached. No browser or test framework required.

import { makeRng } from '../src/lib/rng.js'
import * as Queens from '../src/games/queens/logic.js'
import * as Zip from '../src/games/zip/logic.js'
import { todayKey, msUntilTomorrow } from '../src/lib/date.js'
import * as Sudoku from '../src/games/sudoku/logic.js'
import * as Tango from '../src/games/tango/logic.js'
import * as Word from '../src/games/wordhunt/logic.js'
import * as Pinpoint from '../src/games/pinpoint/logic.js'
import { ANSWERS } from '../src/games/wordhunt/answers.js'
import { CATEGORIES } from '../src/games/pinpoint/categories.js'
import * as Wend from '../src/games/wend/logic.js'
import { THEMES } from '../src/games/wend/themes.js'

let failures = 0
let checks = 0
const check = (condition, message) => {
  checks++
  if (!condition) {
    console.log(`  FAIL: ${message}`)
    failures++
  }
}
const section = (name) => console.log(`\n${name}`)
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/* ---------------------------------------------------------------- Queens */

section('Queens')
for (let d = 1; d <= 5; d++) {
  const puzzle = Queens.generate(makeRng(`test:queens:${d}`), d)
  check(puzzle.difficulty === d, `d${d}: generated difficulty ${puzzle.difficulty}`)
  check(Queens.countSolutions(puzzle.n, puzzle.regions, 3) === 1, `d${d}: solution is not unique`)

  const regionCount = new Set(puzzle.regions).size
  check(regionCount === puzzle.n, `d${d}: ${regionCount} regions for an ${puzzle.n}-wide board`)

  // Playing the intended solution must register as solved, with no conflicts.
  const crowns = puzzle.solution.map((c, r) => Queens.idx(puzzle.n, r, c))
  check(Queens.isSolved(puzzle.n, puzzle.regions, crowns), `d${d}: the real solution is not accepted`)
  check(Queens.findConflicts(puzzle.n, puzzle.regions, crowns).size === 0, `d${d}: real solution reports conflicts`)

  // Auto-marking after every crown must cover the whole board.
  const covered = new Set(crowns)
  for (const cell of crowns) for (const j of Queens.shadowOf(puzzle.n, puzzle.regions, cell)) covered.add(j)
  check(covered.size === puzzle.n * puzzle.n, `d${d}: auto-mark leaves ${puzzle.n ** 2 - covered.size} cells blank`)

  // Two adjacent crowns must be flagged, and must not count as solved.
  check(Queens.findConflicts(puzzle.n, puzzle.regions, [0, 1]).size === 2, `d${d}: adjacent crowns not flagged`)
  check(!Queens.isSolved(puzzle.n, puzzle.regions, [0, 1]), `d${d}: bogus board reported solved`)
}

/* ------------------------------------------------------------ daily reset */

section('Daily reset')
{
  const midnight = Date.UTC(2026, 11, 24, 18, 30) // 00:00 on the 25th in India
  check(todayKey(midnight - 1) === '2026-12-24', 'day rolled over early')
  check(todayKey(midnight) === '2026-12-25', 'day did not roll over at midnight')
  check(msUntilTomorrow(midnight - 1000) === 1000, 'countdown does not reach the reset')
  check(msUntilTomorrow(midnight) === 86400000, 'a new day is not 24 hours long')
}

/* ------------------------------------------------------------------- Zip */

section('Zip')
for (let d = 1; d <= 5; d++) {
  const puzzle = Zip.generate(makeRng(`test:zip:${d}`), d)
  check(puzzle.difficulty === d, `d${d}: generated difficulty ${puzzle.difficulty}`)
  check(Zip.solve(puzzle, 3).solutions.length === 1, `d${d}: solution is not unique`)
  check(puzzle.solution[0] === puzzle.numbers.indexOf(1), `d${d}: path does not start on the 1`)

  // Drag along the intended path; every step must be legal.
  let drawn = [puzzle.solution[0]]
  for (let k = 1; k < puzzle.solution.length; k++) {
    const next = puzzle.solution[k]
    if (!Zip.canExtend(puzzle, drawn, next)) {
      check(false, `d${d}: legal step ${k} rejected`)
      break
    }
    drawn = [...drawn, next]
  }
  check(drawn.length === puzzle.rows * puzzle.cols, `d${d}: path did not fill the board`)
  check(Zip.isSolved(puzzle, drawn), `d${d}: finished path not accepted`)

  // A fast swipe: only the corners of the route are reported, never the squares between.
  const centre = (cell) => ({ x: (cell % puzzle.cols) + 0.5, y: Math.floor(cell / puzzle.cols) + 0.5 })
  const route = puzzle.solution
  const corners = route.filter((cell, i) => i === 0 || i === route.length - 1 || route[i + 1] - cell !== cell - route[i - 1])
  let swiped = [route[0]]
  corners.slice(1).forEach((cell, i) => (swiped = Zip.followDrag(puzzle, swiped, centre(corners[i]), centre(cell))))
  check(swiped.join() === route.join(), `d${d}: fast swipe did not follow the finger`)
  // A solved board is locked, so rewind from the corner before the end.
  swiped = route.slice(0, route.indexOf(corners.at(-2)) + 1)
  for (let i = corners.length - 2; i > 0; i--) swiped = Zip.followDrag(puzzle, swiped, centre(corners[i]), centre(corners[i - 1]))
  check(swiped.length === 1, `d${d}: swiping back did not rewind`)
  for (const [a, b] of puzzle.walls) {
    check(Zip.extendTo(puzzle, [a], b).length === 1, `d${d}: tap crossed a wall`)
  }

  let guided = [puzzle.solution[0]]
  while (guided.length < puzzle.solution.length) guided.push(Zip.nextHint(puzzle, guided).cell)
  check(Zip.isSolved(puzzle, guided), `d${d}: following hints does not solve the board`)
  const strayed = Zip.nextHint(puzzle, [...puzzle.solution.slice(0, 4), -1])
  check(strayed.wrong && strayed.cell === puzzle.solution[3], `d${d}: hint missed a wrong turn`)

  // Rewinding mid-path and resuming must work.
  const mid = Math.floor(drawn.length / 2)
  const rewound = drawn.slice(0, mid + 1)
  check(!Zip.isSolved(puzzle, rewound), `d${d}: partial path reported solved`)
  check(Zip.canExtend(puzzle, rewound, drawn[mid + 1]), `d${d}: cannot resume after rewinding`)

  // Walls must block, and cells cannot be revisited.
  if (puzzle.walls.length) {
    const [a, b] = puzzle.walls[0]
    check(!Zip.canExtend(puzzle, [a], b), `d${d}: path crossed a wall`)
  }
  check(!Zip.canExtend(puzzle, drawn.slice(0, 3), drawn[0]), `d${d}: allowed revisiting a cell`)
}

/* ----------------------------------------------------------- Mini Sudoku */

section('Mini Sudoku')
for (let d = 1; d <= 5; d++) {
  const puzzle = Sudoku.generate(makeRng(`test:sudoku:${d}`), d)
  check(puzzle.difficulty === d, `d${d}: generated difficulty ${puzzle.difficulty}`)
  check(Sudoku.countSolutions(puzzle.givens, 3) === 1, `d${d}: solution is not unique`)
  check(Sudoku.isSolved(puzzle.solution), `d${d}: solution breaks the rules`)
  check(Sudoku.findConflicts(puzzle.givens).size === 0, `d${d}: the clues conflict with each other`)
  check(
    puzzle.givens.every((v, i) => v === 0 || v === puzzle.solution[i]),
    `d${d}: a clue contradicts the solution`,
  )
  check(Sudoku.rateDifficulty(puzzle.givens) === puzzle.difficulty, `d${d}: rating is not reproducible`)

  const clues = puzzle.givens.filter((v) => v > 0).length
  check(clues >= 8 && clues <= 20, `d${d}: ${clues} clues is outside the playable range`)

  // A duplicate in a row must be caught.
  const broken = puzzle.solution.slice()
  broken[1] = broken[0]
  check(Sudoku.findConflicts(broken).size >= 2, `d${d}: duplicate digit not flagged`)
  check(!Sudoku.isSolved(broken), `d${d}: board with a duplicate reported solved`)
}

/* ----------------------------------------------------------------- Tango */

section('Tango')
check(Tango.PATTERNS.length === 14, `expected 14 legal line patterns, got ${Tango.PATTERNS.length}`)
for (let d = 1; d <= 5; d++) {
  const puzzle = Tango.generate(makeRng(`test:tango:${d}`), d)
  check(puzzle.difficulty === d, `d${d}: generated difficulty ${puzzle.difficulty}`)
  check(Tango.countSolutions(puzzle, 3) === 1, `d${d}: solution is not unique`)
  check(Tango.isSolved(puzzle, puzzle.solution), `d${d}: solution breaks the rules`)
  check(Tango.findConflicts(puzzle, puzzle.givens).size === 0, `d${d}: the clues conflict`)
  check(
    puzzle.givens.every((v, i) => v === 0 || v === puzzle.solution[i]),
    `d${d}: a clue contradicts the solution`,
  )
  check(
    puzzle.signs.every((s) => (puzzle.solution[s.a] === puzzle.solution[s.b]) === s.eq),
    `d${d}: a sign disagrees with the solution`,
  )
  check(Tango.rateDifficulty(puzzle) === puzzle.difficulty, `d${d}: rating is not reproducible`)

  // Four of a symbol in one row must be flagged.
  const broken = puzzle.solution.slice()
  for (let c = 0; c < 4; c++) broken[c] = Tango.SUN
  check(Tango.findConflicts(puzzle, broken).size > 0, `d${d}: unbalanced row not flagged`)
}

/* ------------------------------------------------------------- Word Hunt */

section('Word Hunt')
// Repeated letters are where this scoring usually goes wrong.
check(
  eq(Word.scoreGuess('allow', 'alarm'), ['correct', 'correct', 'absent', 'absent', 'absent']),
  'allow/alarm scored wrong',
)
check(
  eq(Word.scoreGuess('speed', 'erase'), ['present', 'absent', 'present', 'present', 'absent']),
  'speed/erase: both E\'s in the answer should earn a yellow',
)
check(
  eq(Word.scoreGuess('abbey', 'babes'), ['present', 'present', 'correct', 'correct', 'absent']),
  'abbey/babes scored wrong',
)
check(eq(Word.scoreGuess('crane', 'crane'), new Array(5).fill('correct')), 'exact match not all green')
check(Word.isValidGuess('crane') && !Word.isValidGuess('zzzzz'), 'guess validation is wrong')
check(Word.hardModeViolation('trout', ['crane'], 'crane') !== null, 'hard mode should demand known letters')
check(Word.hardModeViolation('crane', ['crane'], 'crane') === null, 'hard mode rejected the answer itself')
check(Word.shareGrid(['crane', 'crate'], 'crate') === '🟩🟩🟩⬜🟩\n🟩🟩🟩🟩🟩', 'share grid is wrong')

const wordPools = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
for (const word of ANSWERS) wordPools[Word.rateDifficulty(word)]++
for (let d = 1; d <= 5; d++) check(wordPools[d] >= 40, `d${d}: only ${wordPools[d]} answers in the pool`)
for (let d = 1; d <= 5; d++) {
  const puzzle = Word.generate(makeRng(`test:word:${d}`), d)
  check(puzzle.difficulty === d, `d${d}: generated difficulty ${puzzle.difficulty}`)
  const answer = Word.revealAnswer(puzzle)
  check(/^[a-z]{5}$/.test(answer), `d${d}: answer "${answer}" is malformed`)
  check(answer !== puzzle.token, `d${d}: answer is stored unscrambled`)
  check(
    Word.revealAnswer(Word.generate(makeRng(`test:word:${d}`), d)) === answer,
    `d${d}: not deterministic for the same seed`,
  )
}

/* -------------------------------------------------------------- Pinpoint */

section('Pinpoint')
for (let d = 1; d <= 5; d++) {
  const puzzle = Pinpoint.generate(makeRng(`test:pinpoint:${d}`), d)
  check(puzzle.difficulty === d, `d${d}: generated difficulty ${puzzle.difficulty}`)
  check(puzzle.clues.length === 5, `d${d}: ${puzzle.clues.length} clues`)
  check(puzzle.options.includes(puzzle.category), `d${d}: the right answer is missing from the choices`)
  check(new Set(puzzle.options).size === puzzle.options.length, `d${d}: duplicate choices`)

  const target = { c: puzzle.category, a: puzzle.accept }
  check(Pinpoint.matches(puzzle.category, target), `d${d}: own category name rejected`)
  check(!Pinpoint.matches('completely unrelated', target), `d${d}: nonsense accepted`)
}
check(Pinpoint.scoreFor(1) === 5 && Pinpoint.scoreFor(5) === 1, 'scoring curve is wrong')
check(Pinpoint.shareGrid(2, true) === '🟥🟩⬜⬜⬜', `share grid wrong: ${Pinpoint.shareGrid(2, true)}`)
check(Pinpoint.shareGrid(5, false) === '🟥🟥🟥🟥🟥', `lost share grid wrong: ${Pinpoint.shareGrid(5, false)}`)
check(CATEGORIES.length >= 50, `only ${CATEGORIES.length} categories`)

/* ------------------------------------------------------------------ Wend */

section('Wend')
const { SIZE: WS, BLOCK: WB } = Wend
for (let d = 1; d <= 5; d++) {
  for (let s = 0; s < 8; s++) {
    const puzzle = Wend.generate(makeRng(`test:wend:${d}:${s}`), d)
    const words = Wend.revealWords(puzzle)
    const level = Wend.LEVELS[d]
    const letters = words.reduce((n, w) => n + w.length, 0)
    const grid = puzzle.grid
    check(puzzle.difficulty === d, `d${d}: generated difficulty ${puzzle.difficulty}`)
    check(grid.length === WS * WS, `d${d}: grid has ${grid.length} squares`)
    check(words.length === level.count, `d${d}: ${words.length} words`)
    check(letters >= level.min && letters <= level.max, `d${d}: ${letters} letters`)
    check([...grid].filter((ch) => ch !== WB).length === letters, `d${d}: letter squares do not match the words`)
    const free = new Set([...grid].flatMap((ch, i) => (ch === WB ? [] : [i])))
    const solution = Wend.solve(grid, words, free)
    check(solution !== null, `d${d}: board cannot be solved`)
    if (!solution) continue
    // Playing the solution word by word must lock every word in and never
    // be refused as blocking.
    const found = []
    for (const word of words) {
      const verdict = Wend.judgePath(grid, words, found, solution[word])
      check(verdict.kind === 'found' && verdict.word === word, `d${d}: ${word} refused (${verdict.kind})`)
      found.push({ word, path: solution[word] })
    }
    check(Wend.freeCells(grid, found).size === 0, `d${d}: squares left over after every word`)
  }
}

// A tiny hand-made board: CAT across the top, DOG down the left below it.
{
  const B = WB
  const grid = ['c', 'a', 't', B, B, B, 'd', B, B, B, B, B, 'o', B, B, B, B, B, 'g', ...Array(17).fill(B)].join('')
  const words = ['cat', 'dog']
  check(Wend.judgePath(grid, words, [], [0, 1, 2]).kind === 'found', 'CAT not accepted')
  check(Wend.judgePath(grid, words, [], [0, 1]).kind === 'none', 'partial word accepted')
  check(Wend.pathIsOnTrack(grid, words, [], [6, 12]), 'DO… should be on track')
  check(!Wend.pathIsOnTrack(grid, words, [], [1, 0]), 'AC… should not be on track')
  check(Wend.shareGrid(words, { dog: 2 }) === '🟩🟨', `share grid wrong: ${Wend.shareGrid(words, { dog: 2 })}`)
}

for (const theme of THEMES) {
  for (const word of theme.words) {
    if (!/^[a-z]+$/.test(word) || word.length < Wend.MIN_WORD || word.length > Wend.MAX_WORD) {
      check(false, `${theme.name}: bad word "${word}"`)
    }
    if (theme.words.some((other) => other !== word && other.startsWith(word))) {
      check(false, `${theme.name}: "${word}" is the start of another word`)
    }
  }
  check(new Set(theme.words).size === theme.words.length, `${theme.name}: duplicate words`)
  check(theme.words.length >= 7, `${theme.name}: only ${theme.words.length} words`)
}
check(THEMES.length >= 50, `only ${THEMES.length} Wend themes`)

/* ----------------------------------------------------------------- done */

console.log(
  failures === 0
    ? `\nAll ${checks} checks passed.`
    : `\n${failures} of ${checks} checks failed.`,
)
process.exit(failures === 0 ? 0 : 1)
