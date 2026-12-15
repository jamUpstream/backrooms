import { expect, it } from 'vitest'
import { room } from '../src/gen/room'
import { M, type Level } from '../src/gen/types'
import { district, duct, link, mouth } from '../src/gen/routes'
import { contactMask, RES } from '../src/render/contact'
import { Player, resolve } from '../src/player/player'

it('recesses both ends of every sampled duct behind a finished wall with a clear crawl path', () => {
  const kinds = new Set<number>()
  const levels = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const { x, z } = district(seed, -2, 1)
    for (let id = 0; id < 11; id++) {
      const l = link(seed, x, z, id as Level)
      if (l?.kind !== 'vent') continue
      const r = room(seed, x, z, l.level)
      const end = mouth(l)
      const front = end.z + 0.73 * l.side
      levels.add(l.level)
      kinds.add(Math.sign(end.x - l.x))
      const threshold = r.solids.find((b) => b.duct)!
      expect(threshold.z).toBeCloseTo(front)
      expect(threshold.x).toBeCloseTo(end.x)
      expect(threshold.w).toBeLessThan(1)
      expect(
        r.boxes.some(
          (b) =>
            b.x === end.x &&
            Math.abs(b.z - front) < 0.001 &&
            b.h > 1 &&
            b.m !== M.Metal &&
            b.y - b.h / 2 > 1,
        ),
      ).toBe(true)
      // Check every 5 cm through the throat, bends and into the room.
      const path = [{ x: l.x, z: l.z }, ...duct(l), { x: end.x, z: front + l.side * 0.44 }]
      for (let k = 1; k < path.length; k++) {
        const a = path[k - 1],
          b = path[k]
        for (let j = 0; j <= 27; j++) {
          const p = { x: a.x + ((b.x - a.x) * j) / 27, z: a.z + ((b.z - a.z) * j) / 27 }
          if (r.solids.some((s) => !s.duct && !s.gate && resolve({ ...p }, s)))
            throw Error('Obstructed mouth ' + JSON.stringify({ l, p }))
        }
      }
    }
  }
  expect(kinds.size).toBe(3)
  expect(levels.size).toBe(11)
})
it('retains the original example routes', () => {
  const seeds = [48, 50, 8, 4, 24, 31, 86]
  expect(
    seeds.map((s) => {
      const l = link(s, 0, -5, 0)!
      return [l.kind, l.to]
    }),
  ).toEqual([
    ['ladder', 3],
    ['vent', 4],
    ['stairs', 6],
    ['lift', 4],
    ['door', 7],
    ['drop', 5],
    ['wall', 7],
  ])
})
it('generates matching masks for a caster across a room boundary and releases its distant shadow', () => {
  const a = room(44, 0, 0),
    b = room(44, 1, 0)
  a.boxes = [{ x: 12, y: 0.5, z: 6, w: 0.22, d: 1, h: 1, m: M.Concrete, color: 0, a: 0 }]
  b.boxes = []
  const left = contactMask(a, [a, b]),
    right = contactMask(b, [a, b])
  const mid = (RES * RES) / 2
  expect(left[mid + RES - 1]).toBe(255)
  expect(left[mid + RES - 1]).toBe(right[mid])
  expect(right[mid + 6]).toBe(0)
})
it('keeps breathing and footfall offsets out of comfort mode and off the body', () => {
  const a = new Player(),
    b = new Player()
  for (const p of [a, b]) p.keys.add('KeyW')
  for (let j = 0; j < 72; j++) {
    a.update(1 / 60, [], () => true, true)
    b.update(1 / 60, [], () => true, false)
  }
  expect(a.z).toBe(b.z)
  expect(b.eye).toBe(1.7)
  expect(b.roll).toBe(0)
  expect(a.eye).not.toBe(b.eye)
  expect(a.cameraX).not.toBe(b.cameraX)
})
it('uses repeatable flux and temperature with unpowered panels staying off', () => {
  const lamps = room(2417).lamps
  expect(lamps).toEqual(room(2417).lamps)
  expect(lamps.length).toBeGreaterThan(0)
  for (const l of lamps) {
    expect(l.lumens).toBe(Math.round(l.power * 2550))
    expect(Math.abs(l.kelvin! - 4050)).toBeLessThanOrEqual(120)
  }
})
