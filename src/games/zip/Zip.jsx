import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { extendTo, followDrag, isSolved, nextHint } from './logic.js'
import { Tool, HintNote, Rules } from '../../components/BoardParts.jsx'
import { useHint, flagClass, hintLabel } from '../../lib/useHint.js'

const CELL = 100

export default function Zip({ puzzle, solved, savedState, onPersist, onWin }) {
  const { rows, cols, numbers, walls } = puzzle
  const start = useMemo(() => numbers.indexOf(1), [numbers])
  const maxNumber = useMemo(() => Math.max(...numbers), [numbers])

  const [drawn, setDrawn] = useState(() => savedState?.drawn ?? [start])
  const drag = useRef(null) // { id, x, y } of the finger drawing, in squares
  const svgRef = useRef(null)
  const hint = useHint()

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
        return extendTo(puzzle, current, cell)
      })
    },
    [puzzle, solved],
  )

  // Arrow keys draw too: each press steps from the end of the path, and
  // stepping back onto the path rewinds it.
  useEffect(() => {
    const STEP = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    const onKey = (e) => {
      const step = STEP[e.key]
      if (!step || solved || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.scrim')) return
      e.preventDefault()
      const end = drawn[drawn.length - 1]
      const r = Math.floor(end / cols) + step[0]
      const c = (end % cols) + step[1]
      if (r >= 0 && c >= 0 && r < rows && c < cols) visit(r * cols + c)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawn, rows, cols, solved, visit])

  /** Where a pointer is, in squares from the top left of the board. */
  const locate = (e, rect) => ({
    x: ((e.clientX - rect.left) / rect.width) * cols,
    y: ((e.clientY - rect.top) / rect.height) * rows,
  })

  const onPointerDown = (e) => {
    if (drag.current) return // a second finger or a resting palm
    const at = locate(e, svgRef.current.getBoundingClientRect())
    drag.current = { id: e.pointerId, ...at }
    svgRef.current.setPointerCapture?.(e.pointerId)
    const r = Math.floor(at.y)
    const c = Math.floor(at.x)
    if (r >= 0 && c >= 0 && r < rows && c < cols) visit(r * cols + c)
  }

  const onPointerMove = (e) => {
    if (drag.current?.id !== e.pointerId || solved) return
    const rect = svgRef.current.getBoundingClientRect()
    // Browsers bundle several touch readings into one event; use them all.
    const bundled = e.nativeEvent.getCoalescedEvents?.() ?? []
    const points = [drag.current, ...bundled.map((p) => locate(p, rect)), locate(e, rect)]
    drag.current = { id: e.pointerId, ...points[points.length - 1] }
    setDrawn((path) => points.slice(1).reduce((p, to, i) => followDrag(puzzle, p, points[i], to), path))
  }

  const endDrag = (e) => {
    if (drag.current?.id === e.pointerId) drag.current = null
  }

  const giveHint = () => {
    if (solved || !hint.ready) return
    const { wrong, cell } = nextHint(puzzle, drawn)
    if (cell == null) return

    if (wrong) {
      hint.show({
        text: 'The path goes wrong after the marked square. Tap it to rewind to there.',
        tone: 'bad',
        cells: [cell],
      })
      return
    }

    const step = cell - drawn[drawn.length - 1]
    const way = step === 1 ? 'right' : step === -1 ? 'left' : step > 0 ? 'down' : 'up'
    hint.show({
      text: drawn.length > 1 ? `Your path is right so far. Go ${way} next.` : `Start by going ${way} from 1.`,
      tone: drawn.length > 1 ? 'good' : 'hint',
      cells: [cell],
    })
  }

  const clear = () => {
    hint.reset()
    setDrawn([start])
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
            onLostPointerCapture={endDrag}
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

            {drawn.length > 1 && <polyline className="zip-path" points={points} />}
            {drawn.length > 0 && !solved && (
              <circle className="zip-head" cx={centre(drawn[drawn.length - 1])[0]} cy={centre(drawn[drawn.length - 1])[1]} r={CELL * 0.4} />
            )}

            {hint.flagged?.cells.map((cell) => (
              <rect
                key={`hint-${cell}`}
                className={`zip-flag ${flagClass(hint.flagged, cell)}`}
                x={(cell % cols) * CELL + 6}
                y={Math.floor(cell / cols) * CELL + 6}
                width={CELL - 12}
                height={CELL - 12}
                rx={10}
              />
            ))}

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

      <p className="tally">
        {drawn.length} of {rows * cols} squares, {reachedNumbers} of {maxNumber} numbers
      </p>

      <div className="toolbar">
        <Tool icon="undo" disabled={drawn.length <= 1 || solved} onClick={() => setDrawn((d) => d.slice(0, -1))}>Back</Tool>
        <Tool icon="hint" disabled={solved || !hint.ready} onClick={giveHint}>{hintLabel(hint.cooling)}</Tool>
        <Tool icon="clear" disabled={drawn.length <= 1 || solved} onClick={clear}>Clear</Tool>
      </div>

      <HintNote message={hint.message} />

      <Rules>
        <li>Drag from 1 to {maxNumber}, hitting the numbers in order. Arrow keys work too.</li>
        <li>The path must fill every square exactly once.</li>
        <li>Thick lines are walls. You cannot cross them.</li>
        <li>Tap a square in line with the end of your path to run straight to it.</li>
        <li>Tap any square on your path to rewind to it.</li>
      </Rules>
    </>
  )
}
