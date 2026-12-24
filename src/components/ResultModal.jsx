import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import { formatDuration, puzzleNumber, msUntilTomorrow } from '../lib/date.js'
import { DIFFICULTY_LABELS } from '../lib/puzzles.js'
import { getStats, getPlayerName, isDailyDone } from '../lib/storage.js'
import { navigate } from '../lib/router.js'
import { gamesAfter } from '../games/registry.js'
import { isConfigured, submitScore } from '../lib/supabase.js'
import NamePrompt from './NamePrompt.jsx'

/**
 * Spoiler-free result, in the Wordle tradition: times and emoji, never
 * answers. Games with a grid worth showing pass it in as `share`.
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
  onShowLeaderboard,
}) {
  const [copied, setCopied] = useState(false)
  const [askName, setAskName] = useState(false)
  const [player, setPlayer] = useState(getPlayerName())
  const live = stats ?? getStats(game.id)

  // The next game not yet played today. With all of them done, move on to the
  // next game's practice puzzles instead of a board that is already finished.
  const others = gamesAfter(game.id)
  const unplayed = others.find((g) => !isDailyDone(g.id, date))
  const nextGame = unplayed ?? others[0]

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
      /* the share sheet was dismissed */
    }
  }

  const subtitle = `${game.name} ${isDaily ? `#${puzzleNumber(date)}` : 'practice'} · ${
    DIFFICULTY_LABELS[difficulty]
  }${won ? ` · ${formatDuration(timeMs)}` : ''}`

  return (
    <>
      <Modal
        title={won ? (isDaily ? 'Solved it' : 'Nice one') : 'So close'}
        subtitle={subtitle}
        onClose={onClose}
        footer={
          <>
            <button
              className="btn wide primary"
              onClick={() => navigate(`/g/${nextGame.id}${unplayed ? '' : '/practice'}`)}
            >
              Next game: {nextGame.name}
              <Icon name="skip" />
            </button>
            <div className="row">
              <button className="btn" onClick={doShare} style={{ flex: 1 }}>
                {copied ? 'Copied' : 'Share result'}
              </button>
              <button className="btn" onClick={onPlayAnother} style={{ flex: 1 }}>
                Play another
              </button>
            </div>
            {onShowLeaderboard && (
              <button className="btn wide" onClick={onShowLeaderboard}>
                <Icon name="board" />
                Leaderboard
              </button>
            )}
          </>
        }
      >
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
          <button className="btn wide" onClick={() => setAskName(true)}>
            Add your name to the shared board
          </button>
        )}

        {isDaily && <NextIn />}
      </Modal>

      {askName && (
        <NamePrompt
          reason="Your name appears next to your times on the shared board."
          onClose={() => setAskName(false)}
          onSave={(value) => {
            setPlayer(value)
            setAskName(false)
            if (won) {
              submitScore(game.id, date, { player: value, timeMs, mistakes: 0, won: true }).catch(() => {})
            }
          }}
        />
      )}
    </>
  )
}

function NextIn() {
  const [ms, setMs] = useState(msUntilTomorrow())
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilTomorrow()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <p className="muted small center" style={{ margin: '14px 0 0' }}>
      Next puzzle in {formatDuration(ms)}
    </p>
  )
}
