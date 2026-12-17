import { useState } from 'react'
import { setPlayerName } from '../lib/storage.js'
import { isConfigured } from '../lib/supabase.js'

/**
 * The only "account" in the app: a display name, stored locally, attached to
 * leaderboard rows. No passwords, no email, nothing to forget.
 */
export default function NamePrompt({ initial = '', onSave, onClose, reason }) {
  const [value, setValue] = useState(initial)

  const save = () => {
    const clean = value.trim().slice(0, 20)
    if (!clean) return
    setPlayerName(clean)
    onSave?.(clean)
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>What should we call you?</h3>
        <p className="muted small">
          {reason ?? 'This is the name your friends see on the leaderboard. You can change it any time.'}
        </p>
        <input
          className="field"
          value={value}
          autoFocus
          maxLength={20}
          placeholder="e.g. Devam"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
        {!isConfigured && (
          <p className="notice" style={{ marginTop: 12 }}>
            The shared leaderboard is not configured yet, so scores stay on this device for now.
          </p>
        )}
        <div className="row" style={{ marginTop: 16, justifyContent: 'flex-end' }}>
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={save} disabled={!value.trim()}>
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
