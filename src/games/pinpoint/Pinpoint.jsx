import { useEffect, useState } from 'react'
import { MAX_CLUES, matches, scoreFor, shareGrid } from './logic.js'

export default function Pinpoint({ puzzle, solved, savedState, onPersist, onWin, onLose }) {
  const [revealed, setRevealed] = useState(() => savedState?.revealed ?? 1)
  const [wrong, setWrong] = useState(() => savedState?.wrong ?? [])
  const [guess, setGuess] = useState('')
  const [won, setWon] = useState(false)
  const [showOptions, setShowOptions] = useState(false)

  const finished = won || wrong.length >= MAX_CLUES

  useEffect(() => {
    onPersist?.({ revealed, wrong })
  }, [revealed, wrong, onPersist])

  useEffect(() => {
    if (solved || !finished) return
    const used = won ? revealed : MAX_CLUES
    const grid = shareGrid(used, won)
    if (won) onWin({ share: grid, mistakes: wrong.length })
    else onLose({ share: grid, mistakes: wrong.length })
  }, [finished, won, solved, revealed, wrong, onWin, onLose])

  const attempt = (text) => {
    if (finished || solved || !text.trim()) return

    if (matches(text, { c: puzzle.category, a: puzzle.accept })) {
      setWon(true)
      return
    }

    setWrong((w) => [...w, text.trim()])
    // A wrong guess costs you the next clue, which is the whole tension of the
    // game: guess early for the points, or wait and be sure.
    setRevealed((n) => Math.min(MAX_CLUES, n + 1))
    setGuess('')
  }

  return (
    <>
      <div className="clue-list">
        {puzzle.clues.map((clue, i) => (
          <div key={i} className={`clue ${i < revealed || finished || solved ? '' : 'pending'}`}>
            {i < revealed || finished || solved ? clue : 'hidden'}
          </div>
        ))}
      </div>

      {!finished && !solved && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              attempt(guess)
            }}
          >
            <input
              className="field"
              value={guess}
              placeholder="What links these?"
              autoComplete="off"
              onChange={(e) => setGuess(e.target.value)}
            />
            <div className="toolbar">
              <button className="btn primary" type="submit" disabled={!guess.trim()}>
                Guess
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setWrong((w) => [...w, '(skipped)'])
                  setRevealed((n) => Math.min(MAX_CLUES, n + 1))
                }}
                disabled={revealed >= MAX_CLUES}
              >
                Skip a clue
              </button>
              <button className="btn ghost" type="button" onClick={() => setShowOptions((s) => !s)}>
                {showOptions ? 'Hide choices' : 'Stuck?'}
              </button>
            </div>
          </form>

          {showOptions && (
            <div className="option-grid">
              <p className="muted small" style={{ margin: 0 }}>
                One of these is right — picking still costs a guess.
              </p>
              {puzzle.options.map((option) => (
                <button key={option} className="option" onClick={() => attempt(option)}>
                  {option}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {wrong.length > 0 && (
        <div className="guess-log">
          {wrong.map((w, i) => (
            <div key={i} className="wrong">
              {w}
            </div>
          ))}
        </div>
      )}

      {(finished || solved) && (
        <div className="notice" style={{ marginTop: 14, textAlign: 'center' }}>
          {won ? (
            <>
              <strong style={{ color: 'var(--text)' }}>{puzzle.category}</strong> — found with {revealed} of{' '}
              {MAX_CLUES} clues, {scoreFor(revealed)} points.
            </>
          ) : (
            <>
              It was <strong style={{ color: 'var(--text)' }}>{puzzle.category}</strong>.
            </>
          )}
        </div>
      )}

      <div className="rules">
        <strong style={{ color: 'var(--text)' }}>How to play</strong>
        <ul>
          <li>All five words belong to one category. Name it.</li>
          <li>Each wrong guess reveals another clue, and the clues get easier.</li>
          <li>Guessing from fewer clues scores more — five points for a first-clue win.</li>
        </ul>
      </div>
    </>
  )
}
