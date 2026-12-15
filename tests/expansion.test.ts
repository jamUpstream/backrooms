import { describe, it, expect } from 'vitest'
import { Adaptive, initialTier, resolution } from '../src/settings/quality'
import { Ascent } from '../src/levels/motion/ascent'
import { Plan } from '../src/levels/motion/layout'
import { move } from '../src/player/player'
import { Arrivals, sceneFor } from '../src/sequences/arrival'
import { names } from '../src/gen/routes'
import {
  Walk,
  leg,
  arm,
  joint,
  crawler,
  norm,
  offset,
  type Chain,
  type Joint,
} from '../src/anim/skeleton'
import { standard, listenerForm } from '../src/entities/scale'

it('requires walking in the hills and three minutes even for the earliest reveal', () => {
  const sides = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const a = new Ascent(seed),
      p = a.point(0)
    sides.add(a.site.side)
    a.travelled = 400
    for (let i = 0; i < 1799; i++) a.update(p, p, 0.1)
    expect(a.assembly).toBe(0)
    a.travelled = 0
    a.update(p, p, 24)
    expect(a.assembly).toBe(0)
    a.travelled = a.site.distance
    a.update({ x: 0, z: -10 }, { x: 0, z: -10 }, 1)
    expect(a.assembly).toBe(0)
    a.update(p, p, 0.1)
    expect(a.assembly).toBeGreaterThan(0)
    expect(a.mounted).toBe(false)
  }
  expect(sides.size).toBe(2)
})
it('walks from town along the seeded flank into each bay and back to the return door, with float recovery', () => {
  for (let seed = 0; seed < 100; seed++) {
    const a = new Ascent(seed),
      plan = new Plan(seed, a.site.offset)
    const p = { x: 0, z: 4.53 }
    function walk(x: number, z: number) {
      const from = { ...p }
      const count = Math.ceil(Math.hypot(p.x - x, p.z - z) / 0.1)
      for (let i = 0; i < count; i++) {
        plan.stream(p)
        const before = { ...p }
        move(
          p,
          (x - from.x) / count,
          (z - from.z) / count,
          a.mounted ? plan.deck : plan.floor,
          () => true,
        )
        a.update(p, before, 0.06)
        if (a.floating) throw Error('unexpected recovery ' + seed)
      }
      if (Math.hypot(p.x - x, p.z - z) > 0.0001)
        throw Error('blocked ' + seed + ' at ' + JSON.stringify(p))
    }
    walk(2.6, -5)
    walk(2.6, -22)
    walk(0, -29)
    walk(0, a.site.z + 68)
    const entry = a.point(0)
    walk(entry.x, entry.z)
    expect(a.mounted).toBe(true)
    for (let i = 1; i < 96; i++) {
      const q = a.point(i)
      walk(q.x, q.z)
      if (i === 45) {
        const h = a.height(p.x, p.z),
          before = { ...p }
        p.x += 1.62
        a.update(p, before, 0.016)
        expect(a.floating).toBe(true)
        for (let j = 0; j < 60; j++) {
          a.update(p, { ...p }, 1 / 60)
          if (a.height(p.x, p.z) < h - 0.001) throw Error('lost height')
        }
        expect(a.floating).toBe(false)
        expect(p.x).toBeCloseTo(q.x)
      }
    }
    walk(0, a.site.z)
    walk(-8, a.site.z)
    walk(9, a.site.z)
    walk(plan.core.door.x, plan.core.door.z + a.site.offset - 0.91)
    expect(a.height(p.x, p.z)).toBeCloseTo(10)
  }
}, 30000)
it('chooses only normal tiers and waits out oscillating frame rates', () => {
  const adaptive = new Adaptive()
  const profile = {
    ms: 100,
    width: 3840,
    height: 2160,
    ratio: 2,
    cores: 2,
    memory: 2,
    maxTexture: 8192,
    maxBuffer: 134217728,
  }
  expect(initialTier(profile)).toBe(0)
  expect(initialTier({ ...profile, ms: 3, cores: 12, memory: 16 })).toBeGreaterThan(0)
  let q = 3
  for (let i = 0; i < 150; i++) q = adaptive.sample(q, 9)
  expect(q).toBe(0)
  expect(adaptive.suggest).toBe(true)
  adaptive.dismiss()
  for (let i = 0; i < 300; i++) q = adaptive.sample(q, i % 2 ? 64 : 26)
  expect(q).toBe(0)
  expect(adaptive.suggest).toBe(false)
  for (let i = 0; i < 180; i++) q = adaptive.sample(q, 82)
  expect(q).toBe(3)
  expect(resolution(4, 1920, 1080)).toEqual({ width: 1200, height: 675 })
  expect(resolution(5, 1920, 1080)).toEqual({ width: 960, height: 540 })
})
describe('first arrivals', () => {
  const eye = { x: 2, z: 3, y: 1.65, yaw: 0.18, pitch: 0.02, roll: 0 }
  it.each(names.map((name, i) => [name, i] as const))(
    '%s queues, skips at every point, remembers and replays',
    (_, id) => {
      const c = new Arrivals(),
        other = (id + 1) % 11
      c.enter(other, id)
      expect(c.begin(eye, true, false)).toBeUndefined()
      expect(c.begin(eye, false, true)).toBeUndefined()
      const clip = c.begin(eye, false, false)!
      expect(clip.scene.duration).toBeGreaterThanOrEqual(5)
      expect(clip.scene.duration).toBeLessThanOrEqual(8)
      for (let i = 0; i < clip.scene.duration * 60; i++) {
        const a = new Arrivals()
        a.enter(other, id)
        const shot = a.begin(eye, false, false)!
        shot.elapsed = i / 60
        const p = shot.sample(1)
        if (Math.hypot(p.x - eye.x, p.z - eye.z) > 0.09 || !a.advance(0.51, true))
          throw Error('unsafe skip')
      }
      while (!c.advance(0.016, false)) {}
      expect(clip.sample(1).yaw).toBeCloseTo(eye.yaw)
      c.enter(other, id)
      expect(c.pending).toBeUndefined()
      c.enter(id, id, undefined, true)
      expect(c.begin(eye, false, false)).toBeDefined()
    },
  )
  it('defines every passage style and a fallback', () => {
    for (const type of ['door', 'lift', 'wall', 'drop', 'stairs'] as const)
      expect(sceneFor(500, type).type).toBe(type)
  })
})
it('tracks connected contact chains for ten minutes per rig', () => {
  let error = 0,
    stanceError = 0
  const unit = joint(1, 1, 1)
  function check(c: Chain, s: Joint = unit) {
    for (const a of [c.root, c.tip]) {
      const d = offset(a, c.hinge)
      error = Math.max(error, Math.abs(norm(joint(d.x * s.x, d.y * s.y, d.z * s.z)) / c.length - 1))
    }
  }
  for (const h of [false, true]) {
    const walk = new Walk(),
      size = h ? 1.32 : 1
    for (let i = 0; i < 7200; i++) {
      const pose = walk.sample(
        0,
        i * (h ? 0.192 : 0.081),
        0,
        size,
        h,
        (_, z) => Math.sin(z * 0.29) * 0.37,
      )
      for (const l of pose.limbs) {
        check(l.leg)
        check(l.arm)
        if (l.stance)
          stanceError = Math.max(stanceError, Math.abs((l.leg.tip.y - 0.071) * size - l.sole))
      }
    }
  }
  for (const k of [
    'watcher',
    'listener',
    'sitter',
    'passerby',
    'standing',
    'witness',
    'dark',
  ] as const) {
    const scale = k === 'listener' ? listenerForm(1, 1.45, 1.13, 1.32) : standard(k, 2417)
    for (let i = 0; i < 36000; i++) {
      const time = i / 60
      for (const s of [-1, 1]) {
        const u = (time * 1.7 + (s > 0 ? 0.5 : 0)) % 1,
          f = Math.max(0, (u - 0.56) / 0.44),
          lift = 0.12 * Math.sin(f * Math.PI)
        const z = (u - 0.28 - f * f * (3 - 2 * f)) * (k === 'watcher' ? 1.08 : 1.18)
        if (k === 'listener') {
          for (const end of [-1, 1]) {
            const chain = crawler(
              s,
              end,
              (end > 0 ? 0.212 : 0.343) * s,
              0.037 + lift * 0.73,
              end * 0.248 + z * 0.62,
              scale,
            )
            check(chain, scale)
            if (f === 0)
              stanceError = Math.max(stanceError, Math.abs(chain.tip.y - 0.036) * scale.y)
          }
        } else {
          if (k !== 'dark') {
            const w = k === 'watcher',
              sit = k === 'sitter'
            const chain = leg(
              w ? 'watcher' : sit ? 'sitter' : 'biped',
              s,
              sit ? 0.54 : (w ? 1.054 : 0.935) + 0.021 * Math.cos(u * 12.566),
              s * (w ? 0.119 : 0.104),
              (w ? 0.085 : 0.055) + (sit ? 0 : lift),
              sit ? -0.362 : z,
              scale,
            )
            check(chain, scale)
            if (f === 0)
              stanceError = Math.max(
                stanceError,
                Math.abs(chain.tip.y - (w ? 0.085 : 0.055)) * scale.y,
              )
          }
          const length = k === 'watcher' ? 1.19 : k === 'dark' ? 0.98 : 0.611
          check(
            arm(
              joint(0.22 * s, 1.5, -0.03),
              joint(0.27 * s, 1.5 - length, -0.07 - z * 0.4),
              length,
              s,
              scale,
            ),
            scale,
          )
        }
      }
    }
  }
  expect(error).toBeLessThan(0.02)
  expect(stanceError).toBeLessThan(0.02)
}, 20000)
