// Offline puzzle generator.
//
//   node tools/generate.mjs --days 120                 # from today
//   node tools/generate.mjs --from 2027-01-01 --days 90
//   node tools/generate.mjs --days 30 --games queens
//
// Writes puzzles.json, an array of rows ready for tools/seed-supabase.mjs.
// Generating offline is what lets every puzzle be difficulty-rated by the
// solver before anyone sees it; the browser never has to do that work.

import { writeFileSync } from 'node:fs'
import { makeRng } from '../src/lib/rng.js'
import { toKey, fromKey, todayKey } from '../src/lib/date.js'
import { difficultyForDate, DIFFICULTY_LABELS } from '../src/lib/difficulty.js'
import { generate as generateQueens } from '../src/games/queens/logic.js'
import { generate as generateZip } from '../src/games/zip/logic.js'
import { generate as generateTango } from '../src/games/tango/logic.js'
import { generate as generateSudoku } from '../src/games/sudoku/logic.js'
import { generate as generatePinpoint } from '../src/games/pinpoint/logic.js'
import { generate as generateWordHunt } from '../src/games/wordhunt/logic.js'
import { generate as generateWend } from '../src/games/wend/logic.js'

const GENERATORS = {
  queens: generateQueens,
  zip: generateZip,
  tango: generateTango,
  sudoku: generateSudoku,
  pinpoint: generatePinpoint,
  wordhunt: generateWordHunt,
  wend: generateWend,
}

function parseArgs(argv) {
  const args = { days: 60, from: todayKey(), out: 'puzzles.json', games: Object.keys(GENERATORS) }
  for (let i = 2; i < argv.length; i += 2) {
    const key = argv[i].replace(/^--/, '')
    const value = argv[i + 1]
    if (key === 'days') args.days = Number(value)
    else if (key === 'from') args.from = value
    else if (key === 'out') args.out = value
    else if (key === 'games') args.games = value.split(',')
    else {
      console.error(`Unknown option --${key}`)
      process.exit(1)
    }
  }
  return args
}

const args = parseArgs(process.argv)
const unknown = args.games.filter((g) => !GENERATORS[g])
if (unknown.length) {
  console.error(`No generator for: ${unknown.join(', ')}. Known games: ${Object.keys(GENERATORS).join(', ')}`)
  process.exit(1)
}

const rows = []
const misses = []
const started = Date.now()

for (const game of args.games) {
  const generate = GENERATORS[game]
  for (let day = 0; day < args.days; day++) {
    const date = fromKey(args.from)
    date.setDate(date.getDate() + day)
    const dateKey = toKey(date)
    const target = difficultyForDate(dateKey)

    // Same seed the browser would use, so a row added here and a fallback
    // generated client-side are the same puzzle.
    const puzzle = generate(makeRng(`${game}:${dateKey}`), target)
    if (puzzle.difficulty !== target) misses.push(`${game} ${dateKey}: wanted ${target}, got ${puzzle.difficulty}`)

    rows.push({ game, date: dateKey, difficulty: puzzle.difficulty, data: puzzle })
  }
  console.log(`${game}: ${args.days} puzzles`)
}

writeFileSync(args.out, JSON.stringify(rows, null, 0))

const spread = rows.reduce((acc, r) => ({ ...acc, [r.difficulty]: (acc[r.difficulty] ?? 0) + 1 }), {})
console.log(`\nWrote ${rows.length} puzzles to ${args.out} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
console.log(
  'Difficulty spread: ' +
    Object.entries(spread)
      .sort()
      .map(([d, n]) => `${DIFFICULTY_LABELS[d]} ${n}`)
      .join(', '),
)
if (misses.length) {
  console.log(`\n${misses.length} puzzle(s) missed their target difficulty (nearest match used):`)
  for (const miss of misses.slice(0, 10)) console.log('  ' + miss)
  if (misses.length > 10) console.log(`  …and ${misses.length - 10} more`)
}
