// Theme: light, dark, or follow the device.
//
// The choice is written to data-theme on <html>, which the stylesheet reads.
// "system" removes the attribute entirely so the prefers-color-scheme media
// query takes over again, which is why an explicit choice must win over that
// query in CSS — see index.css.

const KEY = 'ds:theme'
export const THEMES = ['system', 'light', 'dark']

export function getTheme() {
  try {
    const stored = localStorage.getItem(KEY)
    return THEMES.includes(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

/** The theme actually showing right now, with "system" resolved. */
export function resolvedTheme(theme = getTheme()) {
  if (theme !== 'system') return theme
  const dark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
  return dark ? 'dark' : 'light'
}

export function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)

  // Keep the mobile browser chrome in step with the page.
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', resolvedTheme(theme) === 'dark' ? '#0b1220' : '#f4f6fb')
}

export function setTheme(theme) {
  const next = THEMES.includes(theme) ? theme : 'system'
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* ignore */
  }
  applyTheme(next)
  return next
}

/** Called once at startup, before React paints, to avoid a flash of the wrong theme. */
export function initTheme() {
  applyTheme(getTheme())
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (getTheme() === 'system') applyTheme('system')
  })
}
