// Validates the Pinpoint category set and exercises the guess matcher against
// the phrasings a real player is likely to type.
//
//   node tools/check-categories.mjs

import { CATEGORIES } from '../src/games/pinpoint/categories.js'
import { matches, normalise } from '../src/games/pinpoint/logic.js'

const problems = []
const names = new Set()

for (const category of CATEGORIES) {
  const where = `"${category.c}"`
  if (!category.c?.trim()) problems.push('a category has no name')
  if (names.has(category.c)) problems.push(`${where}: duplicated`)
  names.add(category.c)

  if (!Array.isArray(category.w) || category.w.length !== 5) {
    problems.push(`${where}: needs exactly 5 clues, has ${category.w?.length ?? 0}`)
  }
  if (new Set(category.w).size !== category.w?.length) problems.push(`${where}: repeats a clue`)
  if (!Array.isArray(category.a) || !category.a.length) problems.push(`${where}: no accepted keywords`)
  if (![1, 2, 3, 4, 5].includes(category.d)) problems.push(`${where}: difficulty ${category.d} is not 1-5`)

  // Its own name and keywords must be accepted, or the round is unwinnable.
  if (!matches(category.c, category)) problems.push(`${where}: does not accept its own name`)
  for (const keyword of category.a ?? []) {
    if (!matches(keyword, category)) problems.push(`${where}: does not accept its keyword "${keyword}"`)
  }
  // Plurals and common phrasings people actually type.
  for (const keyword of category.a ?? []) {
    const phrasings = [`${keyword}s`, `types of ${keyword}`, `kinds of ${keyword}`, ` ${keyword.toUpperCase()} `]
    for (const phrase of phrasings) {
      if (!matches(phrase, category)) problems.push(`${where}: rejects "${phrase.trim()}"`)
    }
  }
  // And it must not accept nonsense.
  for (const nonsense of ['banana split', 'qqqq', 'something else entirely']) {
    if (matches(nonsense, category)) problems.push(`${where}: wrongly accepts "${nonsense}"`)
  }
}

const spread = CATEGORIES.reduce((acc, c) => ({ ...acc, [c.d]: (acc[c.d] ?? 0) + 1 }), {})
console.log(`categories: ${CATEGORIES.length}`)
console.log('difficulty spread:', JSON.stringify(spread))

for (const [level, count] of Object.entries(spread)) {
  if (count < 10) problems.push(`difficulty ${level} has only ${count} categories (want 10+)`)
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`)
  for (const p of problems.slice(0, 40)) console.log('  ' + p)
  if (problems.length > 40) console.log(`  …and ${problems.length - 40} more`)
  process.exit(1)
}
console.log('Category set is clean.')
void normalise
