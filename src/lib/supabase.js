// Supabase is optional. With no credentials configured the app still works
// fully offline — puzzles fall back to local generation and the leaderboard
// panel reports that it is not set up, rather than erroring.

import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && key)

export const supabase = isConfigured ? createClient(url, key, { auth: { persistSession: false } }) : null

/** Today's puzzle for a game, or null if absent/unreachable. */
export async function fetchPuzzle(game, dateKey) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('puzzles')
    .select('data, difficulty')
    .eq('game', game)
    .eq('date', dateKey)
    .maybeSingle()
  if (error || !data) return null
  return { ...data.data, difficulty: data.difficulty }
}

/**
 * Submit a daily result. The table has a unique constraint on
 * (game, date, player), and we ignore conflicts, so a player's first
 * submission for a day is the one that counts.
 */
export async function submitScore(game, dateKey, { player, timeMs, mistakes, won }) {
  if (!supabase || !player) return { ok: false, reason: 'not-configured' }
  const { error } = await supabase
    .from('scores')
    .upsert(
      { game, date: dateKey, player, time_ms: timeMs, mistakes, won },
      { onConflict: 'game,date,player', ignoreDuplicates: true },
    )
  return error ? { ok: false, reason: error.message } : { ok: true }
}

/** Leaderboard for one game on one day, fastest wins first. */
export async function fetchLeaderboard(game, dateKey) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('scores')
    .select('player, time_ms, mistakes, won')
    .eq('game', game)
    .eq('date', dateKey)
    .order('won', { ascending: false })
    .order('time_ms', { ascending: true })
    .limit(50)
  if (error) return null
  return data
}

/** Every game's results for one day, for the combined home-screen board. */
export async function fetchDayBoard(dateKey) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('scores')
    .select('game, player, time_ms, mistakes, won')
    .eq('date', dateKey)
    .limit(500)
  if (error) return null
  return data
}
