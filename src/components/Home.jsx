import { useEffect, useMemo, useState } from 'react'
import { GAMES } from '../games/registry.js'
import { todayKey, formatLongDate, msUntilTomorrow, formatDuration, puzzleNumber } from '../lib/date.js'
import { getStats, isDailyDone, getDailyResult, getPlayerName } from '../lib/storage.js'
import { navigate } from '../lib/router.js'
import { isConfigured } from '../lib/supabase.js'
import NamePrompt from './NamePrompt.jsx'
import LeaderboardModal from './LeaderboardModal.jsx'
import Modal from './Modal.jsx'
import ThemeToggle from './ThemeToggle.jsx'

export default function Home() {
  const date = todayKey()
  const [name, setName] = useState(getPlayerName())
  const [editingName, setEditingName] = useState(false)
  const [showBoard, setShowBoard] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [countdown, setCountdown] = useState(msUntilTomorrow())

  useEffect(() => {
    const id = setInterval(() => setCountdown(msUntilTomorrow()), 1000)
    return () => clearInterval(id)
  }, [])

  const live = useMemo(() => GAMES.filter((g) => g.status === 'live'), [])
  const doneCount = useMemo(
    () => live.filter((g) => isDailyDone(g.id, date)).length,
    [live, date],
  )

  return (
    <div className="app">
      <div className="topbar">
        <div className="slot start">
          <button
            className="icon-btn"
            onClick={() => setShowSettings(true)}
            aria-label="Settings"
            title="Settings"
          >
            ⚙
          </button>
        </div>
        <div className="title">
          <h1>Daily Six</h1>
        </div>
        <div className="slot">
          <button
            className={`icon-btn ${name ? 'avatar' : ''}`}
            onClick={() => setEditingName(true)}
            aria-label={name ? `Signed in as ${name}. Change name` : 'Set your name'}
            title={name || 'Set your name'}
          >
            {name ? name.slice(0, 1).toUpperCase() : '👤'}
          </button>
        </div>
      </div>

      <div className="hero">
        <div className="date">{formatLongDate(date)}</div>
        <h2>{doneCount === live.length ? 'All done for today' : `${doneCount} of ${live.length} solved`}</h2>
        <div className="muted small">Next puzzles in {formatDuration(countdown)}</div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${(doneCount / live.length) * 100}%` }} />
        </div>
      </div>

      <div className="game-list">
        {GAMES.map((game) => (
          <GameCard key={game.id} game={game} date={date} />
        ))}
      </div>

      <div className="page-actions">
        <button className="btn wide primary" onClick={() => setShowBoard(true)}>
          🏆 Leaderboard
        </button>
        {!isConfigured && (
          <p className="muted small center" style={{ margin: 0 }}>
            Playing solo — results are saved on this device.
          </p>
        )}
      </div>

      {showBoard && <LeaderboardModal date={date} onClose={() => setShowBoard(false)} />}

      {showSettings && (
        <Modal title="Settings" onClose={() => setShowSettings(false)}>
          <p className="muted small" style={{ margin: '10px 0 7px' }}>
            Appearance
          </p>
          <ThemeToggle />
          <p className="muted small" style={{ margin: '16px 0 7px' }}>
            Your name on the leaderboard
          </p>
          <button
            className="btn wide"
            onClick={() => {
              setShowSettings(false)
              setEditingName(true)
            }}
          >
            {name || 'Set a name'}
          </button>
        </Modal>
      )}

      {editingName && (
        <NamePrompt
          initial={name}
          onClose={() => setEditingName(false)}
          onSave={(value) => {
            setName(value)
            setEditingName(false)
          }}
        />
      )}
    </div>
  )
}

function GameCard({ game, date }) {
  const live = game.status === 'live'
  const done = live && isDailyDone(game.id, date)
  const result = done ? getDailyResult(game.id, date) : null
  const stats = live ? getStats(game.id) : null
  const missed = done && result?.won === false

  return (
    <button
      className="game-card"
      style={{ '--tile': game.accent }}
      disabled={!live}
      onClick={() => live && navigate(`/g/${game.id}`)}
    >
      <span className="badge" aria-hidden="true">
        {game.emoji}
      </span>
      <span className="meta">
        <strong>
          {game.name}
          {live && <span className="muted small" style={{ fontWeight: 500 }}> #{puzzleNumber(date)}</span>}
        </strong>
        <span>{live ? game.tagline : 'Coming soon'}</span>
      </span>
      <span className="state">
        {done ? (
          <>
            <span className="tick" style={missed ? { color: 'var(--bad)' } : undefined}>
              {missed ? '✕' : '✓'}
            </span>
            {result?.timeMs != null && !missed ? formatDuration(result.timeMs) : missed ? 'missed' : 'done'}
          </>
        ) : live ? (
          stats?.currentStreak > 0 ? `🔥 ${stats.currentStreak}` : 'Play'
        ) : (
          ''
        )}
      </span>
    </button>
  )
}
