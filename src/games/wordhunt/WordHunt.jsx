import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  LENGTH,
  MAX_GUESSES,
  scoreGuess,
  isValidGuess,
  hardModeViolation,
  keyboardState,
  shareGrid,
  revealAnswer,
} from './logic.js'
import { Tool, Rules } from '../../components/BoardParts.jsx'
import Icon from '../../components/Icon.jsx'
import { getSettings, setSetting } from '../../lib/storage.js'

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

export default function WordHunt({ puzzle, solved, outcome, savedState, onPersist, onWin, onLose }) {
  const answer = useMemo(() => revealAnswer(puzzle), [puzzle])
  const [guesses, setGuesses] = useState(() => savedState?.guesses ?? [])
  const [current, setCurrent] = useState('')
  const [message, setMessage] = useState(null)
  const [shaking, setShaking] = useState(false)
  const [hardMode, setHardMode] = useState(() => getSettings().hardMode)

  const keys = useMemo(() => keyboardState(guesses, answer), [guesses, answer])
  const won = guesses.includes(answer)
  const finished = won || guesses.length >= MAX_GUESSES

  useEffect(() => {
    onPersist?.({ guesses })
  }, [guesses, onPersist])

  useEffect(() => {
    if (solved || !finished) return
    const grid = shareGrid(guesses, answer)
    if (won) onWin({ share: grid, mistakes: guesses.length - 1 })
    else onLose({ share: grid, mistakes: guesses.length })
  }, [finished, won, solved, guesses, answer, onWin, onLose])

  const flash = (text) => {
    setMessage(text)
    setShaking(true)
    setTimeout(() => setShaking(false), 450)
    setTimeout(() => setMessage((m) => (m === text ? null : m)), 1800)
  }

  const submit = useCallback(() => {
    if (finished || solved) return
    if (current.length < LENGTH) return flash('Not enough letters')
    if (!isValidGuess(current)) return flash('Not in word list')

    if (hardMode) {
      const violation = hardModeViolation(current, guesses, answer)
      if (violation) return flash(violation)
    }

    setGuesses((g) => [...g, current])
    setCurrent('')
  }, [current, finished, solved, hardMode, guesses, answer])

  const type = useCallback(
    (letter) => {
      if (finished || solved) return
      setCurrent((c) => (c.length < LENGTH ? c + letter : c))
    },
    [finished, solved],
  )

  const backspace = useCallback(() => setCurrent((c) => c.slice(0, -1)), [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.scrim')) return
      if (e.key === 'Enter') {
        // Otherwise Enter would also press whichever on-screen key was
        // clicked last, typing a stray letter.
        e.preventDefault()
        submit()
      }
      else if (e.key === 'Backspace') backspace()
      else if (/^[a-zA-Z]$/.test(e.key)) type(e.key.toLowerCase())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [submit, backspace, type])

  const toggleHardMode = () => {
    if (guesses.length) return flash('Hard mode can only change before your first guess')
    const next = !hardMode
    setHardMode(next)
    setSetting('hardMode', next)
  }

  // Six rows: the guesses made, the row being typed, then blanks.
  const rows = Array.from({ length: MAX_GUESSES }, (_, i) => {
    if (i < guesses.length) return { word: guesses[i], marks: scoreGuess(guesses[i], answer) }
    if (i === guesses.length && !finished) return { word: current.padEnd(LENGTH), marks: null, active: true }
    return { word: ' '.repeat(LENGTH), marks: null }
  })

  return (
    <>
      <div className="board-wrap">
        <div className="word-grid">
          {rows.map((row, r) => (
            <div key={r} className={`word-row ${row.active && shaking ? 'shake' : ''}`}>
              {Array.from({ length: LENGTH }, (_, c) => {
                const letter = row.word[c] ?? ' '
                const mark = row.marks?.[c]
                return (
                  <div
                    key={c}
                    className={`word-tile ${mark ?? ''} ${letter.trim() && !mark ? 'filled' : ''}`}
                    style={{ transitionDelay: mark ? `${c * 90}ms` : '0ms' }}
                  >
                    {letter.trim().toUpperCase()}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {message && <div className="toast">{message}</div>}

      {(solved || finished) && !won && (
        <div className="notice" style={{ marginTop: 12, textAlign: 'center' }}>
          The word was <strong style={{ color: 'var(--text)' }}>{answer.toUpperCase()}</strong>
        </div>
      )}

      <div className="keyboard">
        {ROWS.map((row, i) => (
          <div key={i} className="key-row">
            {i === 2 && (
              <button className="key-util" onClick={submit} disabled={finished || solved}>
                Enter
              </button>
            )}
            {[...row].map((letter) => (
              <button
                key={letter}
                className={`key-letter ${keys[letter] ?? ''}`}
                onClick={() => type(letter)}
                disabled={finished || solved}
              >
                {letter}
              </button>
            ))}
            {i === 2 && (
              <button className="key-util" onClick={backspace} disabled={finished || solved} aria-label="Backspace">
                <Icon name="erase" />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="toolbar">
        <Tool icon={hardMode ? 'check' : 'cross'} on={hardMode} onClick={toggleHardMode}>Hard mode {hardMode ? 'on' : 'off'}</Tool>
      </div>

      <Rules>
        <li>Guess the five-letter word in six tries.</li>
        <li>Green: right letter, right place. Yellow: right letter, wrong place.</li>
        <li>Hard mode makes you reuse every hint you have uncovered.</li>
      </Rules>
    </>
  )
}
