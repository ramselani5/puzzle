// Seeded pseudo-random number generator.
//
// Every puzzle generator in this project takes an rng rather than calling
// Math.random, so a given seed always produces the same puzzle. That is what
// lets the daily puzzle be identical for everyone and lets a bad puzzle be
// reproduced from its seed alone.

export function hashSeed(str) {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return (h ^ (h >>> 16)) >>> 0
}

export function makeRng(seed) {
  let a = typeof seed === 'string' ? hashSeed(seed) : seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  next.int = (maxExclusive) => Math.floor(next() * maxExclusive)
  next.range = (min, maxInclusive) => min + Math.floor(next() * (maxInclusive - min + 1))
  next.pick = (arr) => arr[Math.floor(next() * arr.length)]
  next.shuffle = (arr) => {
    const out = arr.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  next.chance = (p) => next() < p

  return next
}
