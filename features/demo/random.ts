export type SeededRandom = {
  next: () => number
  integer: (minimum: number, maximum: number) => number
  chance: (probability: number) => boolean
}

export function createSeededRandom(seed: string): SeededRandom {
  let state = 2166136261

  for (const character of seed) {
    state ^= character.charCodeAt(0)
    state = Math.imul(state, 16777619)
  }

  const next = () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }

  return {
    next,
    integer: (minimum, maximum) =>
      Math.floor(next() * (maximum - minimum + 1)) + minimum,
    chance: (probability) => next() < probability,
  }
}
