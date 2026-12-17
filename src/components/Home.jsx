import { useEffect, useMemo, useState } from 'react'
import { GAMES } from '../games/registry.js'
import { todayKey, formatLongDate, msUntilTomorrow, formatDuration, puzzleNumber } from '../lib/date.js'
import { getStats, isDailyDone, getDailyResult, getPlayerName } from '../lib/storage.js'
import { navigate } from '../lib/router.js'
import NamePrompt from './NamePrompt.jsx'
import DayBoard from './DayBoard.jsx'

export default function Home() {
  const date = todayKey()
  const [name, setName] = useState(getPlayerName())
  const [editingName, setEditingName] = useState(false)
  const [countdown, setCountdown] = useState(msUntilTomorrow())

  useEffect(() => {
    const id = setInterval(() => setCountdown(msUntilTomorrow()), 1000)
    return () => clearInterval(id)
  }, [])

  const doneCount = useMemo(
    () => GAMES.filter((g) => g.status === 'live' && isDailyDone(g.id, date)).length,
    [date],
  )
  const liveCount = GAMES.filter((g) => g.status === 'live').length

  return (
    <div className="app">
      <div className="topbar">
        <h1>Daily Six</h1>
        <button className="icon-btn" title="Change your name" onClick={() => setEditingName(true)}>
          {name ? name.slice(0, 1).toUpperCase() : '👤'}
        </button>
      </div>

      <div className="hero">
        <div className="date">{formatLongDate(date)}</div>
        <h2>
          {doneCount === liveCount ? 'All done for today' : `${doneCount} of ${liveCount} solved`}
        </h2>
        <div className="muted small">Next puzzles in {formatDuration(countdown)}</div>
      </div>

      <div className="game-list">
        {GAMES.map((game) => (
          <GameCard key={game.id} game={game} date={date} />
        ))}
      </div>

      <DayBoard date={date} playerName={name} />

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

  return (
    <button
      className="game-card"
      style={{ '--tile': game.accent }}
      disabled={!live}
      onClick={() => live && navigate(`/g/${game.id}`)}
    >
      <span className="badge">{game.emoji}</span>
      <span className="meta">
        <strong>
          {game.name}
          {live && <span className="muted small"> #{puzzleNumber(date)}</span>}
        </strong>
        <span>{live ? game.tagline : 'Coming soon'}</span>
      </span>
      <span className="state">
        {done ? (
          <>
            <span className="tick">✓</span>
            <br />
            {result?.timeMs != null ? formatDuration(result.timeMs) : 'done'}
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
