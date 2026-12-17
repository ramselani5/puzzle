import { useCallback, useEffect, useMemo, useState } from 'react'
import { SIZE, SUN, MOON, RULES, findConflicts, isSolved, logicSolve } from './logic.js'
import { useHint, flagClass, hintLabel } from '../../lib/useHint.js'

const GLYPH = { [SUN]: '☀️', [MOON]: '🌙' }

export default function Tango({ puzzle, solved, savedState, onPersist, onWin }) {
  const { givens, signs, solution } = puzzle
  const [values, setValues] = useState(() => savedState?.values ?? givens.slice())
  const [history, setHistory] = useState([])
  const hint = useHint()

  const conflicts = useMemo(() => findConflicts(puzzle, values), [puzzle, values])

  useEffect(() => {
    if (!solved && isSolved(puzzle, values)) onWin()
  }, [values, puzzle, solved, onWin])

  useEffect(() => {
    onPersist?.({ values })
  }, [values, onPersist])

  const cycle = useCallback(
    (cell) => {
      if (solved || givens[cell]) return
      setHistory((h) => [...h.slice(-80), values])
      setValues((current) => {
        const next = current.slice()
        next[cell] = current[cell] === 0 ? SUN : current[cell] === SUN ? MOON : 0
        return next
      })
    },
    [solved, givens, values],
  )

  const undo = () => {
    if (!history.length || solved) return
    setValues(history[history.length - 1])
    setHistory((h) => h.slice(0, -1))
  }

  const clear = () => {
    if (solved) return
    hint.reset()
    setHistory((h) => [...h.slice(-80), values])
    setValues(givens.slice())
  }

  /**
   * Check one square at a time. A wrong symbol is called out first; once
   * everything on the board is right, point at a square the rules can settle
   * from here — found by re-running the solver from the *current* position,
   * so the suggestion is always something genuinely deducible now.
   */
  const giveHint = () => {
    if (solved || !hint.ready) return

    const placed = values
      .map((v, i) => i)
      .filter((i) => !givens[i] && values[i])

    const wrong = placed.filter((i) => values[i] !== solution[i])
    if (wrong.length) {
      const cell = wrong[0]
      const r = Math.floor(cell / SIZE) + 1
      const c = (cell % SIZE) + 1
      hint.show({
        text: `Row ${r}, column ${c} breaks the rules — it needs the other symbol.`,
        tone: 'bad',
        cells: [cell],
      })
      return
    }

    const next = nextDeducible()
    if (next == null) {
      hint.show({ text: 'Everything you have placed is correct. Keep going.', tone: 'good' })
      return
    }

    const r = Math.floor(next / SIZE) + 1
    const c = (next % SIZE) + 1
    hint.show({
      text: placed.length
        ? `All ${placed.length} of your symbols are correct. Row ${r}, column ${c} can be worked out next.`
        : `Start at row ${r}, column ${c} — the rules settle it on their own.`,
      tone: placed.length ? 'good' : 'hint',
      cells: [next],
    })
  }

  /** A square the solver can determine from the board as it stands. */
  const nextDeducible = () => {
    for (const tier of [RULES.BASIC, RULES.LINE]) {
      const probe = logicSolve({ givens: values, signs }, tier)
      const found = probe.values.findIndex((v, i) => v && !values[i])
      if (found >= 0) return found
    }
    return null
  }

  const filled = values.filter((v) => v > 0).length

  return (
    <>
      <div className="board-wrap">
        <div className="tango-grid">
          {values.map((value, i) => {
            const r = Math.floor(i / SIZE)
            const c = i % SIZE
            return (
              <button
                key={i}
                className={`tango-cell ${givens[i] ? 'given' : ''} ${conflicts.has(i) ? 'conflict' : ''} ${flagClass(
                  hint.flagged,
                  i,
                )}`}
                onClick={() => cycle(i)}
                aria-label={`Row ${r + 1} column ${c + 1}${
                  value ? (value === SUN ? ', sun' : ', moon') : ', empty'
                }`}
              >
                {value ? GLYPH[value] : ''}
              </button>
            )
          })}

          {/* A sign sits on the gridline between the two squares it joins: the
              shared edge is at an exact sixth of the board, and the marker is
              then pulled back by half its own size to straddle that line. */}
          {signs.map(({ a, b, eq }, i) => {
            const low = Math.min(a, b)
            const r = Math.floor(low / SIZE)
            const c = low % SIZE
            const horizontal = Math.abs(a - b) === 1
            const left = horizontal ? ((c + 1) / SIZE) * 100 : ((c + 0.5) / SIZE) * 100
            const top = horizontal ? ((r + 0.5) / SIZE) * 100 : ((r + 1) / SIZE) * 100
            return (
              <span
                key={i}
                className="tango-sign"
                style={{ left: `${left}%`, top: `${top}%` }}
                aria-label={eq ? 'these two match' : 'these two differ'}
              >
                {eq ? '=' : '×'}
              </span>
            )
          })}
        </div>
      </div>

      {hint.message && (
        <div className={`banner ${hint.message.tone === 'bad' ? 'bad' : hint.message.tone === 'good' ? 'good' : ''}`}>
          <span aria-hidden="true">{hint.message.tone === 'bad' ? '⚠️' : '💡'}</span>
          <span>{hint.message.text}</span>
        </div>
      )}

      <div className="toolbar">
        <button className="btn" onClick={undo} disabled={!history.length || solved}>
          <span className="glyph" aria-hidden="true">↶</span>
          Undo
        </button>
        <button className="btn" onClick={giveHint} disabled={solved || !hint.ready}>
          <span className="glyph" aria-hidden="true">💡</span>
          {hintLabel(hint.cooling)}
        </button>
        <button className="btn" onClick={clear} disabled={solved}>
          <span className="glyph" aria-hidden="true">⟲</span>
          Clear
        </button>
        <button className="btn ghost" style={{ cursor: 'default' }} disabled>
          <span className="glyph" aria-hidden="true">◱</span>
          {filled}/{SIZE * SIZE}
        </button>
      </div>

      <div className="rules">
        <strong>How to play</strong>
        <ul>
          <li>Every row and column needs exactly three ☀️ and three 🌙.</li>
          <li>No three of the same symbol may sit next to each other.</li>
          <li>= means the two squares either side match; × means they differ.</li>
          <li>Tap a square to cycle ☀️ → 🌙 → empty.</li>
        </ul>
      </div>
    </>
  )
}
