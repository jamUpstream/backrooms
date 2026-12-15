import { it, expect } from 'vitest'
import { Breath, footfall, footSurfaces, contact } from '../src/audio/foley'
import { M, random } from '../src/gen/types'
import { room } from '../src/gen/room'
import { passageAt } from '../src/gen/routes'
import { Disturbance, mark } from '../src/entities/disturbance'
import { Entity } from '../src/entities/encounters'

it('generates a single open wooden leaf with a handle on each face across a connected pair', () => {
  let doors = 0
  for (let seed = 1; seed <= 25; seed++) {
    for (let x = -10; x <= 10; x++)
      for (let z = -10; z <= 10; z++) {
        const l = passageAt(seed, x, z, 0)
        if (l?.kind !== 'door') continue
        const a = room(seed, x, z, 0),
          b = room(seed, x, z, l.to)
        const boxes = [...a.boxes, ...b.boxes]
        const doorsHere = boxes.filter((p) => p.m === M.Wood && p.h > 2 && p.w < 0.1 && p.d > 1.3)
        expect(doorsHere).toHaveLength(1)
        const leaf = doorsHere[0]
        expect(leaf.z - leaf.d / 2).toBeGreaterThan(l.z)
        const knobs = boxes.filter(
          (p) => p.sphere && Math.abs(p.y - 1.03) < 0.001 && Math.abs(p.x - leaf.x) < 0.12,
        )
        expect(knobs).toHaveLength(2)
        expect(knobs[0].z).toBe(knobs[1].z)
        expect((knobs[0].x - leaf.x) * (knobs[1].x - leaf.x)).toBeLessThan(0)
        doors++
      }
  }
  expect(doors).toBeGreaterThan(15)
})
it('uses the highest tread or covering underfoot, water depth and duct floor', () => {
  const floor = footSurfaces(room(2417).boxes)
  expect(contact(floor, 6, 6, 0, 0, false)).toBe(M.Carpet)
  floor.push({ x: 6, z: 6, y: 0.02, a: Math.PI / 2, w: 0.21, d: 1, m: M.Wood })
  expect(contact(floor, 6.31, 6, 0, 0, false)).toBe(M.Wood)
  expect(contact(floor, 6, 6.31, 0, 0, false)).toBe(M.Carpet)
  expect(contact(floor, 6, 6, 0, 0.8, false)).toBe(M.Water)
  expect(contact(floor, 6, 6, 0, 0.8, true)).toBe(M.Metal)
  expect(contact([{ ...floor[0], m: M.Water }], 6, 6, 0, 0, false)).toBe(M.Tile)
})
it('varies seeded footfall layers by surface, force and consecutive steps', () => {
  const surfaces = [M.Carpet, M.Concrete, M.Wood, M.Asphalt, M.Tile, M.Metal, M.Water, M.Paper]
  const patterns = surfaces.map((m) => footfall(m, random(19), 1))
  expect(new Set(patterns.map((p) => JSON.stringify(p))).size).toBe(surfaces.length)
  for (const [i, m] of surfaces.entries()) {
    const rng = random(19)
    expect(footfall(m, rng, 1)).toEqual(patterns[i])
    expect(footfall(m, rng, 1)).not.toEqual(patterns[i])
    expect(footfall(m, random(19), 0.32)[0][2]).toBeLessThan(patterns[i][0][2])
  }
})
it('pants when running and eases back to quiet breathing at rest', () => {
  const b = new Breath()
  function measure(run: boolean) {
    let peak = 0,
      cycles = 0
    for (let i = 0; i < 480; i++) {
      const before = b.phase
      const a = b.tick(1 / 60, 1, run)
      if (b.phase < before) cycles++
      peak = Math.max(peak, a.gain)
    }
    return { cycles, peak }
  }
  const idle = measure(false),
    sprint = measure(true)
  expect(idle.peak).toBeGreaterThan(0.02)
  expect(sprint.peak).toBeGreaterThan(idle.peak * 4)
  expect(sprint.cycles).toBeGreaterThan(idle.cycles * 2)
  measure(false)
  expect(measure(false).peak).toBeLessThan(0.04)
})
const p = Object.freeze({ x: 6, z: 6 })
function primed() {
  const d = new Disturbance()
  for (let j = 0; j < 1800; j++) d.update(1 / 60, p, [], 1, true, true, true)
  return d
}
it('cues a single harmless scare with a quiet lead and a long cooldown', () => {
  const d = primed()
  const key = mark(412, 0, 0, p)
  expect(mark(412, 0, 0, { x: 10, z: 9 })).toBe(key)
  let hits = 0,
    frames = 0
  for (let j = 0; j < 600; j++) {
    if (d.update(1 / 60, p, [], j < 90 ? 6 : 12, true, true, true)) hits++
    if (j < 18) expect(d.hush).toBe(true)
    if (d.image > 0) frames++
  }
  expect(frames).toBeGreaterThan(15)
  expect(frames).toBeLessThan(26)
  expect(hits).toBe(1)
  expect(d.image).toBe(0)
})
it('separates lens effects from scares and cancels a queued hit when danger appears', () => {
  const d = primed(),
    w = new Entity('watcher', { x: 6, z: 3 }, 29)
  w.observed = true
  d.update(0.02, p, [], 6, true, true, true)
  expect(d.hush).toBe(true)
  d.update(0.02, p, [w], 6, true, true, true)
  expect(d.hush).toBe(false)
  expect(d.bend).toBeGreaterThan(0)
  d.update(0.02, p, [w], 6, true, true, false)
  expect(d.bend).toBe(0)
  const off = primed()
  for (let i = 0; i < 90; i++) {
    off.update(0.02, p, [], 12, true, false, true)
    expect(off.image).toBe(0)
    expect(off.hush).toBe(false)
  }
})
