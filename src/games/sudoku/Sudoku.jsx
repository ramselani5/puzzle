import { useCallback, useEffect, useMemo, useState } from 'react'
import { SIZE, BOX_ROWS, BOX_COLS, findConflicts, isSolved } from './logic.js'

export default function Sudoku({ puzzle, solved, savedState, onPersist, onWin }) {
  const { givens } = puzzle
  const [grid, setGrid] = useState(() => savedState?.grid ?? givens.slice())
  const [notes, setNotes] = useState(() => savedState?.notes ?? new Array(SIZE * SIZE).fill(0))
  const [selected, setSelected] = useState(null)
  const [noteMode, setNoteMode] = useState(false)
  const [history, setHistory] = useState([])

  const conflicts = useMemo(() => findConflicts(grid), [grid])

  useEffect(() => {
    if (!solved && isSolved(grid)) onWin()
  }, [grid, solved, onWin])

  useEffect(() => {
    onPersist?.({ grid, notes })
  }, [grid, notes, onPersist])

  const remaining = useMemo(() => {
    const left = {}
    for (let d = 1; d <= SIZE; d++) left[d] = SIZE - grid.filter((v) => v === d).length
    return left
  }, [grid])

  const push = useCallback(() => setHistory((h) => [...h.slice(-80), { grid, notes }]), [grid, notes])

  const enter = (digit) => {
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
    // Filling a cell clears its pencil marks, and the marks for that digit in
    // every cell it now rules out — the bookkeeping people hate doing by hand.
    setNotes((current) => {
      const next = current.slice()
      next[selected] = 0
      const r = Math.floor(selected / SIZE)
      const c = selected % SIZE
      for (let i = 0; i < SIZE * SIZE; i++) {
        const sameRow = Math.floor(i / SIZE) === r
        const sameCol = i % SIZE === c
        const sameBox =
          Math.floor(Math.floor(i / SIZE) / BOX_ROWS) === Math.floor(r / BOX_ROWS) &&
          Math.floor((i % SIZE) / BOX_COLS) === Math.floor(c / BOX_COLS)
        if (sameRow || sameCol || sameBox) next[i] &= ~(1 << (digit - 1))
      }
      return next
    })
  }

  const erase = () => {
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
  }

  const undo = () => {
    if (!history.length || solved) return
    const last = history[history.length - 1]
    setGrid(last.grid)
    setNotes(last.notes)
    setHistory((h) => h.slice(0, -1))
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key >= '1' && e.key <= String(SIZE)) enter(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete') erase()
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
  })

  const selectedDigit = selected != null ? grid[selected] : 0

  return (
    <>
      <div className="board-wrap">
        <div className="sudoku-grid">
          {grid.map((value, i) => {
            const r = Math.floor(i / SIZE)
            const c = i % SIZE
            const isGiven = givens[i] > 0
            const classes = [
              'sudoku-cell',
              isGiven ? 'given' : '',
              selected === i ? 'selected' : '',
              conflicts.has(i) ? 'conflict' : '',
              value && value === selectedDigit && selected !== i ? 'match' : '',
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
                    {Array.from({ length: SIZE }, (_, k) => (
                      <i key={k}>{notes[i] & (1 << k) ? k + 1 : ''}</i>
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

      <div className="keypad">
        {Array.from({ length: SIZE }, (_, k) => k + 1).map((d) => (
          <button
            key={d}
            className={`key ${remaining[d] === 0 ? 'spent' : ''}`}
            onClick={() => enter(d)}
            disabled={solved}
          >
            {d}
            <small>{remaining[d] > 0 ? remaining[d] : ''}</small>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <button className="btn" onClick={undo} disabled={!history.length || solved}>
          ↶ Undo
        </button>
        <button className="btn" onClick={erase} disabled={solved}>
          Erase
        </button>
        <button className={`btn ${noteMode ? 'primary' : ''}`} onClick={() => setNoteMode((n) => !n)}>
          ✎ Notes {noteMode ? 'on' : 'off'}
        </button>
      </div>

      <div className="rules">
        <strong style={{ color: 'var(--text)' }}>How to play</strong>
        <ul>
          <li>Fill the grid with 1–6.</li>
          <li>No repeats in any row, column, or outlined 2×3 box.</li>
          <li>Notes mode pencils in small candidates instead of answers.</li>
        </ul>
      </div>
    </>
  )
}
