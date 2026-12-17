import { useEffect, useState } from 'react'
import { fetchDayBoard, isConfigured } from '../lib/supabase.js'
import { liveGames } from '../games/registry.js'
import { formatDuration } from '../lib/date.js'

/**
 * Today across all games and all friends: who has solved what, and how fast.
 * This is the part that turns six single-player puzzles into a group thing.
 */
export default function DayBoard({ date, playerName }) {
  const [rows, setRows] = useState(null)
  const [state, setState] = useState(isConfigured ? 'loading' : 'off')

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

  if (state === 'off') {
    return (
      <div className="rules" style={{ marginTop: 18 }}>
        <strong style={{ color: 'var(--text)' }}>Playing solo</strong>
        <p style={{ margin: '6px 0 0' }}>
          Add your Supabase keys to see a shared board of everyone&apos;s times here. Until then your
          results are saved on this device and you can still share them in chat.
        </p>
      </div>
    )
  }

  if (state === 'loading') return <div className="spinner">Loading today&apos;s board…</div>
  if (state === 'error') return <div className="notice" style={{ marginTop: 18 }}>Could not reach the leaderboard.</div>
  if (!rows?.length) {
    return (
      <div className="notice" style={{ marginTop: 18 }}>
        Nobody has finished a puzzle today. Be the first.
      </div>
    )
  }

  // One row per player, with their best time per game and a solved count.
  const players = new Map()
  for (const row of rows) {
    if (!players.has(row.player)) players.set(row.player, { player: row.player, games: {}, solved: 0 })
    const entry = players.get(row.player)
    if (row.won && (entry.games[row.game] == null || row.time_ms < entry.games[row.game])) {
      entry.games[row.game] = row.time_ms
    }
  }
  for (const entry of players.values()) entry.solved = Object.keys(entry.games).length

  const ranked = [...players.values()].sort(
    (a, b) =>
      b.solved - a.solved ||
      Object.values(a.games).reduce((x, y) => x + y, 0) - Object.values(b.games).reduce((x, y) => x + y, 0),
  )
  const games = liveGames()

  return (
    <div style={{ marginTop: 22 }}>
      <h3 style={{ fontSize: '1.05rem', margin: '0 0 8px' }}>Today&apos;s board</h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="board-table">
          <thead>
            <tr>
              <th className="rank" />
              <th>Player</th>
              {games.map((g) => (
                <th key={g.id} title={g.name}>
                  {g.emoji}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ranked.map((entry, i) => (
              <tr key={entry.player} className={entry.player === playerName ? 'me' : ''}>
                <td className="rank">{i + 1}</td>
                <td>{entry.player}</td>
                {games.map((g) => (
                  <td key={g.id} className="small">
                    {entry.games[g.id] != null ? formatDuration(entry.games[g.id]) : '–'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
