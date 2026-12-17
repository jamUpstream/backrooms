import { expect, it } from 'vitest'
import { room } from '../src/gen/room'
import { Waters, site, well, rise, wetLevels } from '../src/water/volumes'
import { forecast, Floods, floodSafe, safeTime, solvable } from '../src/water/flood'
import { Player } from '../src/player/player'
import { Swim } from '../src/player/swim/controller'
import { Breath } from '../src/player/swim/breath'
import { candidate, Tide, Aquatic, legal, species } from '../src/entities/water/tide'
import { skeleton } from '../src/entities/water/rig'
import { density, buoyancy } from '../src/water/buoyancy'
import { Physics } from '../src/physics/scene'
import { refuge } from '../src/ai/refuge'
import { poolDepth } from '../src/gen/pool'
import { poolMovement } from '../src/ai/poolListener'
import { Entity, Encounters } from '../src/entities/encounters'
import { Family, Appearance } from '../src/entities/peekers/family'
import { Navigation } from '../src/ai/navigation'
import { read, seal, emptyBook, type Run } from '../src/save/schema'
const tick = 1 / 60
const free = () => true
const input = { x: 0, y: -1, z: 0, yaw: 0, pitch: 0, moving: true, torch: false, swimming: true }

it('regenerates wells, spawns, sizes, peaks and schedules deterministically', () => {
  for (let seed = 0; seed < 100; seed++) {
    const a = site(seed, 1, -1)
    expect(candidate(a)).toEqual(candidate(site(seed, 1, -1)))
    expect(forecast(seed, 3, 0, 5, 1, 2.5)).toEqual(forecast(seed, 3, 0, 5, 1, 2.5))
    const run = () => {
      const w = new Waters(seed, 1, -1),
        t = new Tide()
      for (let j = 0; j < 10; j++)
        t.tick(1, w, { ...input, z: -j }, 'normal', false, true, () => {})
      return [new Floods(w).due, t.list]
    }
    expect(run()).toEqual(run())
  }
})
it('proves headroom and escape times across 100 seeds, and pilots each pool route below the hood', () => {
  let count = 0
  for (let seed = 0; seed < 100; seed++)
    for (const l of wetLevels)
      for (const s of l === 1 ? [-2, -1, 0, 1, 2] : [0]) {
        const w = site(seed, l, s, l === 1)
        for (let i = -5; i <= 5; i++)
          for (let j = -5; j <= 5; j++) {
            const a = well(seed, l, s, i, j)
            if (a) {
              count++
              if (!solvable(a)) throw Error(JSON.stringify(a))
            }
          }
        const cell = room(seed, Math.floor(w.x / 12), Math.floor(w.z / 12), l, s)
        expect(cell.boxes.some((b) => Math.abs(b.y + w.depth) < 0.0001)).toBe(true)
        if (!w.tube) continue
        const water = new Waters(seed, l, s),
          p = new Player(),
          sw = new Swim()
        p.x = w.x
        p.z = w.z + 3.31
        p.keys.add('KeyC')
        let done = false,
          entered = false
        for (let frame = 0; frame < 900; frame++) {
          sw.update(tick, p, water, cell.solids, free)
          const y = sw.y!,
            v = water.sample(p.x, p.z, y, 0.24)
          if (!sw.active || y < v.floor + 0.17 || y > v.ceiling - 0.14)
            throw Error(JSON.stringify({ seed, s, frame, y, v }))
          if (y < -w.depth + 1) {
            p.keys.add('KeyW')
            p.keys.delete('KeyC')
          }
          if (v.air) entered = true
          if (sw.passage && p.z < w.z - 2.69) {
            done = true
            break
          }
        }
        if (!done || !entered) throw Error(JSON.stringify({ seed, w, x: p.x, z: p.z, y: sw.y }))
      }
  expect(count).toBeGreaterThan(10000)
}, 30000)
it('does not chatter at the swim threshold and climbs back out', () => {
  const water = new Waters(8, 3, 0),
    f = forecast(8, 3, 0, 0, 0, 3),
    p = new Player(),
    sw = new Swim()
  p.x = p.z = 6
  f.time = f.rise + 14
  water.floods = [f]
  for (let i = 0; i < 600; i++) {
    f.peak = i === 0 ? 1.2 : 1 + 0.023 * Math.sin(i)
    if (!sw.update(tick, p, water, [], free) || sw.diving) throw Error('threshold')
  }
  f.peak = 0.8
  for (let i = 0; i < 60; i++) sw.update(tick, p, water, [], free)
  expect(sw.y).toBeUndefined()
})
it('supplies 40 or 70 seconds, charges for panic and exertion, and refills in four seconds', () => {
  for (const [mode, seconds] of [
    ['normal', 40],
    ['generous', 70],
    ['unlimited', 400],
  ] as const) {
    const b = new Breath()
    for (let i = 1; i < seconds * 60; i++)
      if (b.update(tick, mode, true)) throw Error('early blackout')
    expect(b.update(tick, mode, true)).toBe(mode !== 'unlimited')
    b.update(4, mode, false)
    expect(b.air).toBe(1)
    b.update(20, mode, true, true, true)
    expect(b.air).toBeCloseTo(mode === 'unlimited' ? 1 : 1 - 34.4 / seconds)
  }
  const w = new Waters(2417, 1, -1),
    p = site(w.seed, 1, -1),
    q = refuge(w, p, [p], 12)
  expect(poolDepth(w.seed, q.x, q.z, -1)).toBe(0)
  expect(w.sample(q.x, q.z).depth).toBe(0)
  expect(q.dark).toBe(false)
})
it('defers unsafe floods, warns, rises gradually, then drains within the validated limit', () => {
  for (let seed = 0; seed < 100; seed++) {
    const w = new Waters(seed, 3, 0),
      f = new Floods(w),
      blocked = { chase: false, scene: false, hidden: false }
    expect(f.tick(179, 6, 6, 2.53, 'normal', blocked)).toBeUndefined()
    for (const k of ['chase', 'scene', 'hidden'])
      expect(f.tick(900, 6, 6, 2.53, 'normal', { ...blocked, [k]: true })).toBeUndefined()
    expect(f.tick(1, 6, 6, 2.53, 'off', blocked)).toBeUndefined()
    const a = f.start(6, 6, 2.53, true)!
    expect(floodSafe(a, 2.53)).toBe(true)
    expect(safeTime(a.peak, 0, true)).toBe(true)
    for (const [t, y] of [
      [12, 0],
      [14 + a.rise / 2, a.peak / 2],
      [20 + a.rise, a.peak],
      [500, a.rest],
    ]) {
      a.time = t
      expect(rise(a)).toBeCloseTo(y)
    }
  }
})
it('stabilizes floating bodies and soaks porous objects', () => {
  for (const k of [
    'ball',
    'bucket',
    'chair',
    'boot',
    'cone',
    'visitor',
    'carton',
    'case',
    'crate',
    'television',
  ] as const) {
    let y = 1,
      vy = 0
    for (let n = 0; n < 15000; n++) {
      const a = buoyancy(k, n / 120, y - 0.2, y + 0.2, 0, vy)
      vy += (a.lift - 9.81) / 120
      y += vy / 120
    }
    if (density(k, 120) < 1) {
      expect(Math.abs(vy)).toBeLessThan(0.002)
      expect(y).toBeCloseTo(0.2 - 0.4 * density(k, 120))
    } else expect(y).toBeLessThan(-1)
  }
  const water = new Waters(419, 3, 0),
    w = site(419, 3, 0),
    sim = new Physics(419, 3, 0, water)
  const props = sim.mount(
    Math.floor(w.x / 12),
    Math.floor(w.z / 12),
    [],
    ['carton', 'crate'].map((kind, i) => ({
      x: w.x + i,
      y: 0.05,
      z: w.z,
      kind: kind as 'carton' | 'crate',
      size: 1,
    })),
  )
  for (let i = 0; i < 1600; i++) sim.step(tick, w, w)
  expect(props[0].body.position.y).toBeGreaterThan(-0.2)
  expect(props[1].body.position.y).toBeCloseTo(-w.depth + props[1].center, 1)
})
it('rejects near, visible and mercy spawns, gives warning and permits escape without tapping', () => {
  for (let seed = 0; seed < 100; seed++) {
    const water = new Waters(seed, 1, -1),
      w = site(seed, 1, -1),
      t = new Tide(),
      e = new Aquatic('undertow', w)
    t.next = 100
    t.list = [e]
    const p = { ...input, x: e.x, z: e.z, y: e.y + 0.6 }
    expect(legal(e, p, false)).toBe(false)
    expect(legal(e, { ...p, z: e.z + 31 }, false)).toBe(false)
    expect(legal(e, { ...p, z: e.z - 31 }, true)).toBe(false)
    expect(legal(e, { ...p, z: e.z - 31 }, false)).toBe(true)
    let cues = 0,
      gripped = false
    for (let i = 0; i < 370; i++) {
      if (t.tick(tick, water, p, 'normal', false, true, () => cues++)) throw Error('inescapable')
      if (i < 105 && t.chasing) throw Error('early grab')
      if (t.chasing) gripped = true
      if (i > 121) p.z += tick * (1.5 + t.pull.z)
    }
    expect(cues).toBe(1)
    expect(gripped).toBe(true)
    expect(t.chasing).toBe(false)
    const fish = new Aquatic('swimmer', w)
    t.list = [fish]
    const target = { ...input, x: fish.x, z: fish.z + 2 }
    for (let i = 0; i < 70; i++) t.tick(tick, water, target, 'normal', false, true, () => {})
    expect(t.chasing).toBe(true)
    t.tick(1.4, water, { ...target, moving: false }, 'normal', false, true, () => {})
    expect(fish.state).toBe('lost')
    t.tick(1, water, { ...target, swimming: false }, 'normal', false, true, () => {})
    expect(fish.state).toBe('lost')
    t.tick(1, water, target, 'off', false, true, () => {})
    expect(t.list).toHaveLength(0)
  }
})
it('keeps every joint connected at rest length for ten minutes at 30Hz', () => {
  for (const kind of species) {
    const e = new Aquatic(kind, site(47, 1, -1))
    const rest = skeleton(e)
    for (let frame = 0; frame < 18000; frame++) {
      e.age = frame / 30
      if (kind === 'undertow' && frame > 6000)
        e.grip = { x: 1 + Math.sin(frame * 0.02), y: 1.3, z: 0.6 }
      const j = skeleton(e)
      for (let k = 1; k < j.length; k++) {
        const b = j[k],
          a = j[b.parent]
        if (
          b.parent >= k ||
          Math.abs(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / rest[k].length - 1) > 0.02
        )
          throw Error(kind + ' joint ' + k)
      }
    }
  }
}, 30000)
it('distinguishes the deep basin from the Listener landing rim', () => {
  const water = new Waters(2417, 1, -1),
    w = site(2417, 1, -1),
    nav = new Navigation({ ...water, water, tiles: new Map() })
  const listener = new Entity('listener', w, 9)
  listener.roof = 3
  listener.state = 'chase'
  poolMovement(nav, listener, [listener], tick, 1, 2)
  expect(listener.drop).toBeUndefined()
  expect(nav.flooded(w)).toBe(true)
  expect(nav.flooded({ x: w.x, z: w.z + 5 })).toBe(false)
})
it('lets a Smiler float clear of rising water while the Heavy and Wick withdraw', () => {
  const water = new Waters(43, 3, 0),
    f = forecast(43, 3, 0, 0, 0, 3)
  f.time = 14 + f.rise
  water.floods = [f]
  const r = room(43, 0, 0, 3)
  r.lamps = []
  r.solids = []
  const space = { level: water.level, seed: 43, storey: 0, tiles: new Map([['0,0', r]]), water }
  const a = new Encounters(space),
    fam = new Family(),
    field = { nav: a.nav }
  const p = {
    ...input,
    x: 6,
    z: 9,
    torch: false,
    eye: 1.67,
    half: 1,
    crouch: false,
    step: false,
    sprint: false,
    click: false,
    hidden: false,
  }
  const options = {
    mode: 'normal' as const,
    hostile: true,
    smilers: true,
    creatures: true,
    peekers: true,
  }
  a.list = [new Entity('wick', { x: 6, z: 2 }, 34)]
  a.update(p, tick)
  expect(a.list).toHaveLength(0)
  fam.update(field, p, tick, options, false, () => {})
  const spot = { x: 6, z: 2, y: 0, yaw: 0 }
  const face = new Appearance('smiler', { ...spot }, 1, 0.8)
  fam.list = [face, new Appearance('heavy', { ...spot }, 2, 1.3)]
  fam.update(field, p, tick, options, false, () => {})
  expect(fam.list).toEqual([face])
  expect(face.site.y).toBeGreaterThan(f.peak)
})
it('surfaces in a trapped air bell and dives out below the lip', () => {
  const water = new Waters(42, 1, -1),
    w = site(42, 1, -1, true),
    p = new Player(),
    s = new Swim()
  p.x = w.x
  p.z = w.z
  s.y = -w.depth + 0.61
  p.swimUp = true
  for (let i = 0; i < 100; i++) s.update(tick, p, water, [], free)
  expect(s.diving).toBe(false)
  expect(s.y!).toBeLessThan(-w.depth + 2.12)
  p.swimUp = false
  p.keys.add('KeyC')
  p.keys.add('KeyW')
  for (let i = 0; i < 90; i++) s.update(tick, p, water, [], free)
  expect(s.diving).toBe(true)
  expect(p.z).toBeLessThan(w.z - 1)
})
it('round trips a submerged run, flood schedule and sunken prop', () => {
  const f = forecast(123, 3, 0, 0, 0, 3)
  const r: Run = {
    seed: 123,
    level: 3,
    storey: 0,
    x: 4,
    z: 6,
    seconds: 44,
    clock: 5,
    eye: 1.7,
    height: 1.7,
    lean: 0,
    roll: 0,
    pitch: 0,
    yaw: 1,
    stamina: 1,
    battery: 0.8,
    torch: false,
    hasTorch: true,
    exhausted: false,
    lowered: false,
    deaths: 0,
    catches: 1,
    discoveries: 0,
    mercy: 1,
    pack: '[[],[],[0,0]]',
    intro: true,
    rareUsed: false,
    motion: null,
    cover: null,
    directory: [],
    seen: [],
    book: emptyBook(),
    task: { kind: 'Signal', step: 0, hints: [], difficulty: 1 },
    changes: [{ chunk: '3/0/0/0', id: 'crate0', t: 10, v: [3, -1, 5, 0, 0, 0, 1, 44] }],
    water: {
      y: -1,
      air: 0.68,
      elapsed: 801,
      due: 1020,
      vx: 0.12,
      vy: 0.38,
      vz: 0.35,
      floods: [f],
      passage: false,
    },
  }
  expect(read(JSON.parse(JSON.stringify(seal(r, '', 100)))).run).toEqual(r)
})

it('delays natural water creatures but keeps deliberate preview available', () => {
  let found = 0
  for (let seed = 0; seed < 12; seed++) {
    const w = new Waters(seed, 1, -1)
    const t = new Tide()
    const warn = () => {
      throw Error('Unexpected warning')
    }
    for (let i = 0; i < 60; i++) t.tick(1, w, input, 'relentless', false, true, warn, false)
    expect(t.list).toHaveLength(0)
    t.tick(tick, w, input, 'relentless', false, true, () => {}, true)
    found += t.list.length
    const pool = site(seed, 1, -1)
    t.preview('drift', pool)
    t.tick(tick, w, { ...input, x: pool.x, z: pool.z }, 'relentless', false, true, warn, false)
    expect(t.list).toHaveLength(1)
    expect(t.list[0].preview).toBe(true)
  }
  expect(found).toBeGreaterThan(0)
})
