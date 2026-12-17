import { useCallback, useEffect, useRef, useState } from 'react'
import { goHome, navigate } from '../lib/router.js'
import { todayKey, puzzleNumber, formatDuration } from '../lib/date.js'
import { getDailyPuzzle, getPracticePuzzle, difficultyForDate, DIFFICULTY_LABELS } from '../lib/puzzles.js'
import {
  recordResult,
  isDailyDone,
  getDailyResult,
  setDailyResult,
  saveProgress,
  loadProgress,
  clearProgress,
  getPlayerName,
} from '../lib/storage.js'
import { submitScore } from '../lib/supabase.js'
import ResultModal from './ResultModal.jsx'

/**
 * Everything that is the same for every game: fetching the day's puzzle,
 * running the clock, saving a half-finished board, recording the result, and
 * pushing the score to the shared leaderboard. Each game component only has to
 * draw its board and say when it is solved.
 */
export default function GameShell({ game, mode, requestedDifficulty }) {
  const date = todayKey()
  const isDaily = mode === 'daily'

  const [puzzle, setPuzzle] = useState(null)
  const [error, setError] = useState(null)
  const [status, setStatus] = useState('loading') // loading | playing | solved
  const [elapsed, setElapsed] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [stats, setStats] = useState(null)
  const [practiceSeed, setPracticeSeed] = useState(0)
  const [difficulty, setDifficulty] = useState(requestedDifficulty ?? difficultyForDate(date))

  const startedAt = useRef(null)
  const frozenAt = useRef(null)

  /* ------------------------------------------------------------ loading */

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setPuzzle(null)
    setError(null)

    const load = async () => {
      try {
        const next = isDaily
          ? await getDailyPuzzle(game, date)
          : getPracticePuzzle(game, difficulty)
        if (cancelled) return

        setPuzzle(next)

        // A daily already finished today is shown as a finished board, not
        // handed back for a second (faster) run at the clock.
        if (isDaily && isDailyDone(game.id, date)) {
          const prior = getDailyResult(game.id, date)
          setElapsed(prior?.timeMs ?? 0)
          setStatus('solved')
          setShowResult(true)
        } else {
          startedAt.current = Date.now()
          setElapsed(0)
          setStatus('playing')
        }
      } catch (err) {
        if (!cancelled) setError(err.message ?? 'Could not load the puzzle.')
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [game, date, isDaily, difficulty, practiceSeed])

  /* -------------------------------------------------------------- clock */

  useEffect(() => {
    if (status !== 'playing') return
    const id = setInterval(() => {
      setElapsed(Date.now() - startedAt.current)
    }, 250)
    return () => clearInterval(id)
  }, [status])

  /* ---------------------------------------------------------- finishing */

  const handleWin = useCallback(() => {
    if (status !== 'playing') return
    frozenAt.current = Date.now() - startedAt.current
    const timeMs = frozenAt.current

    setElapsed(timeMs)
    setStatus('solved')
    setShowResult(true)

    if (!isDaily) return

    clearProgress(game.id, date)
    const next = recordResult(game.id, date, { won: true, timeMs })
    setStats(next)
    setDailyResult(game.id, date, { timeMs, difficulty: puzzle?.difficulty })

    const player = getPlayerName()
    if (player) {
      submitScore(game.id, date, { player, timeMs, mistakes: 0, won: true }).catch(() => {})
    }
  }, [status, isDaily, game.id, date, puzzle])

  const savedState = isDaily ? loadProgress(game.id, date) : null
  const persist = useCallback(
    (state) => {
      if (isDaily && status === 'playing') saveProgress(game.id, date, state)
    },
    [isDaily, status, game.id, date],
  )

  const playAnother = () => {
    setShowResult(false)
    if (isDaily) navigate(`/g/${game.id}/practice?d=${difficulty}`)
    else setPracticeSeed((n) => n + 1)
  }

  /* --------------------------------------------------------------- view */

  const Board = game.Component
  const shown = puzzle?.difficulty ?? difficulty

  return (
    <div className="app" style={{ '--tile': game.accent }}>
      <div className="topbar">
        <button className="icon-btn" onClick={goHome} aria-label="Back to all games">
          ←
        </button>
        <h1>
          {game.name}{' '}
          <span className="muted small" style={{ fontWeight: 500 }}>
            {isDaily ? `#${puzzleNumber(date)}` : 'practice'}
          </span>
        </h1>
      </div>

      <div className="hud">
        <span className="small muted">
          {DIFFICULTY_LABELS[shown] ?? '—'}
          <span className="difficulty" style={{ display: 'inline-flex', marginLeft: 7, verticalAlign: 'middle' }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <i key={n} className={`pip ${n <= shown ? 'on' : ''}`} />
            ))}
          </span>
        </span>
        <strong>{formatDuration(elapsed)}</strong>
      </div>

      {error && <div className="notice">{error}</div>}
      {status === 'loading' && !error && <div className="spinner">Building today&apos;s puzzle…</div>}

      {puzzle && (
        <Board
          puzzle={puzzle}
          solved={status === 'solved'}
          savedState={savedState}
          onPersist={persist}
          onWin={handleWin}
        />
      )}

      {!isDaily && puzzle && (
        <div className="toolbar">
          {[1, 2, 3, 4, 5].map((d) => (
            <button
              key={d}
              className={`btn ${d === difficulty ? 'primary' : 'ghost'}`}
              onClick={() => setDifficulty(d)}
            >
              {DIFFICULTY_LABELS[d]}
            </button>
          ))}
        </div>
      )}

      {showResult && (
        <ResultModal
          game={game}
          date={date}
          isDaily={isDaily}
          timeMs={elapsed}
          difficulty={shown}
          stats={stats}
          onClose={() => setShowResult(false)}
          onPlayAnother={playAnother}
        />
      )}

      {status === 'solved' && !showResult && (
        <div className="toolbar">
          <button className="btn" onClick={() => setShowResult(true)}>
            Show result
          </button>
          <button className="btn primary" onClick={playAnother}>
            Play another
          </button>
        </div>
      )}
    </div>
  )
}
