// Upload generated puzzles to Supabase.
//
//   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node tools/seed-supabase.mjs
//   ... node tools/seed-supabase.mjs --in puzzles.json
//
// Uses the service role key, which bypasses row-level security — that key must
// never go near the browser bundle or a git commit. Run this from your own
// machine only.

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_KEY

if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_KEY (Project Settings -> API -> service_role).')
  process.exit(1)
}

const inIndex = process.argv.indexOf('--in')
const file = inIndex > -1 ? process.argv[inIndex + 1] : 'puzzles.json'

let rows
try {
  rows = JSON.parse(readFileSync(file, 'utf8'))
} catch (err) {
  console.error(`Could not read ${file}. Run "npm run generate" first. (${err.message})`)
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

// Chunked so a long run does not hit the request size limit.
const CHUNK = 100
let written = 0

for (let i = 0; i < rows.length; i += CHUNK) {
  const batch = rows.slice(i, i + CHUNK)
  const { error } = await supabase.from('puzzles').upsert(batch, { onConflict: 'game,date' })
  if (error) {
    console.error(`Failed at row ${i}: ${error.message}`)
    process.exit(1)
  }
  written += batch.length
  process.stdout.write(`\rUploaded ${written}/${rows.length}`)
}

console.log(`\nDone. ${written} puzzles are live.`)
