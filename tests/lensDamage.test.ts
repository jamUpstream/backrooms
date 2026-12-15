import { it, expect } from 'vitest'
import { lensDamage } from '../src/player/lensDamage'

it('starts clear and spreads to another corner for each of the first four fatal falls', () => {
  for (let n = 0; n <= 4; n++) {
    const levels = lensDamage(n)
    expect(levels.filter((x) => x > 0)).toHaveLength(n)
    expect(levels.every((x, i) => x >= lensDamage(n - 1)[i])).toBe(true)
  }
})
it('deepens existing fractures up to a bounded maximum and resets on a new run', () => {
  const worst = lensDamage(1000)
  expect(lensDamage(5)[3]).toBeGreaterThan(lensDamage(4)[3])
  expect(worst).toEqual([1, 1, 1, 1])
  expect(lensDamage(0)).toEqual([0, 0, 0, 0])
})
