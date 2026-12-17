import { useCallback, useEffect, useMemo, useState } from 'react'
import { findConflicts, isSolved, shadowOf, idx } from './logic.js'
import { getSettings, setSetting } from '../../lib/storage.js'
import { useHint, flagClass, hintLabel } from '../../lib/useHint.js'

// Region colours: light enough that a dark crown and a dark X both read on
// top, and far enough apart in hue to stay distinguishable at a glance.
const PALETTE = [
  '#f7c873', '#a8dcab', '#9fc6f4', '#eba9c8', '#d6c288',
  '#9ad9d4', '#c9b4ea', '#f2a791', '#b8db8c', '#90baea', '#ead18c',
]

const EMPTY = 0
const MARK = 1
const CROWN = 2

export default function Queens({ puzzle, solved, savedState, onPersist, onWin }) {
  const { n, regions, solution } = puzzle
  const [cells, setCells] = useState(() => savedState?.cells ?? new Array(n * n).fill(EMPTY))
  const [history, setHistory] = useState([])
  const [autoMark, setAutoMark] = useState(() => getSettings().autoMark)
  const hint = useHint()

  const crowns = useMemo(() => cells.reduce((acc, v, i) => (v === CROWN ? (acc.push(i), acc) : acc), []), [cells])
  const conflicts = useMemo(() => findConflicts(n, regions, crowns), [n, regions, crowns])

  const solutionCells = useMemo(
    () => new Set(solution.map((c, r) => idx(n, r, c))),
    [solution, n],
  )

  useEffect(() => {
    if (!solved && crowns.length === n && isSolved(n, regions, crowns)) onWin()
  }, [crowns, n, regions, solved, onWin])

  useEffect(() => {
    onPersist?.({ cells })
  }, [cells, onPersist])

  const apply = useCallback(
    (next) => {
      setHistory((h) => [...h.slice(-80), cells])
      setCells(next)
    },
    [cells],
  )

  const cycle = (i) => {
    if (solved) return
    const next = cells.slice()

    if (cells[i] === EMPTY) next[i] = MARK
    else if (cells[i] === MARK) {
      next[i] = CROWN
      if (autoMark) {
        for (const j of shadowOf(n, regions, i)) if (next[j] === EMPTY) next[j] = MARK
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
    hint.reset()
    apply(new Array(n * n).fill(EMPTY))
  }

  /**
   * Check the board one crown at a time, the way LinkedIn's hint does: call
   * out a wrong placement first, and only once everything on the board is
   * right point at the region that can be solved next. It never fills a cell
   * in for you.
   */
  const giveHint = () => {
    if (solved || !hint.ready) return

    const wrong = crowns.filter((cell) => !solutionCells.has(cell))
    if (wrong.length) {
      const cell = wrong[0]
      const r = Math.floor(cell / n) + 1
      const c = (cell % n) + 1
      hint.show({
        text: `The crown at row ${r}, column ${c} is not in the right place.`,
        tone: 'bad',
        cells: [cell],
      })
      return
    }

    if (crowns.length) {
      const correct = crowns.length
      hint.show({
        text:
          correct === 1
            ? 'Your crown is correct. Here is a region to work on next.'
            : `All ${correct} crowns are correct. Here is a region to work on next.`,
        tone: 'good',
        cells: nextRegionCells(),
      })
      return
    }

    hint.show({
      text: 'Start with the highlighted region — its crown can be worked out from the rules alone.',
      tone: 'hint',
      cells: nextRegionCells(),
    })
  }

  /** Cells of a region that still needs its crown — highlighted, not filled. */
  const nextRegionCells = () => {
    const solvedRegions = new Set(crowns.map((cell) => regions[cell]))
    for (let r = 0; r < n; r++) {
      const cell = idx(n, r, solution[r])
      const region = regions[cell]
      if (!solvedRegions.has(region)) {
        return cells.map((_, i) => i).filter((i) => regions[i] === region)
      }
    }
    return []
  }

  const toggleAutoMark = () => {
    const next = !autoMark
    setAutoMark(next)
    setSetting('autoMark', next)
  }

  return (
    <>
      <div className="board-wrap">
        <div className="queens-grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, '--n': n }}>
          {cells.map((value, i) => {
            const r = Math.floor(i / n)
            const c = i % n
            const g = regions[i]
            return (
              <button
                key={i}
                className={`queens-cell ${conflicts.has(i) ? 'conflict' : ''} ${flagClass(hint.flagged, i)}`}
                style={{ '--cell': PALETTE[g % PALETTE.length] }}
                data-top={r === 0 || regions[i - n] !== g ? 1 : 0}
                data-left={c === 0 || regions[i - 1] !== g ? 1 : 0}
                onClick={() => cycle(i)}
                aria-label={`Row ${r + 1} column ${c + 1}`}
              >
                {value === CROWN ? '👑' : value === MARK ? <span className="mark">✕</span> : ''}
              </button>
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
        <button className={`btn ${autoMark ? 'primary' : ''}`} onClick={toggleAutoMark}>
          <span className="glyph" aria-hidden="true">✕</span>
          Auto-X {autoMark ? 'on' : 'off'}
        </button>
      </div>

      <div className="rules">
        <strong>How to play</strong>
        <ul>
          <li>Place one 👑 in every row, every column and every colour.</li>
          <li>No two crowns may touch — not even diagonally.</li>
          <li>Tap once for ✕, again for 👑, again to clear.</li>
          <li>Auto-X marks the squares each crown rules out. It is off by default.</li>
        </ul>
      </div>
    </>
  )
}
