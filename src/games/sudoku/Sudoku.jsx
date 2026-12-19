import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SIZE, BOX_ROWS, BOX_COLS, UNITS, boxOf, findConflicts, isSolved } from './logic.js'
import { Tool, Rules } from '../../components/BoardParts.jsx'
import Icon from '../../components/Icon.jsx'

const DIGITS = [1, 2, 3, 4, 5, 6]

const correctUnits = (grid, solution) =>
  new Set(UNITS.flatMap((cells, unit) => (cells.every((i) => grid[i] === solution[i]) ? [unit] : [])))

export default function Sudoku({ puzzle, solved, savedState, onPersist, onWin }) {
  const { givens, solution } = puzzle
  const [grid, setGrid] = useState(() => savedState?.grid ?? givens.slice())
  const [notes, setNotes] = useState(() => savedState?.notes ?? new Array(SIZE * SIZE).fill(0))
  const [selected, setSelected] = useState(null)
  const [noteMode, setNoteMode] = useState(false)
  const [history, setHistory] = useState([])
  const [settled, setSettled] = useState(() => new Set())

  const conflicts = useMemo(() => findConflicts(grid), [grid])
  // Units already right when the board opens are not news, so they start out
  // as known rather than all flashing on load.
  const completedUnits = useRef(null)
  if (!completedUnits.current) completedUnits.current = correctUnits(grid, solution)

  useEffect(() => {
    if (!solved && isSolved(grid)) onWin()
  }, [grid, solved, onWin])

  useEffect(() => {
    onPersist?.({ grid, notes })
  }, [grid, notes, onPersist])

  // Flash a row, column or box once it is finished and right. It is compared
  // with the solution, not just checked for repeats: 1 to 6 in the wrong order
  // has no repeats either, and praising that would be a lie.
  useEffect(() => {
    const complete = correctUnits(grid, solution)
    const fresh = [...complete].filter((unit) => !completedUnits.current.has(unit))
    completedUnits.current = complete
    if (!fresh.length) {
      setSettled((s) => (s.size ? new Set() : s))
      return
    }

    setSettled(new Set(fresh.flatMap((unit) => UNITS[unit])))
    const id = setTimeout(() => setSettled(new Set()), 800)
    return () => clearTimeout(id)
  }, [grid, solution])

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
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.scrim')) return
      if (e.key >= '1' && e.key <= String(SIZE)) enter(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete') erase()
      else if (e.key.toLowerCase() === 'n') setNoteMode((n) => !n)
      else if (selected != null && e.key.startsWith('Arrow')) {
        e.preventDefault() // move the selection, not the page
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
            <Icon name="erase" />
            Erase
          </button>
          <button
            className={`key action ${noteMode ? 'on' : ''}`}
            onClick={() => setNoteMode((n) => !n)}
            aria-pressed={noteMode}
          >
            <Icon name="pencil" />
            Notes {noteMode ? 'on' : 'off'}
          </button>
        </div>
      </div>

      <div className="toolbar">
        <Tool icon="undo" onClick={undo} disabled={!history.length || solved}>Undo</Tool>
      </div>

      <Rules>
        <li>Fill the grid with 1 to 6.</li>
        <li>No repeats in any row, column or outlined 2×3 box.</li>
        <li>A row, column or box flashes green when every number in it is right.</li>
        <li>Notes pencils in small candidates. Keyboard: 1 to 6, N for notes, Backspace to erase.</li>
      </Rules>
    </>
  )
}
