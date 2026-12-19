import { useState } from 'react'
import { getTheme, setTheme, THEMES } from '../lib/theme.js'

const LABEL = { system: 'System', light: 'Light', dark: 'Dark' }

/** Light / dark / follow-the-device, remembered across visits. */
export default function ThemeToggle() {
  const [theme, setLocal] = useState(getTheme)

  return (
    <div className="segmented" role="group" aria-label="Colour theme">
      {THEMES.map((option) => (
        <button
          key={option}
          aria-pressed={theme === option}
          onClick={() => setLocal(setTheme(option))}
        >
          {LABEL[option]}
        </button>
      ))}
    </div>
  )
}
