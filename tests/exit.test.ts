import { it, expect } from 'vitest'
import { rareExit, exitReturn } from '../src/gen/exit'
import { SPAWN } from '../src/gen/types'
import { room } from '../src/gen/room'
import { distance, Navigation } from '../src/ai/navigation'
import { Glimpse, length } from '../src/sequences/glimpse'

it('selects a single stable distant wall in a minority of 1000 worlds', () => {
  let count = 0
  for (let seed = 0; seed < 1000; seed++) {
    const d = rareExit(seed)
    expect(rareExit(seed)).toEqual(d)
    if (!d) continue
    count++
    const cell = room(seed, d.i, d.j)
    const n = new Navigation({
      seed,
      level: 0,
      storey: 0,
      tiles: new Map([[d.i + ',' + d.j, cell]]),
    })
    n.sync()
    expect(n.clear({ x: d.i * 12 + 6, z: d.j * 12 + 0.84 }, { x: d.x, z: d.z + 0.74 }, 0.28)).toBe(
      true,
    )
    expect(n.clear({ x: d.x, z: d.z + 2.1 }, { x: d.x, z: d.z + 0.74 }, 0.65)).toBe(true)
    expect(distance(d, exitReturn(seed, d))).toBeGreaterThan(100)
    expect(distance(d, SPAWN)).toBeGreaterThanOrEqual(150)
  }
  expect(count).toBe(59)
  expect(count).toBeGreaterThan(30)
  expect(count).toBeLessThan(150)
})
it('reaches the debug door, clears the frame and wakes on lit ground', () => {
  for (let seed = 0; seed < 100; seed++) {
    const d = rareExit(seed, true)!
    expect(d).toBeDefined()
    const nav = (i: number, j: number) => {
      const n = new Navigation({
        seed,
        level: 0,
        storey: 0,
        tiles: new Map([[i + ',' + j, room(seed, i, j)]]),
      })
      n.sync()
      return n
    }
    const n = nav(d.i, d.j)
    const approach = { x: d.x, z: d.z + 2.1 }
    expect(n.clear(approach, { x: d.x, z: d.z + 0.74 }, 0.65)).toBe(true)
    expect(n.clear({ x: d.i * 12 + 6, z: d.j * 12 + 0.84 }, { x: d.x, z: d.z + 0.74 }, 0.28)).toBe(
      true,
    )
    const r = exitReturn(seed, d)
    expect(distance(d, r)).toBeGreaterThan(100)
    const back = nav(Math.floor(r.x / 12), Math.floor(r.z / 12))
    expect(back.light(r)).toBeGreaterThan(0.04)
    expect(back.clear(r, r, 0.84)).toBe(true)
    const g = new Glimpse(
      d,
      { ...approach, x: d.x + 0.46, y: 1.12, yaw: 0.4, pitch: 0.2, roll: 0.02 },
      seed,
    )
    for (let frame = 0; frame <= length * 60; frame++) {
      const { pose: p, open } = g.sample(frame / 60)
      if (
        p.y < 1.1 ||
        p.y > 1.8 ||
        (p.z < d.z + 1.16 && (open < 0.92 || Math.abs(p.x - d.x) > 0.08))
      )
        throw Error('eye outside walk envelope')
    }
  }
})
it('accepts hold to skip throughout the walk, look up and fade', () => {
  const d = rareExit(2417, true)!
  for (let t = 0; t < length; t += 0.1) {
    const g = new Glimpse(d, { ...d, y: 1.7, yaw: 0, pitch: 0, roll: 0 }, 2417)
    g.time = t
    for (let i = 0; i < 37; i++) g.advance(1 / 60, true)
    expect(g.time).toBe(length)
  }
})
