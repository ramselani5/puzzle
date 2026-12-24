// Local persistence: player name, per-game stats and streaks, in-progress
// boards, and settings. Everything here is best-effort — if localStorage is
// unavailable (private browsing, storage full) the app still plays, it just
// forgets.

import { fromKey, toKey } from './date.js'

const PREFIX = 'ds:'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

/* ---------------------------------------------------------------- player */

export function getPlayerName() {
  return read('player', '')
}

export function setPlayerName(name) {
  write('player', name.trim().slice(0, 20))
}

/* -------------------------------------------------------------- settings */

const DEFAULT_SETTINGS = {
  // Off by default: auto-placing X's does a chunk of the deduction for you, so
  // it should be something a player opts into rather than switches off.
  autoMark: false,
  showTimer: true,
  hardMode: false,
}

export function getSettings() {
  return { ...DEFAULT_SETTINGS, ...read('settings', {}) }
}

export function setSetting(key, value) {
  write('settings', { ...getSettings(), [key]: value })
}

/* ----------------------------------------------------------------- stats */

const DEFAULT_STATS = {
  played: 0,
  won: 0,
  currentStreak: 0,
  maxStreak: 0,
  bestTimeMs: null,
  lastPlayedKey: null,
  lastWonKey: null,
}

export function getStats(gameId) {
  return { ...DEFAULT_STATS, ...read(`stats:${gameId}`, {}) }
}

function isDayBefore(earlierKey, laterKey) {
  if (!earlierKey) return false
  const next = fromKey(earlierKey)
  next.setDate(next.getDate() + 1)
  return toKey(next) === laterKey
}

/**
 * Record the outcome of a daily puzzle. Replaying the same day is ignored so
 * stats cannot be inflated by reloading, and practice puzzles never touch
 * stats at all (callers pass dateKey only for dailies).
 */
export function recordResult(gameId, dateKey, { won, timeMs }) {
  const stats = getStats(gameId)
  if (stats.lastPlayedKey === dateKey) return stats

  const next = { ...stats, played: stats.played + 1, lastPlayedKey: dateKey }

  if (won) {
    next.won = stats.won + 1
    next.currentStreak = isDayBefore(stats.lastWonKey, dateKey) ? stats.currentStreak + 1 : 1
    next.maxStreak = Math.max(stats.maxStreak, next.currentStreak)
    next.lastWonKey = dateKey
    if (timeMs != null && (stats.bestTimeMs == null || timeMs < stats.bestTimeMs)) {
      next.bestTimeMs = timeMs
    }
  } else {
    next.currentStreak = 0
  }

  write(`stats:${gameId}`, next)
  return next
}

/** True once today's daily has been completed, for the home-screen ticks. */
export function isDailyDone(gameId, dateKey) {
  return getStats(gameId).lastPlayedKey === dateKey
}

export function getDailyResult(gameId, dateKey) {
  const r = read(`result:${gameId}:${dateKey}`, null)
  return r
}

export function setDailyResult(gameId, dateKey, result) {
  write(`result:${gameId}:${dateKey}`, result)
}

/* -------------------------------------------------------------- practice */

/** Which practice puzzle is up next today, counting from 1 for each difficulty. */
export function getPracticeNumber(gameId, dateKey, difficulty) {
  const saved = read(`practice:${gameId}`, null)
  return saved?.date === dateKey ? (saved.next[difficulty] ?? 1) : 1
}

export function setPracticeNumber(gameId, dateKey, difficulty, number) {
  const saved = read(`practice:${gameId}`, null)
  const next = saved?.date === dateKey ? saved.next : {}
  write(`practice:${gameId}`, { date: dateKey, next: { ...next, [difficulty]: number } })
}

/* -------------------------------------------------------------- progress */

export function saveProgress(gameId, dateKey, state) {
  write(`progress:${gameId}:${dateKey}`, state)
}

export function loadProgress(gameId, dateKey) {
  return read(`progress:${gameId}:${dateKey}`, null)
}

export function clearProgress(gameId, dateKey) {
  remove(`progress:${gameId}:${dateKey}`)
}
