// A hash router in thirty lines. Hash routing means the site works on any
// static host with no rewrite rules, and deep links survive a hard refresh.

import { useEffect, useState } from 'react'

export function parseHash(hash) {
  const raw = (hash || '').replace(/^#\/?/, '')
  const [pathPart, queryPart] = raw.split('?')
  const segments = pathPart.split('/').filter(Boolean)
  const query = Object.fromEntries(new URLSearchParams(queryPart || ''))

  if (segments[0] === 'g' && segments[1]) {
    return { name: 'game', gameId: segments[1], mode: segments[2] === 'practice' ? 'practice' : 'daily', query }
  }
  return { name: 'home', query }
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}

export function navigate(to) {
  window.location.hash = to
}

export function goHome() {
  navigate('/')
}
