import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SIZE, BOX_ROWS, BOX_COLS, UNITS, boxOf, findConflicts, isSolved } from './logic.js'

const DIGITS = [1, 2, 3, 4, 5, 6]

export default function Sudoku({ puzzle, solved, savedState, onPersist, onWin }) {
  const { givens } = puzzle
  const [grid, setGrid] = useState(() => savedState?.grid ?? givens.slice())
  const [notes, setNotes] = useState(() => savedState?.notes ?? new Array(SIZE * SIZE).fill(0))
  const [selected, setSelected] = useState(null)
  const [noteMode, setNoteMode] = useState(false)
  const [history, setHistory] = useState([])
  const [settled, setSettled] = useState(() => new Set())

  const conflicts = useMemo(() => findConflicts(grid), [grid])
  const completedUnits = useRef(new Set())

  useEffect(() => {
    if (!solved && isSolved(grid)) onWin()
  }, [grid, solved, onWin])

  useEffect(() => {
    onPersist?.({ grid, notes })
  }, [grid, notes, onPersist])

  /**
   * Flash a row, column or box the moment it is completed correctly — the
   * small reward that tells you a section is locked in without having to
   * check it yourself.
   */
  useEffect(() => {
    const complete = new Set()
    UNITS.forEach((cells, unit) => {
      const values = cells.map((i) => grid[i])
      if (values.every((v) => v > 0) && new Set(values).size === SIZE) complete.add(unit)
    })

    const fresh = [...complete].filter((unit) => !completedUnits.current.has(unit))
    completedUnits.current = complete
    if (!fresh.length) return

    setSettled(new Set(fresh.flatMap((unit) => UNITS[unit])))
    const id = setTimeout(() => setSettled(new Set()), 800)
    return () => clearTimeout(id)
  }, [grid])

  const remaining = useMemo(() => {
    const left = {}
    for (const d of DIGITS) left[d] = SIZE - grid.filter((v) => v === d).length
    return left
  }, [grid])

  const push = useCallback(() => setHistory((h) => [...h.slice(-80), { grid, notes }]), [grid, notes])

  const enter = useCallback(
    (digit) => {
      if (selected == null || solved || givens[selected]) return
      push()

      if (noteMode) {
        setNotes((current) => {
          const next = current.slice()
          next[selected] = next[selected] ^ (1 << (digit - 1))
          return next
        })
        return
      }

      setGrid((current) => {
        const next = current.slice()
        next[selected] = next[selected] === digit ? 0 : digit
        return next
      })

      // Filling a cell clears its own pencil marks and that digit's marks in
      // every cell it now rules out — the bookkeeping people hate doing by hand.
      setNotes((current) => {
        const next = current.slice()
        next[selected] = 0
        const r = Math.floor(selected / SIZE)
        const c = selected % SIZE
        for (let i = 0; i < SIZE * SIZE; i++) {
          const shares =
            Math.floor(i / SIZE) === r || i % SIZE === c || boxOf(i) === boxOf(selected)
          if (shares) next[i] &= ~(1 << (digit - 1))
        }
        return next
      })
    },
    [selected, solved, givens, noteMode, push],
  )

  const erase = useCallback(() => {
    if (selected == null || solved || givens[selected]) return
    push()
    setGrid((current) => {
      const next = current.slice()
      next[selected] = 0
      return next
    })
    setNotes((current) => {
      const next = current.slice()
      next[selected] = 0
      return next
    })
  }, [selected, solved, givens, push])

  const undo = () => {
    if (!history.length || solved) return
    const last = history[history.length - 1]
    setGrid(last.grid)
    setNotes(last.notes)
    setHistory((h) => h.slice(0, -1))
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key >= '1' && e.key <= String(SIZE)) enter(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete') erase()
      else if (e.key.toLowerCase() === 'n') setNoteMode((n) => !n)
      else if (selected != null) {
        const r = Math.floor(selected / SIZE)
        const c = selected % SIZE
        if (e.key === 'ArrowUp' && r > 0) setSelected(selected - SIZE)
        if (e.key === 'ArrowDown' && r < SIZE - 1) setSelected(selected + SIZE)
        if (e.key === 'ArrowLeft' && c > 0) setSelected(selected - 1)
        if (e.key === 'ArrowRight' && c < SIZE - 1) setSelected(selected + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enter, erase, selected])

  const selectedDigit = selected != null ? grid[selected] : 0

  return (
    <>
      <div className="board-wrap">
        <div className="sudoku-grid">
          {grid.map((value, i) => {
            const r = Math.floor(i / SIZE)
            const c = i % SIZE
            const isPeer =
              selected != null &&
              selected !== i &&
              (Math.floor(selected / SIZE) === r || selected % SIZE === c || boxOf(selected) === boxOf(i))

            const classes = [
              'sudoku-cell',
              givens[i] ? 'given' : '',
              selected === i ? 'selected' : '',
              isPeer ? 'peer' : '',
              conflicts.has(i) ? 'conflict' : '',
              value && value === selectedDigit && selected !== i ? 'match' : '',
              settled.has(i) ? 'settled' : '',
              r % BOX_ROWS === 0 && r > 0 ? 'box-top' : '',
              c % BOX_COLS === 0 && c > 0 ? 'box-left' : '',
            ]

            return (
              <button
                key={i}
                className={classes.filter(Boolean).join(' ')}
                onClick={() => setSelected(i)}
                aria-label={`Row ${r + 1} column ${c + 1}${value ? `, ${value}` : ', empty'}`}
              >
                {value ? (
                  value
                ) : notes[i] ? (
                  <span className="notes">
                    {DIGITS.map((d) => (
                      <i key={d}>{notes[i] & (1 << (d - 1)) ? d : ''}</i>
                    ))}
                  </span>
                ) : (
                  ''
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="pad">
        <div className="pad-numbers">
          {DIGITS.map((d) => (
            <button
              key={d}
              className={`key ${remaining[d] === 0 ? 'spent' : ''}`}
              onClick={() => enter(d)}
              disabled={solved}
              aria-label={`Enter ${d}${remaining[d] > 0 ? `, ${remaining[d]} left` : ', all placed'}`}
            >
              {d}
              <small>{remaining[d] > 0 ? remaining[d] : ''}</small>
            </button>
          ))}
        </div>
        <div className="pad-actions">
          <button className="key action" onClick={erase} disabled={solved}>
            <span className="glyph" aria-hidden="true">⌫</span>
            Erase
          </button>
          <button
            className={`key action ${noteMode ? 'on' : ''}`}
            onClick={() => setNoteMode((n) => !n)}
            aria-pressed={noteMode}
          >
            <span className="glyph" aria-hidden="true">✎</span>
            Notes {noteMode ? 'on' : 'off'}
          </button>
        </div>
      </div>

      <div className="toolbar">
        <button className="btn" onClick={undo} disabled={!history.length || solved}>
          <span className="glyph" aria-hidden="true">↶</span>
          Undo
        </button>
      </div>

      <div className="rules">
        <strong>How to play</strong>
        <ul>
          <li>Fill the grid with 1–6.</li>
          <li>No repeats in any row, column, or outlined 2×3 box.</li>
          <li>A row, column or box flashes green when you complete it correctly.</li>
          <li>Notes pencils in small candidates. Keyboard: 1–6, N for notes, ⌫ to erase.</li>
        </ul>
      </div>
    </>
  )
}
