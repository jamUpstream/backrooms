import { it, expect } from 'vitest'
import { Navigation, distance, type Cell } from '../src/ai/navigation'
import { refuge } from '../src/ai/refuge'
import { ajar } from '../src/gen/remnants'
import { room } from '../src/gen/room'
import { type Level } from '../src/gen/types'
import { norm, offset } from '../src/anim/skeleton'
import type { Observer } from '../src/entities/encounters'
import { grip, peeking, slit, walker, type Rig } from '../src/entities/peekers/rig'
import { Appearance, Family, type Options } from '../src/entities/peekers/family'
import {
  anchors,
  dimensions,
  findSite,
  fixed,
  inView,
  local,
  names,
  sizeFor,
  dangerous,
  type Species,
} from '../src/entities/peekers/sites'
import { Director } from '../src/entities/glitch/director'
import { samples } from '../src/audio/entities/whispers'

const observer = (x = 6, z = 6): Observer => ({
  x,
  z,
  yaw: 0,
  pitch: 0,
  eye: 1.65,
  half: 0.95,
  step: false,
  torch: false,
  click: false,
  crouch: false,
  hidden: false,
  sprint: false,
})
const opts: Options = { mode: 'normal', hostile: true, peekers: true }
function hall(seed = 2417, level: Level = 9, h = 10) {
  const tiles = new Map<string, Cell>()
  for (let x = -4; x < 5; x++)
    for (let z = -4; z < 5; z++)
      tiles.set(x + ',' + z, { x, z, solids: [], lamps: [], cuts: [], h })
  const nav = new Navigation({ seed, level, storey: 0, tiles })
  nav.sync()
  return { nav }
}
function setup(k: Species, d: number, scale = 1, level: Level = 9) {
  const f = hall(2417, level),
    family = new Family(),
    p = observer()
  family.update(f, p, 0, opts, false, () => {})
  const e = new Appearance(k, { x: 6, z: 6 - d, y: 0, yaw: Math.PI }, 123, scale)
  family.list.push(e)
  const step = (dt = 1 / 60, mercy = false) => family.update(f, p, dt, opts, mercy, () => {})
  return { f, family, e, step, p }
}
const kinds = Object.keys(names) as Species[]
it('rechecks the entire body across a low neighbouring ceiling and a suspended beam', () => {
  const f = hall(),
    a = { x: 11.6, z: 6 }
  f.nav.tile({ x: 12.1, z: 6 })!.h = 2.5
  expect(f.nav.fits(a, a, 1.15, 3.8)).toBe(false)
  expect(f.nav.fits(a, a, 0.25, 2)).toBe(true)
  f.nav.tile(a)!.overhead = [{ x: 11.6, z: 6, w: 1, d: 0.33, a: 1.2, bottom: 1.7 }]
  f.nav.reset()
  f.nav.sync()
  expect(f.nav.fits(a, a, 0.25, 2)).toBe(false)
})
it('selects a real door slit only when the hand fits beneath the leaf', () => {
  const cell = room(351, 0, 0, 0)
  cell.solids = []
  cell.boxes = []
  cell.cuts = []
  ajar(cell, true, 5, 74)
  const nav = new Navigation({
    seed: 351,
    level: 0,
    storey: 0,
    tiles: new Map([
      ['0,0', cell],
      ['-1,0', { ...cell, solids: [], boxes: [] }],
    ]),
  })
  nav.sync()
  const b = cell.solids[0]
  const sites = anchors({ nav }, 'under', 0.54, b)
  expect(sites.length).toBeGreaterThan(0)
  expect(sites.every((s) => s.slit)).toBe(true)
  expect(anchors({ nav }, 'under', 0.92, b)).toEqual([])
})
it('retires the Duplicate on the first look away and the Gripper after two seconds', () => {
  const d = setup('duplicate', 7)
  d.step()
  expect(d.e.seen).toBe(true)
  d.p.yaw = Math.PI
  d.step()
  expect(d.family.list).toHaveLength(0)
  const g = setup('gripper', 6)
  g.e.site.y = g.p.eye
  for (let i = 0; i < 119; i++) g.step()
  expect(g.family.list).toContain(g.e)
  g.step(0.03)
  expect(g.family.list).not.toContain(g.e)
})
it('disallows hidden and in-view spawns, and will not place an enemy without an escape', () => {
  const f = hall(),
    p = observer()
  const family = new Family()
  p.hidden = true
  for (let i = 0; i < 2000; i++) family.update(f, p, 0.05, opts, false, () => {})
  expect(family.list).toHaveLength(0)
  p.hidden = false
  const site = findSite(f, 'stretch', p, 279, 1)!
  expect(site.escape).toBeDefined()
  expect(inView(p, site, 0.62)).toBe(false)
  expect(distance(p, site)).toBeGreaterThan(25)
  f.nav.tile(p)!.solids.push({ x: p.x, z: p.z, a: 0, w: 0.7, d: 0.7, h: 0.25 })
  f.nav.reset()
  f.nav.sync()
  expect(findSite(f, 'skipper', p, 279, 1)).toBeUndefined()
})
it('tracks the difficulty setting and leaves no scheduled work after Off', () => {
  const time = (mode: Options['mode']) => {
    const f = hall(),
      p = observer(),
      family = new Family()
    let n = 0
    for (let i = 0; i < 2100; i++) {
      family.update(f, p, 0.1, { ...opts, mode, hostile: false }, false, () => {})
      if (family.list.length) {
        family.list.length = 0
        n++
      }
    }
    if (mode === 'off') expect(family.time).toBe(0)
    return n
  }
  const normal = time('normal')
  expect(time('rare')).toBeLessThan(normal)
  expect(time('relentless')).toBeGreaterThan(normal)
  expect(time('off')).toBe(0)
})
const length = (r: Rig) => r.bones.map((b) => norm(offset(b.a, b.b)))
function verify(r: Rig, ref: number[], s: number) {
  const connected = new Set([r.root])
  for (const [i, b] of r.bones.entries()) {
    if (!connected.has(b.a)) throw Error('disconnected ' + i)
    connected.add(b.b)
    const d = norm(offset(b.a, b.b)) * s
    if (!Number.isFinite(d) || Math.abs(d - ref[i] * s) > 0.02 * ref[i] * s)
      throw Error('length ' + i + ' ' + d + ' vs ' + ref[i] * s)
  }
  if (r.face && !connected.has(r.face)) throw Error('detached head')
}
it('repeats seeded natural schedules, sizes and out-of-view placements', () => {
  const run = (seed: number) => {
    const f = hall(seed),
      p = observer(),
      family = new Family(),
      ev: string[] = []
    for (let i = 0; i < 1500; i++) {
      p.yaw = Math.floor(i / 140) * 1.2
      const before = new Set(family.list)
      family.update(f, p, 0.05, { ...opts, mode: 'relentless' }, false, () => {})
      expect(family.list.filter((e) => !e.enemy).length).toBeLessThanOrEqual(4)
      for (const e of family.list)
        if (!before.has(e)) {
          expect(inView(p, e, e.form.radius)).toBe(false)
          expect(distance(p, e)).toBeGreaterThan(e.enemy ? 25 : 4)
          if (e.enemy) expect(e.escape).toBeDefined()
          ev.push([e.species, e.scale, e.x, e.z].join(':'))
        }
    }
    return ev
  }
  const a = run(510)
  expect(a.length).toBeGreaterThan(2)
  expect(a).toEqual(run(510))
  expect(a).not.toEqual(run(511))
  const sizes = Array.from({ length: 16000 }, (_, i) => sizeFor(i))
  expect(Math.min(...sizes)).toBeCloseTo(0.4)
  expect(Math.max(...sizes)).toBeCloseTo(3)
})
it('validates actual generated edge and gap contacts and stable spot selection across 100 seeds', () => {
  const counts = { gripper: 0, peeker: 0, under: 0 }
  for (let seed = 0; seed < 100; seed++) {
    const tiles = new Map<string, Cell>()
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const r = room(seed, i, j, 7)
        r.solids = r.solids.filter((b) => b.mobile === undefined)
        tiles.set(i + ',' + j, r)
      }
    const nav = new Navigation({ seed, level: 7, storey: 0, tiles })
    nav.sync()
    const p = observer(),
      f = { nav }
    for (const k of ['peeker', 'gripper', 'under'] as const) {
      let n = 0
      for (const tile of tiles.values())
        for (const b of tile.solids) {
          for (const a of anchors(f, k, 0.82, b)) {
            const u = local({ x: 0, z: 0 }, -b.a, a.x - b.x, a.z - b.z)
            if (Math.abs(Math.abs(u.z) - b.d / 2) > 1e-7) throw Error('edge z')
            if (k === 'under') {
              if ((!a.slit && b.shelter !== 'desk') || Math.abs(u.x) > 1e-7)
                throw Error('missing desktop')
            } else {
              if (!tile.boxes?.some((box) => box === b) || Math.abs(Math.abs(u.x) - b.w / 2) > 1e-7)
                throw Error('detached corner')
              const point = k === 'gripper' ? grip(1, true).palms[0] : peeking(1, false).face!
              const contact = local(
                a,
                a.yaw,
                (point.x + (k === 'gripper' ? 0.04 : 0.121)) * 0.82,
                (point.z + (k === 'gripper' ? 0 : 0.008)) * 0.82,
              )
              const v = local({ x: 0, z: 0 }, -b.a, contact.x - b.x, contact.z - b.z)
              if (
                Math.min(Math.abs(Math.abs(v.x) - b.w / 2), Math.abs(Math.abs(v.z) - b.d / 2)) >
                1e-6
              )
                throw Error('palm')
            }
            n++
          }
        }
      if (!n) throw Error(k + ' no anchors ' + seed)
      const q = findSite(f, k, p, seed, 0.82)
      if (q) {
        counts[k]++
        expect(q).toEqual(findSite(f, k, p, seed, 0.82))
        expect(inView(p, q, dimensions(k, 0.82).radius)).toBe(false)
      }
    }
  }
  for (const count of Object.values(counts)) expect(count).toBeGreaterThan(0)
}, 40000)
it('keeps palm and all five pads pinned, with a connected chain, for ten minutes at 60 Hz', () => {
  const ref = length(grip(0, true))
  for (let i = 0; i < 36000; i++) {
    const rig = grip(i / 60, true)
    verify(rig, ref, 0.4 + (i % 27) * 0.1)
    if (rig.palms[0].x !== -0.04 || rig.tips.length !== 5 || rig.tips.some((t) => t.z !== -0.012))
      throw Error('lost grip')
    if (i % 600 === 0) expect(rig.tips).toEqual(grip(0, true).tips)
  }
}, 20000)
it('preserves lengths for each rig at 27 sizes through full pose cycles', () => {
  for (const fn of [
    slit,
    (t: number) => grip(t, false),
    (t: number) => grip(t, true),
    (t: number) => peeking(t, false),
    (t: number) => peeking(t, true),
    (t: number) => walker(t * 1.18, t, 0),
    (t: number) => walker(t * 1.18, t, t * 0.16),
  ]) {
    const ref = length(fn(0))
    for (let n = 4; n <= 30; n++) for (let i = 0; i <= 120; i++) verify(fn(i / 120), ref, n / 10)
  }
})
it('rejects cramped spawn volumes, checks animated envelopes and holds the stance foot', () => {
  const f = hall(159, 9, 1),
    p = observer()
  for (let i = 4; i <= 30; i++) {
    const s = i / 10
    for (const k of ['stretch', 'skipper', 'static', 'leaning'] as const) {
      if (s > 0.4) expect(findSite(f, k, p, 112, s)).toBeUndefined()
    }
    for (let t = 0; t < 120; t++) {
      const r = walker(t / 100, t / 100, 0.16)
      for (const b of r.bones)
        for (const v of [b.a, b.b]) {
          if ((Math.hypot(v.x, v.z) + b.r) * s > 0.62 * s || v.y > 2.5 || v.y < 0)
            throw Error('outside silhouette')
        }
    }
  }
  const first = walker(0.1, 0, 0).feet[0],
    second = walker(0.22, 0, 0).feet[0]
  expect(first.z - 0.1).toBeCloseTo(second.z - 0.22, 6)
  expect(first.y).toBeCloseTo(second.y)
})
it.each(kinds.filter((k) => !dangerous(k)))('%s cannot pursue, catch, obstruct or touch', (k) => {
  const { f, family, p, e, step } = setup(k, 16)
  const q = { ...e.site }
  for (let i = 0; i < 130 && family.list.includes(e); i++) {
    expect(step()).toBeUndefined()
    expect(e.state).not.toBe('chase')
    expect(distance(p, e)).toBeGreaterThan(1)
    if (fixed(k)) expect(distance(q, e)).toBe(0)
    p.z -= 0.143
  }
  expect(family.list.includes(e)).toBe(false)
  expect(f.nav.clear(q, p, 0.25)).toBe(true)
})
it('freezes Stretch in view and near illumination, advances only unseen and retreats from a beam', () => {
  const { f, e, p, step } = setup('stretch', 16, 1, 0)
  e.set('chase')
  e.age = 3
  const start = e.z
  for (let i = 0; i < 60; i++) step()
  expect(e.z).toBe(start)
  p.yaw = Math.PI
  const tile = f.nav.tile(e)!
  tile.lamps.push({ x: e.x, z: e.z, y: 2.5, power: 4, phase: 0 })
  for (let i = 0; i < 60; i++) step()
  expect(e.z).toBe(start)
  tile.lamps = []
  for (let i = 0; i < 60; i++) step()
  expect(e.z).toBeGreaterThan(start + 0.6)
  p.yaw = 0
  p.torch = true
  for (let i = 0; i < 150; i++) step()
  expect(e.state).toBe('retreat')
})
it('moves Skipper only inside a warned burst, slows in a beam and forgets occluded targets', () => {
  const run = (beam: boolean) => {
    const { e, family, p, step } = setup('skipper', 17)
    e.set('chase')
    e.age = 4
    e.countdown = 0.1
    p.torch = beam
    let moved = 0
    for (let i = 0; i < 110; i++) {
      const before = e.z
      step()
      if (before !== e.z) {
        expect(family.director.owner).toBe(e)
        expect(family.director.age).toBeGreaterThanOrEqual(0.38)
        moved += e.z - before
      }
    }
    p.hidden = true
    for (let i = 0; i < 220; i++) step()
    expect(e.target).toBeUndefined()
    expect(family.list.includes(e)).toBe(false)
    return moved
  }
  const normal = run(false)
  expect(normal).toBeGreaterThan(3)
  expect(run(true)).toBeLessThan(normal * 0.51)
})
it('uses sustained contact and mercy, and checks refuge distances against both families', () => {
  for (const k of ['stretch', 'skipper'] as const) {
    const { f, e, step, p } = setup(k, 0.84)
    p.yaw = Math.PI
    e.set('chase')
    e.age = 5
    let hit
    for (let i = 0; i < 47; i++) hit = step() || hit
    expect(hit).toBe(e)
    const hunters = [e, { x: 50, z: 6 }, { x: -45, z: 12 }]
    const spawn = refuge(f.nav.space, p, hunters, 44)
    expect(Math.min(...hunters.map((a) => distance(a, spawn)))).toBeGreaterThan(40)
    expect(spawn.exit).toBeDefined()
    const protectedRun = setup(k, 0.83)
    protectedRun.e.set('chase')
    for (let i = 0; i < 150; i++) expect(protectedRun.step(1 / 60, true)).toBeUndefined()
  }
})
it('limits simultaneous and repeating bursts and reduces amplitude without changing movement timing', () => {
  const { e } = setup('skipper', 9)
  const dir = new Director()
  const ordinary = setup('peeker', 6).e
  expect(dir.start(ordinary)).toBe(false)
  let peaks = 0,
    prior = 0,
    max = 0
  for (let i = 0; i < 60 * 60; i++) {
    dir.advance(1 / 60, [e])
    dir.start(e)
    if (!prior && dir.strength(false) > 0) peaks++
    prior = dir.strength(false)
    expect(dir.strength(true)).toBeCloseTo(prior * 0.16, 6)
    max = Math.max(max, prior)
  }
  expect(peaks).toBeLessThan(60)
  expect(max).toBeGreaterThan(0.8)
})
it('clears the two populations independently and stops work in Off', () => {
  const { family, e } = setup('skipper', 11)
  family.list.push(setup('gripper', 8).e)
  family.configure({ ...opts, hostile: false })
  expect(family.list.map((e) => e.species)).toEqual(['gripper'])
  family.list.push(e)
  family.configure({ ...opts, peekers: false })
  expect(family.list).toEqual([e])
  family.configure({ ...opts, mode: 'off' })
  expect(family.list).toEqual([])
  expect(family.director.owner).toBeUndefined()
})
it('synthesizes deterministic bounded directional cue sources', () => {
  for (const cue of ['rip', 'breath', 'creak', 'tone', 'skip', 'step', 'scrape'] as const) {
    const a = samples(201, cue),
      b = samples(201, cue)
    expect(a.every((v, i) => v === b[i] && Math.abs(v) <= 1)).toBe(true)
    expect(a.some((v) => Math.abs(v) > 0.06)).toBe(true)
  }
})
