import { useState } from 'react'
import { getTheme, setTheme, THEMES } from '../lib/theme.js'

const LABEL = {
  system: { glyph: '🖥', text: 'System' },
  light: { glyph: '☀️', text: 'Light' },
  dark: { glyph: '🌙', text: 'Dark' },
}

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
          <span aria-hidden="true">{LABEL[option].glyph}</span>
          {LABEL[option].text}
        </button>
      ))}
    </div>
  )
}
