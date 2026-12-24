// Today's date key, kept current. A page left open past the reset, or a phone
// woken the next morning, moves on to the new day's puzzles by itself.

import { useEffect, useState } from 'react'
import { todayKey } from './date.js'

export function useToday() {
  const [date, setDate] = useState(() => todayKey())

  useEffect(() => {
    const check = () => setDate(todayKey())
    const id = setInterval(check, 1000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  return date
}
