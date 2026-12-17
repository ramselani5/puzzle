// Puzzle dates are handled in the player's own local time: "today" should mean
// the day on their wall clock, and the puzzle should roll over at their
// midnight. The date key (YYYY-MM-DD) is the shared identifier used for the
// seed, the Supabase row, and the leaderboard.

export const EPOCH = '2026-01-01'

export function toKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayKey() {
  return toKey(new Date())
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Puzzle number, counting from EPOCH, so the UI can say "Queens #351". */
export function puzzleNumber(key) {
  const ms = fromKey(key) - fromKey(EPOCH)
  return Math.floor(ms / 86400000) + 1
}

/** 0 = Sunday ... 6 = Saturday. Drives the weekday difficulty curve. */
export function weekday(key) {
  return fromKey(key).getDay()
}

/** Milliseconds until the next local midnight, for the "next puzzle in" timer. */
export function msUntilTomorrow() {
  const now = new Date()
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return midnight - now
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatLongDate(key) {
  return fromKey(key).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}
