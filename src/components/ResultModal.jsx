import { useEffect, useState } from 'react'
import { formatDuration, puzzleNumber, msUntilTomorrow } from '../lib/date.js'
import { DIFFICULTY_LABELS } from '../lib/puzzles.js'
import { getStats, getPlayerName } from '../lib/storage.js'
import { fetchLeaderboard, isConfigured, submitScore } from '../lib/supabase.js'
import NamePrompt from './NamePrompt.jsx'

/**
 * Spoiler-free result, in the Wordle tradition: times and emoji, never
 * answers. Games that have a grid worth showing (Word Hunt's greens and
 * yellows, Pinpoint's clue count) pass it in as `share`.
 */
function shareText(game, date, timeMs, difficulty, won, share) {
  const pips = '●'.repeat(difficulty) + '○'.repeat(5 - difficulty)
  const lines = [
    `Daily Six · ${game.name} #${puzzleNumber(date)}`,
    `${DIFFICULTY_LABELS[difficulty]} ${pips} — ${won ? formatDuration(timeMs) : 'missed it'}`,
  ]
  if (share) lines.push('', share)
  lines.push('', window.location.origin + window.location.pathname)
  return lines.join('\n')
}

export default function ResultModal({
  game,
  date,
  isDaily,
  won = true,
  share,
  timeMs,
  difficulty,
  stats,
  onClose,
  onPlayAnother,
}) {
  const [copied, setCopied] = useState(false)
  const [askName, setAskName] = useState(false)
  const [player, setPlayer] = useState(getPlayerName())
  const live = stats ?? getStats(game.id)

  const doShare = async () => {
    const text = shareText(game, date, timeMs, difficulty, won, share)
    try {
      if (navigator.share) {
        await navigator.share({ text })
        return
      }
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* user dismissed the share sheet */
    }
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{won ? (isDaily ? 'Solved it' : 'Nice one') : 'So close'}</h3>
        <p className="muted small" style={{ margin: 0 }}>
          {game.name} {isDaily ? `#${puzzleNumber(date)}` : 'practice'} · {DIFFICULTY_LABELS[difficulty]}
          {won ? ` · ${formatDuration(timeMs)}` : ''}
        </p>

        {share && <pre className="share-grid">{share}</pre>}

        {isDaily && (
          <div className="stats-row">
            <div className="stat">
              <b>{live.played}</b>
              <span>Played</span>
            </div>
            <div className="stat">
              <b>{live.played ? Math.round((live.won / live.played) * 100) : 0}%</b>
              <span>Win rate</span>
            </div>
            <div className="stat">
              <b>{live.currentStreak}</b>
              <span>Streak</span>
            </div>
            <div className="stat">
              <b>{live.bestTimeMs ? formatDuration(live.bestTimeMs) : '–'}</b>
              <span>Best</span>
            </div>
          </div>
        )}

        {isDaily && !player && isConfigured && (
          <button className="notice" style={{ width: '100%', textAlign: 'left' }} onClick={() => setAskName(true)}>
            Add your name to put this on the shared board →
          </button>
        )}

        {isDaily && <GameLeaderboard game={game} date={date} player={player} />}

        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn primary" onClick={doShare} style={{ flex: 1 }}>
            {copied ? 'Copied ✓' : 'Share result'}
          </button>
          <button className="btn" onClick={onPlayAnother}>
            Play another
          </button>
        </div>
        {isDaily && <NextIn />}

        <div className="row" style={{ marginTop: 10, justifyContent: 'center' }}>
          <button className="btn ghost" onClick={onClose}>
            Back to board
          </button>
        </div>

        {askName && (
          <NamePrompt
            reason="Your name appears next to your times on the shared board."
            onClose={() => setAskName(false)}
            onSave={(value) => {
              setPlayer(value)
              setAskName(false)
              submitScore(game.id, date, { player: value, timeMs, mistakes: 0, won: true }).catch(() => {})
            }}
          />
        )}
      </div>
    </div>
  )
}

function NextIn() {
  const [ms, setMs] = useState(msUntilTomorrow())
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilTomorrow()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <p className="muted small" style={{ textAlign: 'center', margin: '12px 0 0' }}>
      Next puzzle in {formatDuration(ms)}
    </p>
  )
}

function GameLeaderboard({ game, date, player }) {
  const [rows, setRows] = useState(null)

  useEffect(() => {
    if (!isConfigured) return
    let cancelled = false
    fetchLeaderboard(game.id, date).then((data) => {
      if (!cancelled) setRows(data ?? [])
    })
    return () => {
      cancelled = true
    }
  }, [game.id, date])

  if (!isConfigured || !rows?.length) return null

  return (
    <div style={{ marginTop: 16 }}>
      <table className="board-table">
        <thead>
          <tr>
            <th className="rank" />
            <th>Today&apos;s {game.name}</th>
            <th style={{ textAlign: 'right' }}>Time</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 10).map((row, i) => (
            <tr key={`${row.player}-${i}`} className={row.player === player ? 'me' : ''}>
              <td className="rank">{i + 1}</td>
              <td>{row.player}</td>
              <td style={{ textAlign: 'right' }}>{row.won ? formatDuration(row.time_ms) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
