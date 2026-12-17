import { useState } from 'react'
import Modal from './Modal.jsx'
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
    <Modal
      title="What should we call you?"
      subtitle={reason ?? 'This is the name your friends see on the leaderboard. You can change it any time.'}
      onClose={onClose}
      labelledBy="name-title"
      footer={
        <button className="btn wide primary" onClick={save} disabled={!value.trim()}>
          Save
        </button>
      }
    >
      <input
        className="field"
        style={{ marginTop: 14 }}
        value={value}
        autoFocus
        maxLength={20}
        enterKeyHint="done"
        placeholder="e.g. Devam"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && save()}
      />
      {!isConfigured && (
        <p className="notice" style={{ marginTop: 12 }}>
          The shared leaderboard is not configured for this site, so scores stay on this device.
        </p>
      )}
    </Modal>
  )
}
