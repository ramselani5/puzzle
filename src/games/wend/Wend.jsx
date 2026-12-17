import { useCallback, useEffect, useMemo, useState } from 'react'
import { LENGTH, MAX_HINTS, judge, revealAnswer, shareGrid } from './logic.js'
import { useHint, flagClass, hintLabel } from '../../lib/useHint.js'

const identity = (n) => Array.from({ length: n }, (_, i) => i)

function shuffled(order) {
  // A display shuffle, not part of the puzzle, so Math.random is fine. Retry
  // so the button always visibly does something.
  for (let tries = 0; tries < 10; tries++) {
    const next = order.slice()
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[next[i], next[j]] = [next[j], next[i]]
    }
    if (next.join() !== order.join()) return next
  }
  return order
}

export default function Wend({ puzzle, solved, outcome, savedState, onPersist, onWin, onLose }) {
  const target = useMemo(() => revealAnswer(puzzle), [puzzle])
  const rack = puzzle.rack

  const [order, setOrder] = useState(() => savedState?.order ?? identity(rack.length))
  const [found, setFound] = useState(() => savedState?.found ?? [])
  const [revealed, setRevealed] = useState(() => savedState?.revealed ?? 0)
  const [winner, setWinner] = useState(() => savedState?.winner ?? null)
  const [gaveUp, setGaveUp] = useState(() => savedState?.gaveUp ?? false)
  const [picked, setPicked] = useState([]) // tile indices into rack, in order
  const [toast, setToast] = useState(null)
  const [shaking, setShaking] = useState(false)
  const [confirmGiveUp, setConfirmGiveUp] = useState(false)
  const hint = useHint()

  const finished = Boolean(winner) || gaveUp || solved
  const word = picked.map((i) => rack[i]).join('')

  useEffect(() => {
    onPersist?.({ order, found, revealed, winner, gaveUp })
  }, [order, found, revealed, winner, gaveUp, onPersist])

  useEffect(() => {
    if (solved) return
    if (winner) onWin({ share: shareGrid(revealed, found.length, true), mistakes: revealed })
    else if (gaveUp) onLose({ share: shareGrid(revealed, found.length, false), mistakes: LENGTH })
  }, [winner, gaveUp, solved, revealed, found.length, onWin, onLose])

  const flash = (text, bad = true) => {
    setToast(text)
    if (bad) {
      setShaking(true)
      setTimeout(() => setShaking(false), 450)
    }
    setTimeout(() => setToast((t) => (t === text ? null : t)), 1600)
  }

  const pick = useCallback(
    (tile) => {
      if (finished) return
      setPicked((p) => (p.includes(tile) || p.length >= LENGTH ? p : [...p, tile]))
    },
    [finished],
  )

  /** Typed letters take the first free tile showing that letter, in display order. */
  const typeLetter = useCallback(
    (letter) => {
      if (finished) return
      setPicked((p) => {
        const tile = order.find((i) => rack[i] === letter && !p.includes(i))
        return tile === undefined ? p : [...p, tile]
      })
    },
    [finished, order, rack],
  )

  const backspace = useCallback(() => setPicked((p) => p.slice(0, -1)), [])
  const clear = useCallback(() => setPicked([]), [])
  const shuffle = useCallback(() => setOrder((o) => shuffled(o)), [])

  const submit = useCallback(() => {
    if (finished || !word) return
    const verdict = judge(word, target, found)
    if (verdict.kind === 'short') return flash('Words need at least 3 letters')
    if (verdict.kind === 'unknown') return flash('Not in the word list')
    if (verdict.kind === 'repeat') {
      setPicked([])
      return flash('Already found')
    }
    setPicked([])
    if (verdict.kind === 'win') {
      setWinner(word)
      hint.reset()
      return
    }
    setFound((f) => [...f, word])
    flash(word.length === 5 ? 'Great find!' : 'Nice!', false)
    // flash is recreated each render; the rest is what submit depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, word, target, found, hint])

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea')) return
      if (e.key === 'Enter') submit()
      else if (e.key === 'Backspace' || e.key === 'Delete') backspace()
      else if (e.key === 'Escape') clear()
      else if (e.key === ' ') {
        e.preventDefault()
        shuffle()
      } else if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key.toLowerCase())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [submit, backspace, clear, shuffle, typeLetter])

  /**
   * First checks what is on the line: if the letters picked so far cannot be
   * the start of the hidden word, say which one breaks it. Otherwise give away
   * the next letter of the word.
   */
  const giveHint = () => {
    if (finished || !hint.ready) return

    const wrongAt = [...word].findIndex((ch, i) => ch !== target[i])
    if (wrongAt !== -1) {
      hint.show({
        text: `Letter ${wrongAt + 1} (${word[wrongAt].toUpperCase()}) is not where the hidden word has it.`,
        tone: 'bad',
        cells: [wrongAt],
      })
      return
    }

    const next = Math.max(revealed, word.length)
    if (word.length === LENGTH) {
      hint.show({ text: 'That is the word. Press Enter!', tone: 'good' })
      return
    }
    if (next >= MAX_HINTS) {
      hint.show({
        text: word
          ? 'Everything you have so far is right. One letter to go!'
          : `That is every hint. The word starts ${target.slice(0, MAX_HINTS).toUpperCase()}…`,
        tone: 'good',
      })
      return
    }

    setRevealed(next + 1)
    hint.show({
      text: word
        ? `So far so good. Letter ${next + 1} is ${target[next].toUpperCase()}.`
        : `Letter ${next + 1} of the word is ${target[next].toUpperCase()}.`,
      tone: word ? 'good' : 'hint',
      cells: [next],
    })
  }

  const giveUp = () => {
    if (finished) return
    if (!confirmGiveUp) {
      setConfirmGiveUp(true)
      setTimeout(() => setConfirmGiveUp(false), 3000)
      return
    }
    setPicked([])
    hint.reset()
    setGaveUp(true)
  }

  // After the round the answer sits in the slots; during it they show what is
  // being spelled, with hint letters ghosted into any empty slot.
  const showAnswer = finished && (winner || gaveUp || solved)
  const shownWord = winner ?? target
  const lost = gaveUp || outcome === 'lost'

  return (
    <>
      <div className="board-wrap">
        <div className={`wend-answer ${shaking ? 'shake' : ''}`} aria-live="polite">
          {Array.from({ length: LENGTH }, (_, i) => {
            const typed = word[i]
            const ghost = i < revealed ? target[i] : null
            const letter = showAnswer ? shownWord[i] : typed ?? ghost ?? ''
            const state = showAnswer ? (lost ? 'revealed' : 'filled solved') : typed ? 'filled' : ghost ? 'revealed' : ''
            return (
              <div key={i} className={`wend-slot ${state} ${flagClass(hint.flagged, i)}`}>
                {letter}
              </div>
            )
          })}
        </div>

        <div className="wend-rack">
          {order.map((tile) => (
            <button
              key={tile}
              className={`wend-letter ${picked.includes(tile) ? 'used' : ''}`}
              onClick={() => pick(tile)}
              disabled={finished || picked.includes(tile)}
              aria-label={`Letter ${rack[tile].toUpperCase()}`}
            >
              {rack[tile]}
            </button>
          ))}
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}

      {hint.message && (
        <div className={`banner ${hint.message.tone === 'bad' ? 'bad' : hint.message.tone === 'good' ? 'good' : ''}`}>
          <span aria-hidden="true">{hint.message.tone === 'bad' ? '⚠️' : '💡'}</span>
          <span>{hint.message.text}</span>
        </div>
      )}

      {!finished && (
        <>
          <div className="toolbar">
            <button className="btn primary" onClick={submit} disabled={word.length < 3}>
              <span className="glyph" aria-hidden="true">↵</span>
              Enter
            </button>
            <button className="btn" onClick={backspace} disabled={!word}>
              <span className="glyph" aria-hidden="true">⌫</span>
              Delete
            </button>
            <button className="btn" onClick={shuffle}>
              <span className="glyph" aria-hidden="true">🔀</span>
              Shuffle
            </button>
          </div>
          <div className="toolbar">
            <button className="btn" onClick={giveHint} disabled={!hint.ready}>
              <span className="glyph" aria-hidden="true">💡</span>
              {hintLabel(hint.cooling)}
            </button>
            <button className="btn" onClick={clear} disabled={!word}>
              <span className="glyph" aria-hidden="true">✕</span>
              Clear
            </button>
            <button className={`btn ${confirmGiveUp ? 'danger' : ''}`} onClick={giveUp}>
              <span className="glyph" aria-hidden="true">🏳️</span>
              {confirmGiveUp ? 'Sure?' : 'Give up'}
            </button>
          </div>
        </>
      )}

      {showAnswer && (
        <div className="notice" style={{ marginTop: 12, textAlign: 'center' }}>
          {lost ? (
            <>
              The word was <strong style={{ color: 'var(--text)' }}>{target.toUpperCase()}</strong>.
            </>
          ) : (
            <>
              Found <strong style={{ color: 'var(--text)' }}>{shownWord.toUpperCase()}</strong>
              {revealed ? ` with ${revealed} hint${revealed === 1 ? '' : 's'}` : ' without a hint'}.
            </>
          )}
        </div>
      )}

      <div className="found-head">
        <span>Bonus words</span>
        <span className="muted">
          {found.length} of {puzzle.bonusTotal ?? '?'}
        </span>
      </div>
      <div className="found-list">
        {found.length === 0 && <span className="muted small">Any real word of 3+ letters counts.</span>}
        {found.map((w) => (
          <span key={w} className="found-word">
            {w}
          </span>
        ))}
      </div>

      <div className="rules">
        <strong style={{ color: 'var(--text)' }}>How to play</strong>
        <ul>
          <li>Tap letters (or type them) to spell a word, then press Enter.</li>
          <li>Find the hidden six-letter word that uses every letter to win.</li>
          <li>Shorter words you spot along the way are collected as bonus words.</li>
          <li>Hint checks the letters you have placed, or reveals the next letter of the word.</li>
        </ul>
      </div>
    </>
  )
}
