// The puzzle day is one shared clock, not each device's own: it rolls over at
// midnight India time everywhere, so every device is on the same puzzles at the
// same moment whatever its time zone is set to. The date key (YYYY-MM-DD) is the shared identifier used for the
// seed, the Supabase row, and the leaderboard.

export const EPOCH = '2026-01-01'

const DAY_MS = 86400000
const RESET_OFFSET_MS = 5.5 * 60 * 60 * 1000 // UTC+5:30, which has no daylight saving

export function toKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayKey(now = Date.now()) {
  return new Date(now + RESET_OFFSET_MS).toISOString().slice(0, 10)
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Puzzle number, counting from EPOCH, so the UI can say "Queens #351". */
export function puzzleNumber(key) {
  const ms = fromKey(key) - fromKey(EPOCH)
  return Math.round(ms / DAY_MS) + 1
}

/** 0 = Sunday ... 6 = Saturday. Drives the weekday difficulty curve. */
export function weekday(key) {
  return fromKey(key).getDay()
}

/** Milliseconds until the next reset, for the "next puzzle in" timer. */
export function msUntilTomorrow(now = Date.now()) {
  return DAY_MS - ((now + RESET_OFFSET_MS) % DAY_MS)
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
