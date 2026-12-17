import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  SIZE,
  CELLS,
  BLOCK,
  COLORS,
  adjacent,
  spell,
  judgePath,
  pathIsOnTrack,
  solve,
  freeCells,
  revealWords,
  shareGrid,
} from './logic.js'
import { useHint, hintLabel } from '../../lib/useHint.js'

const CELL = 100
const centre = (cell) => [((cell % SIZE) + 0.5) * CELL, (Math.floor(cell / SIZE) + 0.5) * CELL]
const toPoints = (path) => path.map(centre).map(([x, y]) => `${x},${y}`).join(' ')

export default function Wend({ puzzle, solved, savedState, onPersist, onWin }) {
  const grid = puzzle.grid
  const words = useMemo(() => revealWords(puzzle), [puzzle])

  const [found, setFound] = useState(() => savedState?.found ?? []) // [{ word, path }]
  const [hints, setHints] = useState(() => savedState?.hints ?? {}) // { word: letters revealed }
  const [selection, setSelection] = useState([])
  const [toast, setToast] = useState(null)
  const [shaking, setShaking] = useState(false)
  const dragging = useRef(false)
  const moved = useRef(false)
  const svgRef = useRef(null)
  const hint = useHint()

  const finished = solved || found.length === words.length
  const foundWords = useMemo(() => new Set(found.map((f) => f.word)), [found])
  const owner = useMemo(() => {
    const map = new Map()
    found.forEach((f, i) => f.path.forEach((cell) => map.set(cell, i)))
    return map
  }, [found])

  // One complete way to place what is left, recomputed only when a word locks
  // in. Hints read from it so they always point at a placement that works
  // with the words already found, even ones traced along a different route.
  const plan = useMemo(() => {
    const remaining = words.filter((w) => !foundWords.has(w))
    return solve(grid, remaining, freeCells(grid, found)) ?? {}
  }, [grid, words, found, foundWords])

  useEffect(() => {
    onPersist?.({ found, hints })
  }, [found, hints, onPersist])

  useEffect(() => {
    if (!solved && words.length && found.length === words.length) {
      const used = Object.values(hints).reduce((n, v) => n + v, 0)
      onWin({ share: shareGrid(words, hints), mistakes: used })
    }
  }, [found, words, hints, solved, onWin])

  const flash = (text, bad = true) => {
    setToast(text)
    if (bad) {
      setShaking(true)
      setTimeout(() => setShaking(false), 450)
    }
    setTimeout(() => setToast((t) => (t === text ? null : t)), 1700)
  }

  const isOpen = useCallback((cell) => cell >= 0 && grid[cell] !== BLOCK && !owner.has(cell), [grid, owner])

  /** Lock the selection in if it spells an answer; returns whether it did. */
  const trySubmit = (path) => {
    if (path.length < 2) return false
    const verdict = judgePath(grid, words, found, path)
    if (verdict.kind === 'found') {
      setFound((f) => [...f, { word: verdict.word, path }])
      setSelection([])
      hint.reset()
      return true
    }
    if (verdict.kind === 'blocks') {
      flash('Right word, but that route leaves no room for the others')
      setSelection([])
      return true
    }
    const longest = Math.max(...words.filter((w) => !foundWords.has(w)).map((w) => w.length))
    if (path.length >= longest) {
      flash('Not one of the words')
      setSelection([])
      return true
    }
    return false
  }

  const cellFromEvent = (e) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return -1
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    const c = Math.floor(x * SIZE)
    const r = Math.floor(y * SIZE)
    if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return -1
    // Only count the middle of a square while dragging, so cutting a corner
    // does not pick up a square you did not mean.
    const fx = x * SIZE - c
    const fy = y * SIZE - r
    if (dragging.current && moved.current && (fx < 0.18 || fx > 0.82 || fy < 0.18 || fy > 0.82)) return -2
    return r * SIZE + c
  }

  /** Extend, rewind, or leave the selection alone, depending on where cell is. */
  const extend = (current, cell) => {
    const at = current.indexOf(cell)
    if (at >= 0) return current.slice(0, at + 1)
    if (current.length && isOpen(cell) && adjacent(current[current.length - 1], cell)) return [...current, cell]
    return current
  }

  const onPointerDown = (e) => {
    if (finished) return
    const cell = cellFromEvent(e)
    if (!isOpen(cell)) return
    dragging.current = true
    moved.current = false
    svgRef.current?.setPointerCapture?.(e.pointerId)
    setSelection((current) => {
      // Tapping the end of the selection again takes it back a step; tapping
      // next to it carries on; tapping anywhere else starts afresh.
      if (current.length && current[current.length - 1] === cell) return current.slice(0, -1)
      if (current.includes(cell)) return current.slice(0, current.indexOf(cell) + 1)
      if (current.length && adjacent(current[current.length - 1], cell)) return [...current, cell]
      return [cell]
    })
  }

  const onPointerMove = (e) => {
    if (!dragging.current) return
    const cell = cellFromEvent(e)
    if (cell < 0) return
    setSelection((current) => {
      if (!current.length) return current
      const next = extend(current, cell)
      if (next !== current) moved.current = true
      return next
    })
  }

  const endDrag = (e) => {
    if (!dragging.current) return
    dragging.current = false
    svgRef.current?.releasePointerCapture?.(e.pointerId)
    trySubmit(selection)
  }

  const undo = () => {
    if (!found.length || solved) return
    setFound((f) => f.slice(0, -1))
    setSelection([])
  }

  /**
   * With letters selected, the hint checks them: can this route still become
   * one of the words? With nothing selected, it reveals the next letter of a
   * word, on the board and in the list.
   */
  const giveHint = () => {
    if (finished || !hint.ready) return

    if (selection.length) {
      const ok = pathIsOnTrack(grid, words, found, selection)
      hint.show({
        text: ok
          ? `"${spell(grid, selection).toUpperCase()}…" is on track. Keep going!`
          : `"${spell(grid, selection).toUpperCase()}…" does not lead to any of the words.`,
        tone: ok ? 'good' : 'bad',
      })
      if (!ok) setSelection([])
      return
    }

    const word = words.find((w) => !foundWords.has(w) && (hints[w] ?? 0) < w.length) ?? words.find((w) => !foundWords.has(w))
    if (!word) return
    const shown = Math.min(word.length, (hints[word] ?? 0) + 1)
    setHints((h) => ({ ...h, [word]: shown }))
    hint.show({
      text:
        shown === 1
          ? `A ${word.length}-letter word starts at the circled ${word[0].toUpperCase()}.`
          : `Next letter of the ${word.length}-letter word: ${word[shown - 1].toUpperCase()}.`,
      tone: 'hint',
    })
  }

  // Squares a hint has pointed at, taken from the current plan so they stay
  // valid however the found words were traced.
  const hinted = new Map()
  for (const [word, count] of Object.entries(hints)) {
    if (foundWords.has(word) || !plan[word]) continue
    plan[word].slice(0, count).forEach((cell, i) => hinted.set(cell, i === 0 ? 'start' : 'next'))
  }

  const colorFor = (i) => COLORS[i % COLORS.length]

  // Region outlines: drawn between neighbours that belong to different groups
  // once at least one of them is settled (found or grey), like the finished
  // board in the original screenshot.
  const groupOf = (cell) => (grid[cell] === BLOCK ? 'grey' : owner.has(cell) ? `w${owner.get(cell)}` : 'open')
  const borders = []
  for (let cell = 0; cell < CELLS; cell++) {
    for (const other of [cell + 1, cell + SIZE]) {
      if (other >= CELLS || (other === cell + 1 && other % SIZE === 0)) continue
      const a = groupOf(cell)
      const b = groupOf(other)
      if (a === b || (a === 'open' && b === 'open')) continue
      const r = Math.floor(cell / SIZE)
      const c = cell % SIZE
      borders.push(
        other === cell + 1
          ? { x1: (c + 1) * CELL, y1: r * CELL, x2: (c + 1) * CELL, y2: (r + 1) * CELL }
          : { x1: c * CELL, y1: (r + 1) * CELL, x2: (c + 1) * CELL, y2: (r + 1) * CELL },
      )
    }
  }

  return (
    <>
      <div className="wend-theme">
        <span className="muted small">Theme</span>
        <strong>{puzzle.theme}</strong>
      </div>

      <div className="board-wrap">
        <div className={`wend-board ${shaking ? 'shake' : ''}`}>
          <svg
            ref={svgRef}
            className="wend-svg"
            viewBox={`0 0 ${SIZE * CELL} ${SIZE * CELL}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {Array.from({ length: CELLS }, (_, i) => {
              const grey = grid[i] === BLOCK
              const mine = owner.get(i)
              return (
                <rect
                  key={i}
                  className={`wend-cell ${grey ? 'grey' : ''}`}
                  x={(i % SIZE) * CELL}
                  y={Math.floor(i / SIZE) * CELL}
                  width={CELL}
                  height={CELL}
                  style={mine !== undefined ? { fill: `color-mix(in srgb, ${colorFor(mine)} 26%, var(--surface))` } : undefined}
                />
              )
            })}

            {found.map((f, i) => (
              <polyline key={f.word} className="wend-path" points={toPoints(f.path)} style={{ stroke: colorFor(i) }} />
            ))}
            {found.map((f, i) =>
              f.path.length === 1 ? null : (
                <circle key={`${f.word}-dot`} cx={centre(f.path[0])[0]} cy={centre(f.path[0])[1]} r={38} style={{ fill: colorFor(i) }} />
              ),
            )}

            {selection.length > 0 && (
              <>
                <polyline className="wend-path live" points={toPoints(selection)} />
                {selection.length === 1 && (
                  <circle className="wend-dot live" cx={centre(selection[0])[0]} cy={centre(selection[0])[1]} r={38} />
                )}
              </>
            )}

            {[...hinted].map(([cell, kind]) => {
              const [x, y] = centre(cell)
              return <circle key={`h${cell}`} className={`wend-hint ${kind}`} cx={x} cy={y} r={40} />
            })}

            {borders.map((b, i) => (
              <line key={`b${i}`} className="wend-border" {...b} />
            ))}
            <rect className="wend-frame" x={0} y={0} width={SIZE * CELL} height={SIZE * CELL} rx={14} />

            {Array.from({ length: CELLS }, (_, i) => {
              if (grid[i] === BLOCK) return null
              const [x, y] = centre(i)
              const done = owner.has(i)
              const live = selection.includes(i)
              return (
                <text key={`t${i}`} className={`wend-letter-text ${done || live ? 'on-path' : ''}`} x={x} y={y}>
                  {grid[i].toUpperCase()}
                </text>
              )
            })}

            {found.map((f, i) => {
              const [x, y] = centre(f.path[0])
              return (
                <g key={`${f.word}-tick`} className="wend-tick">
                  <circle cx={x + 30} cy={y - 30} r={15} style={{ stroke: colorFor(i) }} />
                  <path d={`M ${x + 23} ${y - 30} l 5 5 l 9 -10`} />
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}

      {hint.message && (
        <div className={`banner ${hint.message.tone === 'bad' ? 'bad' : hint.message.tone === 'good' ? 'good' : ''}`}>
          <span aria-hidden="true">{hint.message.tone === 'bad' ? '⚠️' : '💡'}</span>
          <span>{hint.message.text}</span>
        </div>
      )}

      <div className="wend-words">
        {words.map((word) => {
          const index = found.findIndex((f) => f.word === word)
          const done = index >= 0 || solved
          const shown = hints[word] ?? 0
          return (
            <div key={word} className="wend-word-row">
              {[...word].map((ch, i) => (
                <span
                  key={i}
                  className={`wend-tile ${done ? 'done' : i < shown ? 'hinted' : ''}`}
                  style={done ? { background: colorFor(index >= 0 ? index : 0) } : undefined}
                >
                  {done || i < shown ? ch : ''}
                </span>
              ))}
              {done && <span className="wend-check" aria-label="found">✓</span>}
            </div>
          )
        })}
      </div>

      <div className="toolbar">
        <button className="btn" onClick={undo} disabled={!found.length || finished}>
          <span className="glyph" aria-hidden="true">↶</span>
          Undo
        </button>
        <button className="btn" onClick={giveHint} disabled={finished || !hint.ready}>
          <span className="glyph" aria-hidden="true">💡</span>
          {hintLabel(hint.cooling)}
        </button>
        <button className="btn" onClick={() => setSelection([])} disabled={!selection.length || finished}>
          <span className="glyph" aria-hidden="true">✕</span>
          Clear
        </button>
      </div>

      <div className="rules">
        <strong style={{ color: 'var(--text)' }}>How to play</strong>
        <ul>
          <li>Every word fits the theme. Drag through letters (or tap them one by one) to spell a word.</li>
          <li>Letters must touch up, down, left or right. No diagonals.</li>
          <li>A correct word locks in. Find all of them to finish; grey squares are never used.</li>
          <li>Hint checks the letters you have selected, or reveals the next letter of a word.</li>
        </ul>
      </div>
    </>
  )
}
