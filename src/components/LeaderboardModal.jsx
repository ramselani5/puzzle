import { useEffect, useState } from 'react'
import Icon, { GameIcon } from './Icon.jsx'
import Modal from './Modal.jsx'
import { fetchDayBoard, isConfigured } from '../lib/supabase.js'
import { liveGames } from '../games/registry.js'
import { formatDuration, formatLongDate } from '../lib/date.js'
import { getPlayerName } from '../lib/storage.js'

/**
 * Today across every game and every friend: who solved what, and how fast.
 * Opened from the button at the foot of the home screen and of each game.
 */
export default function LeaderboardModal({ date, onClose }) {
  const [rows, setRows] = useState(null)
  const [state, setState] = useState(isConfigured ? 'loading' : 'off')
  const me = getPlayerName()

  useEffect(() => {
    if (!isConfigured) return
    let cancelled = false
    setState('loading')
    fetchDayBoard(date).then((data) => {
      if (cancelled) return
      if (!data) {
        setState('error')
        return
      }
      setRows(data)
      setState('ready')
    })
    return () => {
      cancelled = true
    }
  }, [date])

  return (
    <Modal title="Leaderboard" subtitle={formatLongDate(date)} onClose={onClose}>
      {state === 'off' && (
        <div className="notice" style={{ marginTop: 12 }}>
          The shared leaderboard is not set up for this site yet, so results stay on your own device.
          You can still share any result into your group chat from the end-of-game screen.
        </div>
      )}

      {state === 'loading' && <div className="spinner">Loading today&apos;s board…</div>}

      {state === 'error' && (
        <div className="notice" style={{ marginTop: 12 }}>
          Could not reach the leaderboard. Check your connection and try again.
        </div>
      )}

      {state === 'ready' && <Table rows={rows} me={me} />}
    </Modal>
  )
}

function Table({ rows, me }) {
  if (!rows?.length) {
    return (
      <div className="notice" style={{ marginTop: 12 }}>
        Nobody has finished a puzzle today. Be the first.
      </div>
    )
  }

  // One row per player: their best time in each game, and how many they solved.
  const players = new Map()
  for (const row of rows) {
    if (!players.has(row.player)) players.set(row.player, { player: row.player, games: {} })
    const entry = players.get(row.player)
    if (row.won && row.time_ms != null) {
      const best = entry.games[row.game]
      if (best == null || row.time_ms < best) entry.games[row.game] = row.time_ms
    } else if (!(row.game in entry.games)) {
      entry.games[row.game] = null // played but missed
    }
  }

  const total = (entry) => Object.values(entry.games).reduce((sum, ms) => sum + (ms ?? 0), 0)
  const solved = (entry) => Object.values(entry.games).filter((ms) => ms != null).length

  const ranked = [...players.values()].sort((a, b) => solved(b) - solved(a) || total(a) - total(b))
  const games = liveGames()

  return (
    <div style={{ overflowX: 'auto', marginTop: 12 }}>
      <table className="board-table">
        <thead>
          <tr>
            <th className="rank" />
            <th>Player</th>
            {games.map((g) => (
              <th key={g.id} title={g.name} style={{ textAlign: 'center' }}>
                <GameIcon game={g} />
              </th>
            ))}
            <th style={{ textAlign: 'right' }}>Done</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((entry, i) => (
            <tr key={entry.player} className={entry.player === me ? 'me' : ''}>
              <td className="rank">{i + 1}</td>
              <td className="player">{entry.player}</td>
              {games.map((g) => (
                <td key={g.id} style={{ textAlign: 'center' }}>
                  {entry.games[g.id] != null ? (
                    formatDuration(entry.games[g.id])
                  ) : g.id in entry.games ? (
                    <span className="muted missed" aria-label="Not solved"><Icon name="cross" /></span>
                  ) : (
                    <span className="muted">–</span>
                  )}
                </td>
              ))}
              <td style={{ textAlign: 'right' }}>
                {solved(entry)}/{games.length}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small" style={{ marginTop: 10 }}>
        Ranked by puzzles solved, then by total time. A cross means played but not solved.
      </p>
    </div>
  )
}
