import { useCallback, useEffect, useRef, useState } from 'react'
import { goHome, navigate } from '../lib/router.js'
import { puzzleNumber, formatDuration } from '../lib/date.js'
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
  getPracticeNumber,
  setPracticeNumber,
} from '../lib/storage.js'
import { submitScore } from '../lib/supabase.js'
import ResultModal from './ResultModal.jsx'
import LeaderboardModal from './LeaderboardModal.jsx'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import ThemeToggle from './ThemeToggle.jsx'

/**
 * Everything that is the same for every game: fetching the day's puzzle,
 * running the clock, saving a half-finished board, recording the result, and
 * pushing the score to the shared leaderboard. Each game component only has to
 * draw its board and say when it is solved.
 */
export default function GameShell({ game, date, mode, requestedDifficulty }) {
  const isDaily = mode === 'daily'

  const [puzzle, setPuzzle] = useState(null)
  const [error, setError] = useState(null)
  const [status, setStatus] = useState('loading') // loading | playing | done
  const [outcome, setOutcome] = useState(null) // 'won' | 'lost'
  const [share, setShare] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [showBoard, setShowBoard] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [stats, setStats] = useState(null)
  const [practiceNumber, setPracticeNumberShown] = useState(1)
  const [round, setRound] = useState(0) // bumped by "Play another" to load the next puzzle
  // Changes in the same update as the puzzle, so each puzzle gets a fresh board.
  const [boardKey, setBoardKey] = useState(0)
  const [difficulty, setDifficulty] = useState(requestedDifficulty ?? difficultyForDate(date))

  const startedAt = useRef(null)

  /* ------------------------------------------------------------ loading */

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setPuzzle(null)
    setError(null)

    const load = async () => {
      try {
        const number = isDaily ? 0 : getPracticeNumber(game.id, date, difficulty)
        const next = isDaily
          ? await getDailyPuzzle(game, date)
          : getPracticePuzzle(game, date, difficulty, number)
        if (cancelled) return

        setPuzzle(next)
        setBoardKey((n) => n + 1)
        setPracticeNumberShown(number)

        // A daily already finished today is shown as a finished board, not
        // handed back for a second run at the clock.
        if (isDaily && isDailyDone(game.id, date)) {
          const prior = getDailyResult(game.id, date)
          setElapsed(prior?.timeMs ?? 0)
          setOutcome(prior?.won === false ? 'lost' : 'won')
          setShare(prior?.share ?? null)
          setStatus('done')
          setShowResult(true)
        } else {
          startedAt.current = Date.now()
          setElapsed(0)
          setOutcome(null)
          setShare(null)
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
  }, [game, date, isDaily, difficulty, round])

  /* -------------------------------------------------------------- clock */

  useEffect(() => {
    if (status !== 'playing') return
    const id = setInterval(() => setElapsed(Date.now() - startedAt.current), 250)
    return () => clearInterval(id)
  }, [status])

  /* ---------------------------------------------------------- finishing */

  const finish = useCallback(
    (won, detail = {}) => {
      if (status !== 'playing') return
      const timeMs = Date.now() - startedAt.current

      setElapsed(timeMs)
      setOutcome(won ? 'won' : 'lost')
      setShare(detail.share ?? null)
      setStatus('done')
      setShowResult(true)

      if (!isDaily) {
        setPracticeNumber(game.id, date, difficulty, practiceNumber + 1)
        return
      }

      clearProgress(game.id, date)
      const next = recordResult(game.id, date, { won, timeMs })
      setStats(next)
      setDailyResult(game.id, date, {
        timeMs,
        won,
        share: detail.share ?? null,
        difficulty: puzzle?.difficulty,
      })

      const player = getPlayerName()
      if (player) {
        submitScore(game.id, date, {
          player,
          timeMs: won ? timeMs : null,
          mistakes: detail.mistakes ?? 0,
          won,
        }).catch(() => {})
      }
    },
    [status, isDaily, game.id, date, puzzle, difficulty, practiceNumber],
  )

  const handleWin = useCallback((detail) => finish(true, detail), [finish])
  const handleLose = useCallback((detail) => finish(false, detail), [finish])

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
    else setRound((n) => n + 1)
  }

  /* --------------------------------------------------------------- view */

  const Board = game.Component
  const shown = puzzle?.difficulty ?? difficulty

  return (
    <div className="app" data-game={game.id} style={{ '--tile': game.accent }}>
      <div className="topbar">
        <div className="slot start">
          <button className="icon-btn" onClick={goHome} aria-label="Back to all games">
            <Icon name="back" />
          </button>
        </div>
        <div className="title">
          <h1>{game.name}</h1>
          <span className="sub">{isDaily ? `No. ${puzzleNumber(date)}` : `Practice ${practiceNumber}`}</span>
        </div>
        <div className="slot">
          <button className="icon-btn" onClick={() => setShowSettings(true)} aria-label="Settings" title="Settings">
            <Icon name="settings" />
          </button>
        </div>
      </div>

      <div className="hud">
        <span className="small muted">
          {DIFFICULTY_LABELS[shown] ?? '—'}
          <span className="difficulty" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <i key={n} className={`pip ${n <= shown ? 'on' : ''}`} />
            ))}
          </span>
        </span>
        <span className="clock">{formatDuration(elapsed)}</span>
      </div>

      {error && <div className="notice">{error}</div>}
      {status === 'loading' && !error && <div className="spinner">Building today&apos;s puzzle…</div>}

      {puzzle && (
        <Board
          // Without a key the finished board would carry over into the next puzzle.
          key={boardKey}
          puzzle={puzzle}
          solved={status === 'done'}
          outcome={outcome}
          savedState={savedState}
          onPersist={persist}
          onWin={handleWin}
          onLose={handleLose}
        />
      )}

      {!isDaily && puzzle && (
        <>
          <p className="muted small center" style={{ margin: '16px 0 6px' }}>
            Practice difficulty
          </p>
          <div className="segmented" role="group" aria-label="Practice difficulty">
            {[1, 2, 3, 4, 5].map((d) => (
              <button key={d} aria-pressed={d === difficulty} onClick={() => setDifficulty(d)}>
                {DIFFICULTY_LABELS[d]}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="page-actions">
        {status === 'done' && (
          <div className="row">
            <button className="btn" style={{ flex: 1 }} onClick={() => setShowResult(true)}>
              Show result
            </button>
            <button className="btn primary" style={{ flex: 1 }} onClick={playAnother}>
              Play another
            </button>
          </div>
        )}
        <button className="btn wide" onClick={() => setShowBoard(true)}>
          <Icon name="board" />
          Leaderboard
        </button>
      </div>

      {showResult && (
        <ResultModal
          game={game}
          date={date}
          isDaily={isDaily}
          won={outcome !== 'lost'}
          share={share}
          timeMs={elapsed}
          difficulty={shown}
          stats={stats}
          onClose={() => setShowResult(false)}
          onPlayAnother={playAnother}
          onShowLeaderboard={() => {
            setShowResult(false)
            setShowBoard(true)
          }}
        />
      )}

      {showBoard && <LeaderboardModal date={date} onClose={() => setShowBoard(false)} />}

      {showSettings && (
        <Modal title="Settings" onClose={() => setShowSettings(false)}>
          <p className="muted small" style={{ margin: '10px 0 7px' }}>
            Appearance
          </p>
          <ThemeToggle />
          <p className="muted small" style={{ margin: '16px 0 0' }}>
            Game options live on the board itself, under the puzzle.
          </p>
        </Modal>
      )}
    </div>
  )
}
