// Shared hint plumbing.
//
// Every game's hint button behaves the same way: it says something about the
// board, highlights the cell it is talking about, and then goes quiet for a
// few seconds so the board cannot be solved by machine-gunning the button.

import { useCallback, useEffect, useRef, useState } from 'react'

export const HINT_COOLDOWN_MS = 4000

export function useHint(cooldownMs = HINT_COOLDOWN_MS) {
  const [message, setMessage] = useState(null) // { text, tone }
  const [flagged, setFlagged] = useState(null) // { cells: number[], tone }
  const [cooling, setCooling] = useState(0) // seconds remaining
  const timers = useRef([])

  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  useEffect(() => clearTimers, [])

  useEffect(() => {
    if (cooling <= 0) return
    const id = setTimeout(() => setCooling((n) => n - 1), 1000)
    return () => clearTimeout(id)
  }, [cooling])

  const show = useCallback(
    ({ text, tone = 'good', cells = null }) => {
      clearTimers()
      setMessage({ text, tone })
      setFlagged(cells?.length ? { cells, tone } : null)
      setCooling(Math.ceil(cooldownMs / 1000))

      // The highlight outlives the cooldown slightly, so the board still shows
      // what the message referred to while the button is coming back.
      timers.current.push(setTimeout(() => setFlagged(null), cooldownMs + 1200))
      timers.current.push(setTimeout(() => setMessage(null), cooldownMs + 3000))
    },
    [cooldownMs],
  )

  const reset = useCallback(() => {
    clearTimers()
    setMessage(null)
    setFlagged(null)
    setCooling(0)
  }, [])

  return { message, flagged, cooling, ready: cooling === 0, show, reset }
}

/** Class name for a cell the current hint is pointing at. */
export function flagClass(flagged, cell) {
  if (!flagged || !flagged.cells.includes(cell)) return ''
  if (flagged.tone === 'good') return 'flag-good'
  if (flagged.tone === 'bad') return 'flag-bad'
  return 'flag-hint'
}

/** Label for the hint button, counting down while it is on cooldown. */
export function hintLabel(cooling) {
  return cooling > 0 ? `Wait ${cooling}s` : 'Hint'
}
