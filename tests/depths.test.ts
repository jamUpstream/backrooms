import { it, expect } from 'vitest'
import { room } from '../src/gen/room'
import { wingLocation } from '../src/gen/routes'
import { SPAWN } from '../src/gen/types'
import { distance, point } from '../src/ai/navigation'
import { surfacePoint, advanceClimb, occupied, planClimb } from '../src/ai/climb'
import { Player } from '../src/player/player'
import { Encounters, Entity, type Observer } from '../src/entities/encounters'
import { spawnTest } from '../src/entities/testing'
import { buildFor } from '../src/entities/scale'

function arena() {
  const tiles = new Map([['0,0', room(2417)]])
  const ai = new Encounters({ seed: 2417, level: 0, storey: 0, tiles })
  ai.nav.sync()
  ai.nextVisitor = ai.nextWitness = ai.nextThreat = Infinity
  const p: Observer = {
    ...SPAWN,
    yaw: 0,
    pitch: 0,
    eye: 1.7,
    half: 1,
    torch: false,
    step: false,
    sprint: false,
    crouch: false,
    hidden: false,
    click: false,
  }
  return { ai, p }
}

it('keeps the pit field deterministic, outside spawn and traversable down the centre', () => {
  for (let seed = 0; seed < 100; seed++) {
    const q = wingLocation(seed, 'pitfield')!
    const i = Math.floor(q.x / 12),
      j = Math.floor(q.z / 12)
    const r = room(seed, i, j)
    const wells = r.solids.filter((b) => b.fatal || b.plunge)
    expect(wells).toHaveLength(16)
    expect(wells.filter((b) => b.fatal)).toHaveLength(12)
    expect(wells.filter((b) => b.plunge)).toHaveLength(4)
    expect(room(seed, i, j).solids.filter((b) => b.fatal || b.plunge)).toEqual(wells)
    for (const h of wells) {
      expect(distance(SPAWN, h)).toBeGreaterThan(50)
      expect(Math.abs(q.x - h.x) - h.w / 2).toBeGreaterThan(0.28)
      expect(r.cuts.some((c) => c.x === h.x && c.z === h.z && !c.ceiling)).toBe(true)
    }
  }
})
it('turns the view without reversing movement and resets on release', () => {
  const p = new Player()
  p.keys.add('MouseRight')
  p.keys.add('KeyW')
  for (let i = 0; i < 30; i++) {
    p.advanceGlance(1 / 60)
    p.update(1 / 60, [], () => true, false)
  }
  expect(p.yaw).toBe(0)
  expect(p.z).toBeLessThan(SPAWN.z)
  expect(p.rearAngle).toBeCloseTo(-Math.PI)
  p.keys.delete('MouseRight')
  p.advanceGlance(0.32)
  expect(Math.abs(p.rearAngle)).toBe(0)
  p.keys.add('KeyR')
  p.advanceGlance(0.32)
  expect(p.rearAngle).toBeCloseTo(-Math.PI)
  p.releaseInput()
  expect(Math.abs(p.rearAngle)).toBe(0)
})
it('places a test pair in view together with a gap between bodies', () => {
  const { ai, p } = arena()
  expect(spawnTest(ai, p, 'listener', 9, true, 1, false, true)).toBeDefined()
  expect(ai.list).toHaveLength(2)
  const [a, b] = ai.list
  expect(distance(a, b)).toBeGreaterThan(a.form.radius + b.form.radius)
  for (const e of ai.list) {
    expect(e.z).toBeLessThan(p.z)
    expect(ai.nav.clear(e, e, e.form.radius)).toBe(true)
  }
})
it('resolves an exact overlap without pushing either hunter through a wall', () => {
  const { ai, p } = arena()
  const a = new Entity('listener', { x: 6, z: 5 }, 12),
    b = new Entity('listener', { x: 6, z: 5 }, 52)
  ai.list = [a, b]
  ai.update(p, 0.025)
  expect(ai.list).toHaveLength(2)
  expect(distance(a, b)).toBeGreaterThanOrEqual(a.form.radius + b.form.radius)
  for (const e of ai.list) expect(ai.nav.clear(e, e, e.form.radius)).toBe(true)
})
it('separates two listeners converging on footsteps while preserving wall clearance', () => {
  const { p, ai } = arena()
  p.step = p.sprint = true
  const a = new Entity('listener', { x: 5, z: 4 }, 34),
    b = new Entity('listener', { x: 7, z: 4 }, 81)
  ai.list = [a, b]
  let closest = 100
  for (let i = 0; i < 280; i++) {
    ai.update(p, 0.025)
    closest = Math.min(closest, distance(a, b))
    for (const e of ai.list) expect(ai.nav.clear(e, e, e.form.radius)).toBe(true)
  }
  expect(closest).toBeGreaterThanOrEqual(a.form.radius + b.form.radius)
  expect(closest).toBeLessThan(1.6)
  expect(Math.min(a.stride, b.stride)).toBeGreaterThan(4)
})
it('follows a continuous climb and descent at three sizes and reserves the path', () => {
  for (const size of [0.68, 1, 1.55]) {
    const { p, ai } = arena()
    const e = spawnTest(ai, p, 'listener', 9, false, size, true)!
    expect(e?.climb).toBeDefined()
    const c = e.climb!
    const other = new Entity('listener', p, 32)
    expect(occupied(other, c.wall, [e])).toBe(true)
    const anchor = { x: e.x, z: e.z }
    let prev = surfacePoint(e),
      wall = 0,
      ceiling = 0
    for (let i = 0; i < 1800 && e.climb; i++) {
      advanceClimb(e, 1 / 60, 1.5, false)
      if (!e.climb) break
      const q = surfacePoint(e)
      expect(Math.hypot(prev.x - q.x, prev.y - q.y, prev.z - q.z)).toBeLessThan(0.026)
      if (q.angle === Math.PI / 2) {
        wall++
        expect(distance(q, c.wall)).toBeLessThan(0.001)
      }
      if (q.angle === Math.PI) ceiling++
      prev = q
    }
    expect(wall).toBeGreaterThan(0)
    expect(ceiling).toBeGreaterThan(0)
    expect(e.climb).toBeUndefined()
    expect(distance(e, anchor)).toBe(0)
  }
})
it('uses seed-dependent sizes and comes down to investigate noise before contact', () => {
  const { p, ai } = arena()
  const sizes = Array.from(
    { length: 100 },
    (_, i) => buildFor(ai.nav, { x: 6, z: 6 }, 'listener', i).x,
  )
  expect(Math.min(...sizes)).toBeLessThan(0.8)
  expect(Math.max(...sizes)).toBeGreaterThan(1.7)
  const e = spawnTest(ai, p, 'listener', 9, false, 1, true)!
  const c = e.climb!
  c.progress = c.length
  e.stride = c.progress
  p.click = true
  ai.time = 20
  for (let i = 0; i < 300 && e.climb; i++) {
    expect(ai.update(p, 0.03)).toBeUndefined()
    expect(e.lock).toBe(0)
  }
  expect(e.climb).toBeUndefined()
  expect(e.state).toBe('chase')
  const wall = point(e, e.yaw, 0.8)
  expect(planClimb(ai.nav, e, [new Entity('listener', wall, 2)])).toBeUndefined()
})
