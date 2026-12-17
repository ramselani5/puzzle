import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { canExtend, isSolved } from './logic.js'

const CELL = 100

export default function Zip({ puzzle, solved, savedState, onPersist, onWin }) {
  const { rows, cols, numbers, walls } = puzzle
  const start = useMemo(() => numbers.indexOf(1), [numbers])
  const maxNumber = useMemo(() => Math.max(...numbers), [numbers])

  const [drawn, setDrawn] = useState(() => savedState?.drawn ?? [start])
  const dragging = useRef(false)
  const svgRef = useRef(null)

  useEffect(() => {
    if (!solved && isSolved(puzzle, drawn)) onWin()
  }, [drawn, puzzle, solved, onWin])

  useEffect(() => {
    onPersist?.({ drawn })
  }, [drawn, onPersist])

  const visit = useCallback(
    (cell) => {
      if (cell < 0 || solved) return
      setDrawn((current) => {
        const at = current.indexOf(cell)
        // Touching a cell already on the path rewinds to it, which is how you
        // undo a wrong turn without clearing the whole board.
        if (at >= 0) return at === current.length - 1 ? current : current.slice(0, at + 1)
        return canExtend(puzzle, current, cell) ? [...current, cell] : current
      })
    },
    [puzzle, solved],
  )

  const cellFromEvent = (e) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return -1
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * cols)
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * rows)
    if (r < 0 || c < 0 || r >= rows || c >= cols) return -1
    return r * cols + c
  }

  const onPointerDown = (e) => {
    dragging.current = true
    svgRef.current?.setPointerCapture?.(e.pointerId)
    visit(cellFromEvent(e))
  }

  const onPointerMove = (e) => {
    if (dragging.current) visit(cellFromEvent(e))
  }

  const endDrag = (e) => {
    dragging.current = false
    svgRef.current?.releasePointerCapture?.(e.pointerId)
  }

  const centre = (cell) => [((cell % cols) + 0.5) * CELL, (Math.floor(cell / cols) + 0.5) * CELL]
  const points = drawn.map(centre).map(([x, y]) => `${x},${y}`).join(' ')
  const reachedNumbers = drawn.filter((c) => numbers[c] > 0).length

  return (
    <>
      <div className="board-wrap">
        <div className="zip-board">
          <svg
            ref={svgRef}
            className="zip-svg"
            viewBox={`0 0 ${cols * CELL} ${rows * CELL}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {Array.from({ length: rows * cols }, (_, i) => (
              <rect
                key={i}
                className="zip-cell-bg"
                x={(i % cols) * CELL}
                y={Math.floor(i / cols) * CELL}
                width={CELL}
                height={CELL}
              />
            ))}

            {/* A wide translucent halo under a solid core, so the route reads
                clearly at a glance without hiding the numbers it passes. */}
            {drawn.length > 1 && (
              <>
                <polyline className="zip-path" points={points} />
                <polyline className="zip-path core" points={points} />
              </>
            )}

            {walls.map(([a, b], i) => {
              const low = Math.min(a, b)
              const r = Math.floor(low / cols)
              const c = low % cols
              const vertical = Math.abs(a - b) === 1
              return vertical ? (
                <line key={i} className="zip-wall" x1={(c + 1) * CELL} y1={r * CELL} x2={(c + 1) * CELL} y2={(r + 1) * CELL} />
              ) : (
                <line key={i} className="zip-wall" x1={c * CELL} y1={(r + 1) * CELL} x2={(c + 1) * CELL} y2={(r + 1) * CELL} />
              )
            })}

            {numbers.map((value, cell) => {
              if (!value) return null
              const [x, y] = centre(cell)
              const done = drawn.includes(cell)
              return (
                <g key={cell}>
                  <circle className={`zip-dot ${done ? 'done' : ''}`} cx={x} cy={y} r={CELL * 0.33} />
                  <text className={`zip-num ${done ? 'done' : ''}`} x={x} y={y} fontSize={CELL * 0.4}>
                    {value}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      <div className="toolbar">
        <button
          className="btn"
          disabled={drawn.length <= 1 || solved}
          onClick={() => setDrawn((d) => d.slice(0, -1))}
        >
          <span className="glyph" aria-hidden="true">↶</span>
          Back
        </button>
        <button className="btn" disabled={drawn.length <= 1 || solved} onClick={() => setDrawn([start])}>
          <span className="glyph" aria-hidden="true">⟲</span>
          Clear
        </button>
        <button className="btn ghost" style={{ cursor: 'default' }} disabled>
          <span className="glyph" aria-hidden="true">◱</span>
          {drawn.length}/{rows * cols}
        </button>
        <button className="btn ghost" style={{ cursor: 'default' }} disabled>
          <span className="glyph" aria-hidden="true">◉</span>
          {reachedNumbers}/{maxNumber}
        </button>
      </div>

      <div className="rules">
        <strong style={{ color: 'var(--text)' }}>How to play</strong>
        <ul>
          <li>Drag from 1 to {maxNumber}, hitting the numbers in order.</li>
          <li>The path must fill every square exactly once.</li>
          <li>Thick lines are walls — you cannot cross them.</li>
          <li>Touch any square on your path to rewind to it.</li>
        </ul>
      </div>
    </>
  )
}
