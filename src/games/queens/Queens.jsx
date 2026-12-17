import { useCallback, useEffect, useMemo, useState } from 'react'
import { findConflicts, isSolved, shadowOf } from './logic.js'
import { getSettings, setSetting } from '../../lib/storage.js'

// Region colours. Light enough that a dark crown and a dark X both read on
// top, and far enough apart in hue to stay distinguishable at a glance.
const PALETTE = [
  '#f6c177', '#a7d8a9', '#9fc5f2', '#e8a7c6', '#d4c08a',
  '#9fd7d2', '#c8b2e8', '#f0a58f', '#b6d98a', '#8fb8e8', '#e8cf8a',
]

const EMPTY = 0
const MARK = 1
const CROWN = 2

export default function Queens({ puzzle, solved, savedState, onPersist, onWin }) {
  const { n, regions } = puzzle
  const [cells, setCells] = useState(() => savedState?.cells ?? new Array(n * n).fill(EMPTY))
  const [history, setHistory] = useState([])
  const [autoMark, setAutoMark] = useState(() => getSettings().autoMark)

  const crowns = useMemo(() => cells.reduce((acc, v, i) => (v === CROWN ? (acc.push(i), acc) : acc), []), [cells])
  const conflicts = useMemo(() => findConflicts(n, regions, crowns), [n, regions, crowns])

  useEffect(() => {
    if (!solved && crowns.length === n && conflicts.size === 0 && isSolved(n, regions, crowns)) onWin()
  }, [crowns, conflicts, n, regions, solved, onWin])

  useEffect(() => {
    onPersist?.({ cells })
  }, [cells, onPersist])

  const apply = useCallback((next) => {
    setHistory((h) => [...h.slice(-80), cells])
    setCells(next)
  }, [cells])

  const cycle = (i) => {
    if (solved) return
    const next = cells.slice()

    if (cells[i] === EMPTY) next[i] = MARK
    else if (cells[i] === MARK) {
      next[i] = CROWN
      // Marking out everything the new crown rules out is the single biggest
      // quality-of-life feature in this game; it is on by default but a purist
      // can switch it off.
      if (autoMark) {
        for (const j of shadowOf(n, regions, i)) {
          if (next[j] === EMPTY) next[j] = MARK
        }
      }
    } else next[i] = EMPTY

    apply(next)
  }

  const undo = () => {
    if (!history.length || solved) return
    setCells(history[history.length - 1])
    setHistory((h) => h.slice(0, -1))
  }

  const clear = () => {
    if (solved) return
    apply(new Array(n * n).fill(EMPTY))
  }

  const toggleAutoMark = () => {
    const next = !autoMark
    setAutoMark(next)
    setSetting('autoMark', next)
  }

  return (
    <>
      <div className="board-wrap">
        <div className="queens-grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
          {cells.map((value, i) => {
            const r = Math.floor(i / n)
            const c = i % n
            const g = regions[i]
            const newRegionAbove = r === 0 || regions[i - n] !== g
            const newRegionLeft = c === 0 || regions[i - 1] !== g
            return (
              <button
                key={i}
                className={`queens-cell ${conflicts.has(i) ? 'conflict' : ''}`}
                style={{ '--cell': PALETTE[g % PALETTE.length] }}
                data-top={newRegionAbove ? 1 : 0}
                data-left={newRegionLeft ? 1 : 0}
                onClick={() => cycle(i)}
                aria-label={`Row ${r + 1} column ${c + 1}`}
              >
                {value === CROWN ? '👑' : value === MARK ? <span className="mark">✕</span> : ''}
              </button>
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
        <button className={`btn ${autoMark ? 'primary' : ''}`} onClick={toggleAutoMark}>
          Auto-✕ {autoMark ? 'on' : 'off'}
        </button>
      </div>

      <div className="rules">
        <strong style={{ color: 'var(--text)' }}>How to play</strong>
        <ul>
          <li>Place one 👑 in every row, every column and every colour.</li>
          <li>No two crowns may touch — not even diagonally.</li>
          <li>Tap once for ✕, again for 👑, again to clear.</li>
        </ul>
      </div>
    </>
  )
}
