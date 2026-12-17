import { useCallback, useEffect, useMemo, useState } from 'react'
import { SIZE, SUN, MOON, findConflicts, isSolved } from './logic.js'

const GLYPH = { [SUN]: '☀️', [MOON]: '🌙' }

export default function Tango({ puzzle, solved, savedState, onPersist, onWin }) {
  const { givens, signs } = puzzle
  const [values, setValues] = useState(() => savedState?.values ?? givens.slice())
  const [history, setHistory] = useState([])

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
    setHistory((h) => [...h.slice(-80), values])
    setValues(givens.slice())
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
                className={`tango-cell ${givens[i] ? 'given' : ''} ${conflicts.has(i) ? 'conflict' : ''}`}
                onClick={() => cycle(i)}
                aria-label={`Row ${r + 1} column ${c + 1}${value ? (value === SUN ? ', sun' : ', moon') : ', empty'}`}
              >
                {value ? GLYPH[value] : ''}
              </button>
            )
          })}

          {/* Signs sit on the gridline between the two cells they constrain. */}
          {signs.map(({ a, b, eq }, i) => {
            const low = Math.min(a, b)
            const r = Math.floor(low / SIZE)
            const c = low % SIZE
            const horizontal = Math.abs(a - b) === 1
            const left = horizontal ? ((c + 1) / SIZE) * 100 : ((c + 0.5) / SIZE) * 100
            const top = horizontal ? ((r + 0.5) / SIZE) * 100 : ((r + 1) / SIZE) * 100
            return (
              <span key={i} className="tango-sign" style={{ left: `${left}%`, top: `${top}%` }}>
                {eq ? '=' : '×'}
              </span>
            )
          })}
        </div>
      </div>

      <div className="toolbar">
        <button className="btn" onClick={undo} disabled={!history.length || solved}>
          ↶ Undo
        </button>
        <button className="btn" onClick={clear} disabled={solved}>
          Clear
        </button>
        <span className="btn ghost" style={{ cursor: 'default' }}>
          {filled}/{SIZE * SIZE} filled
        </span>
      </div>

      <div className="rules">
        <strong style={{ color: 'var(--text)' }}>How to play</strong>
        <ul>
          <li>Every row and column needs exactly three ☀️ and three 🌙.</li>
          <li>No three of the same symbol may sit next to each other.</li>
          <li>= means the two cells match; × means they differ.</li>
          <li>Tap a cell to cycle ☀️ → 🌙 → empty.</li>
        </ul>
      </div>
    </>
  )
}
