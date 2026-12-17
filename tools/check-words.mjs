// Validates the Word Hunt answer list: every answer must be five lower-case
// letters, unique, and present in the guess dictionary — otherwise a player
// could be shown an answer the game itself would have rejected as a guess.
//
//   node tools/check-words.mjs

import { ANSWERS } from '../src/games/wordhunt/answers.js'
import { ALLOWED } from '../src/games/wordhunt/allowed.js'

const problems = []
const seen = new Set()

for (const word of ANSWERS) {
  if (!/^[a-z]{5}$/.test(word)) problems.push(`${word}: not five lower-case letters`)
  else if (seen.has(word)) problems.push(`${word}: duplicated`)
  else if (!ALLOWED.has(word)) problems.push(`${word}: missing from the guess dictionary`)
  seen.add(word)
}

console.log(`answers: ${ANSWERS.length}, dictionary: ${ALLOWED.size}`)
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`)
  for (const p of problems) console.log('  ' + p)
  process.exit(1)
}
console.log('Answer list is clean.')
