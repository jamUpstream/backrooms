import { QuietStart } from '../src/entities/pacing'
import { spawnTest, clearTest, specimens } from '../src/entities/testing'
import { buildFor } from '../src/entities/scale'
import { sublevels } from '../src/gen/sublevels'
import { it, expect } from 'vitest'
import { room } from '../src/gen/room'
import { type Level, type Room, hash, SPAWN } from '../src/gen/types'
import { Navigation, at, distance, point, type Space } from '../src/ai/navigation'
import {
  Encounters,
  Entity,
  sees,
  place,
  passive,
  hostile,
  aggressive,
  type Observer,
} from '../src/entities/encounters'
import { refuge, shelter } from '../src/ai/refuge'
import { Contacts, bodyRadius, creatureRadius } from '../src/player/contacts'
import { Family, Appearance } from '../src/entities/peekers/family'
import { move, RADIUS, resolve } from '../src/player/player'
function map(seed = 2417, level: Level = 0, n = 3, storey = 0): Space {
  const tiles = new Map<string, Room>()
  for (let z = -n; z <= n; z++)
    for (let x = -n; x <= n; x++) tiles.set(x + ',' + z, room(seed, x, z, level, storey))
  return { tiles, seed, level, storey }
}
function eye(): Observer {
  return {
    ...SPAWN,
    eye: 1.7,
    yaw: 0,
    pitch: 0,
    half: 1,
    step: false,
    sprint: false,
    torch: false,
    crouch: false,
    click: false,
    hidden: false,
  }
}
function arena(level: Level = 0) {
  const s = map(2417, level, 1)
  const ai = new Encounters(s)
  ai.nav.sync()
  ai.time = 12
  ai.nextThreat = ai.nextVisitor = ai.nextWitness = Infinity
  return ai
}
it('repeats the same encounter schedule and locations for identical actions', () => {
  function run() {
    const s = new Encounters(map(2417, 4), 'relentless')
    const p = eye()
    const seen = new Map<number, unknown>()
    for (let i = 0; i < 2400; i++) {
      p.yaw = Math.sin(i * 0.008) * 2
      p.step = i % 12 === 0
      s.update(p, 0.05)
      for (const e of s.list) if (!seen.has(e.seed)) seen.set(e.seed, [e.kind, e.x, e.z, i])
    }
    return [...seen]
  }
  const actual = run()
  expect(actual.length).toBeGreaterThanOrEqual(4)
  expect(actual).toEqual(run())
}, 30000)
it('tests every spawn picker over 100 generated worlds with angled walls', () => {
  const kinds = new Set<string>()
  for (let seed = 1; seed <= 100; seed++) {
    const n = new Navigation(map(seed, (seed % 11) as Level))
    n.sync()
    const p = { ...eye(), yaw: seed * 2.39 }
    let total = 0
    for (const k of [...hostile, ...passive]) {
      const e = place(n, p, k, hash(seed, 11, 9))
      if (!e) continue
      total++
      kinds.add(k)
      const d = distance(e, p)
      expect(d).toBeGreaterThan(aggressive(k) ? 25 : 1)
      expect(sees(n, p, e, k, true)).toBe(false)
      expect(n.clear(e, e, e.form.radius, 0, e.form.clearance)).toBe(true)
      for (const tile of n.space.tiles.values())
        if (tile.solids.some((w) => resolve({ ...e }, w, e.form.radius - 0.001)))
          throw Error(k + ' in wall ' + seed)
    }
    expect(total).toBeGreaterThan(0)
  }
  expect([...kinds].sort()).toEqual([...hostile, ...passive].sort())
}, 90000)
it('simulates 600 seconds of motion, checks every sweep, non-contact and escape during each pursuit', () => {
  const sys = new Encounters(map(2417, 0), 'relentless')
  const p = eye()
  let chase = 0,
    visits = 0,
    motion = 0
  const positions = new Map<Entity, { x: number; z: number }>()
  for (let i = 0; i < 18000; i++) {
    p.yaw = 1.67 * Math.sin(i * 0.0047)
    p.step = i % 11 === 0
    p.sprint = i % 350 < 210
    p.torch = i % 391 < 120
    p.click = i % 391 === 0
    p.z = 6.2 + 4.65 * Math.sin(i * 0.012)
    const caught = sys.update(p, 1 / 30)
    for (const e of sys.list) {
      const prev = positions.get(e) ?? e
      motion += distance(prev, e)
      if (!sys.nav.clear(prev, e, e.form.radius, 0, e.form.clearance))
        throw Error('clipping ' + e.kind + ' frame ' + i)
      if (e.state === 'chase') {
        chase++
        if (!e.escape || distance(e.escape, p) < 1) throw Error('missing escape ' + i)
      }
      if (!e.enemy) {
        visits++
        if (distance(e, p) < 1 || e.state === 'chase') throw Error('intrusive visitor')
      }
      positions.set(e, { x: e.x, z: e.z })
    }
    if (caught) sys.transfer(sys.space, false, true)
  }
  expect(chase).toBeGreaterThan(30)
  expect(visits).toBeGreaterThan(100)
  expect(motion).toBeGreaterThan(30)
}, 60000)
it('holds a watcher motionless under observation and releases it when facing away', () => {
  const ai = arena(),
    p = eye()
  const e = new Entity('watcher', { x: 6, z: 6 }, 118)
  ai.list.push(e)
  for (let i = 0; i < 230; i++) ai.update(p, 1 / 60)
  expect(e.stride).toBe(0)
  p.yaw = Math.PI
  for (let i = 0; i < 60; i++) ai.update(p, 1 / 60)
  expect(e.stride).toBeGreaterThan(1)
  p.yaw = 0
  const d = e.stride
  for (let i = 0; i < 230; i++) ai.update(p, 1 / 60)
  expect(e.stride).toBe(d)
})
it('stops tracking a crouching quiet player and investigates a fresh click', () => {
  const ai = arena(),
    p = eye()
  const e = new Entity('listener', { x: 6, z: 4 }, 15)
  ai.list = [e]
  p.step = p.sprint = true
  ai.update(p, 0.05)
  expect(e.state).toBe('chase')
  p.crouch = true
  p.step = p.sprint = false
  for (let i = 0; i < 40; i++) ai.update(p, 0.05)
  expect(e.state).toBe('lost')
  expect(e.target).toBeUndefined()
  p.click = true
  ai.update(p, 0.05)
  expect(e.state).toBe('chase')
})
it('lets the flashlight repel the Dark Thing in Lights Out', () => {
  const ai = arena(9),
    p = eye()
  const e = new Entity('dark', { x: 6, z: 6 }, 42)
  ai.list = [e]
  ai.update(p, 0.04)
  expect(e.state).toBe('chase')
  p.torch = true
  for (let i = 0; i < 30; i++) ai.update(p, 0.04)
  expect(e.state).toBe('retreat')
  expect(distance(e, p)).toBeGreaterThan(5)
})
it('removes passive encounters before contact and disables scheduling when off', () => {
  const ai = arena(),
    p = eye()
  ai.list = passive.map((k) => new Entity(k, point(p, 0, 1.25), 75))
  ai.update(p, 0.04)
  expect(ai.list).toHaveLength(0)
  ai.list = [new Entity('watcher', point(p, 0, 4), 91), new Entity('echo', point(p, 0, 8), 92)]
  ai.configure('normal', false)
  expect(ai.list.map((e) => e.kind)).toEqual(['watcher'])
  ai.configure('off', true)
  const time = ai.time
  for (let f = 0; f < 600; f++) ai.update(p, 0.04)
  expect(ai.time).toBe(time)
  expect(ai.list).toHaveLength(0)
})
it('checks 100 recoveries on all levels for open lit ground, safe distance and a walkable exit', () => {
  for (let seed = 0; seed < 100; seed++) {
    const level = (seed % 11) as Level,
      storey = 0
    const p = eye(),
      enemies = [p, point(p, 0.4, 52), point(p, 2, 40)]
    const q = refuge({ seed, level, storey }, p, enemies, 1)
    for (const e of enemies) expect(distance(q, e)).toBeGreaterThanOrEqual(40)
    const cell = room(seed, Math.floor(q.x / 12), Math.floor(q.z / 12), level)
    const nav = new Navigation({ seed, level, storey, tiles: new Map([[at(q.x, q.z), cell]]) })
    nav.sync()
    expect(nav.clear(q, q, 0.86)).toBe(true)
    expect(shelter(q, cell.solids, nav.light(q))).toBeUndefined()
    expect(nav.light(q) > 0.04 || (q.dark && level === 9)).toBe(true)
    expect(nav.ground(q)).toBe(0)
    const route = nav.route(q, q.exit, 0.255)
    expect(distance(route[route.length - 1], q.exit)).toBeLessThan(0.41)
  }
}, 60000)
it('resets awareness and enforces a full mercy window even on relentless', () => {
  const ai = arena()
  ai.configure('relentless', false)
  const e = new Entity('watcher', { x: 6, z: 10.11 }, 119)
  ai.list = [e]
  e.age = 4
  const p = eye()
  p.yaw = Math.PI
  let result
  for (let f = 0; f < 40 && !result; f++) result = ai.update(p, 0.05)
  expect(result).toBe(e)
  ai.transfer(ai.space, false, true)
  expect(e.state).toEqual('patrol')
  expect(e.target).toBeUndefined()
  for (let f = 0; f < 600; f++) ai.update(p, 0.05)
  expect(ai.list.length).toBe(0)
})
it('identifies lockers, desk openings and shadowed inside corners', () => {
  const table = room(2417, 0, 0, 2).solids.find((s) => s.shelter === 'desk')!
  const locker = room(2417, 0, 0, 5, -1).solids.find((s) => s.shelter === 'locker')!
  for (const b of [table, locker]) {
    const p =
      b === locker
        ? { x: b.x + b.w / 2 + 0.33, z: b.z }
        : { x: b.x, z: b.z + (b.deskFront ?? 1) * (b.d / 2 + 0.31) }
    expect(shelter(p, [b], 0.5)?.kind).toBe(b.shelter)
  }
  const walls = [
    { x: 4, z: 5, d: 2, w: 0.1, a: 0 },
    { x: 5, z: 4, w: 2, d: 0.1, a: 0 },
  ]
  expect(shelter({ x: 4.5, z: 4.5 }, walls, 0.02)?.kind).toBe('corner')
  expect(shelter({ x: 4.5, z: 4.5 }, walls, 0.6)).toBeUndefined()
})

it('finds open recovery space on each sublevel as well as the parent floors', () => {
  for (const { level, storey } of sublevels) {
    const s = { level, storey, seed: 2417 }
    const q = refuge(s, SPAWN, [SPAWN], 1)
    expect(distance(q, SPAWN)).toBeGreaterThan(40)
    expect(refuge(s, SPAWN, [SPAWN], 1)).toEqual(q)
  }
}, 20000)
it('rejects sight through an angled wall, preserves the floor and prevents corner cutting', () => {
  const space = map(2417, 0, 0)
  const cell = space.tiles.get('0,0')!
  cell.solids = [{ x: 6, z: 6, w: 7, d: 0.15, h: 2.2, a: 0.32 }]
  const n = new Navigation(space)
  n.sync()
  const a = { x: 6, z: 9 },
    b = { x: 6, z: 3 }
  expect(n.sight(a, b)).toBe(false)
  const path = n.route(a, b, 0.43)
  expect(distance(path[path.length - 1], b)).toBeLessThan(0.41)
  let prev = a
  for (const q of path) {
    expect(n.clear(prev, q, 0.43)).toBe(true)
    prev = q
  }
})
it('allows a last moment crouch to interrupt a Listener capture', () => {
  const ai = arena(),
    p = eye()
  const e = new Entity('listener', { x: 6, z: 10.14 }, 84)
  e.age = 5
  ai.list = [e]
  p.step = true
  ai.update(p, 0.04)
  p.step = false
  p.crouch = true
  for (let i = 0; i < 30; i++) expect(ai.update(p, 0.04)).toBeUndefined()
  expect(e.state).toBe('lost')
})
it('keeps a chasing entity seed on rare transfers and enforces the arrival delay', () => {
  let attempts = 0
  for (let seed = 0; seed < 100; seed++) {
    const space = map(2417, 4, 0)
    const ai = new Encounters(space, 'normal', false)
    const e = new Entity('listener', point(eye(), 0, 4), seed)
    e.set('chase')
    ai.list = [e]
    ai.transfer(space, true)
    if (ai.nextThreat === 10) {
      attempts++
      const level = map(2417, 4)
      ai.nav.space = ai.space = level
      ai.update(eye(), 8.99)
      expect(ai.list).toHaveLength(0)
      ai.update(eye(), 1.02)
      expect(ai.list[0].seed).toBe(seed)
      expect(ai.list[0].kind).toBe('listener')
    }
  }
  expect(attempts).toBeGreaterThan(0)
  expect(attempts).toBeLessThan(20)
})

it('fits the large builds to real architecture without changing ordinary passersby', () => {
  const city = arena(10).nav,
    hall = arena(4).nav,
    tunnel = arena(5).nav
  const q = { x: 6, z: 4 }
  const sizes = new Set<string>()
  for (let seed = 0; seed < 100; seed++) {
    for (const k of ['watcher', 'dark', 'listener', 'standing'] as const) {
      const f = buildFor(hall, q, k, seed)
      expect(f).toEqual(buildFor(hall, q, k, seed))
      expect(hall.clear(q, q, f.radius, 0, f.clearance)).toBe(true)
      if (f.large) sizes.add(k)
    }
    expect(buildFor(tunnel, q, 'watcher', seed).large).toBe(false)
    expect(buildFor(city, q, 'passerby', seed).large).toBe(false)
    expect(buildFor(city, q, 'sitter', seed).large).toBe(false)
  }
  expect(sizes.size).toBe(4)
  expect(
    Math.max(
      ...[0, 2, 4, 5, 6, 7, 8, 9].map((z) => buildFor(city, { x: 6, z }, 'standing', 87).height),
    ),
  ).toBeGreaterThan(10)
})
it('can naturally place giants outside the view in the warehouse and on city streets', () => {
  const seen = new Set<string>()
  for (const l of [4, 10] as const) {
    const nav = new Navigation(map(2417, l))
    nav.sync()
    for (let i = 1; i <= 60; i++) {
      const p = { ...eye(), yaw: i * 2.4 }
      const k = l === 4 ? 'watcher' : 'standing'
      const e = place(nav, p, k, i)
      if (!e || e.form.height < (l === 4 ? 3.5 : 8)) continue
      expect(sees(nav, p, e, k, true)).toBe(false)
      expect(nav.clear(e, e, e.form.radius, 0, e.form.height)).toBe(true)
      seen.add(k)
      break
    }
  }
  expect([...seen]).toEqual(['watcher', 'standing'])
})
it('routes around a suspended obstruction that regular actors can pass under', () => {
  const tiles = new Map([
    [
      '0,0',
      {
        x: 0,
        z: 0,
        h: 6,
        cuts: [],
        lamps: [],
        solids: [],
        overhead: [{ x: 6, z: 6, w: 3, d: 0.6, a: 0, bottom: 2.83 }],
      },
    ],
  ])
  const nav = new Navigation({ tiles, seed: 1, level: 4, storey: 0 })
  nav.sync()
  const a = { x: 6, z: 2 },
    b = { x: 6, z: 10 }
  expect(nav.clear(a, b, 0.8, 0, 2.6)).toBe(true)
  expect(nav.clear(a, b, 0.8, 0, 4)).toBe(false)
  let prev = a
  for (const q of nav.route(a, b, 0.8, 850, 4)) {
    expect(nav.clear(prev, q, 0.8, 0, 4)).toBe(true)
    prev = q
  }
  expect(distance(prev, b)).toBeLessThan(0.41)
})

it('lets the Witness track a sidestep without moving, attacking, or following', () => {
  const ai = arena(),
    p = eye()
  const e = new Entity('witness', { x: 6, z: 2 }, 51)
  e.yaw = Math.PI
  ai.list = [e]
  p.step = p.sprint = p.torch = p.click = true
  p.x += 0.79
  for (let i = 0; i < 120; i++) expect(ai.update(p, 1 / 60)).toBeUndefined()
  expect(ai.list).toContain(e)
  expect(e.seen).toBe(true)
  expect(e.gaze).toBeGreaterThan(0.06)
  expect(e.stride).toBe(0)
  expect(e.enemy).toBe(false)
  expect(e.target).toBeUndefined()
  p.yaw = Math.PI
  for (let i = 0; i < 50; i++) ai.update(p, 1 / 60)
  expect(ai.list).toHaveLength(0)
  ai.list = [e]
  p.z = 7
  ai.update(p, 0.03)
  expect(ai.list).toHaveLength(0)
})
it('schedules distant Witness sightings outside the view cone when visitors are on', () => {
  const ai = arena(),
    p = eye()
  ai.nextWitness = 11
  let found = false
  for (let i = 0; i < 32; i++) {
    p.yaw = i * 0.63
    ai.time += 9
    ai.update(p, 0.05)
    const e = ai.list.find((e) => e.kind === 'witness')
    if (!e) continue
    expect(distance(p, e)).toBeGreaterThan(10)
    expect(e.observed).toBe(false)
    expect(ai.nav.sight(p, e, 1.46)).toBe(true)
    found = true
    break
  }
  expect(found).toBe(true)
  ai.configure('normal', false)
  ai.update(p, 90)
  expect(ai.list).toHaveLength(0)
})
it('previews all ten kinds in a clear patch ahead and preserves unrelated encounters', () => {
  const ai = arena(),
    p = eye()
  const natural = new Entity('sitter', { x: 2, z: 6 }, 1)
  ai.list = [natural]
  const serial = ai.serial
  for (const kind of [...hostile, ...passive]) {
    const e = spawnTest(ai, p, kind, 9, true)!
    expect(e, specimens[kind]).toBeDefined()
    expect(distance(p, e)).toBeGreaterThanOrEqual(4.99)
    expect(ai.nav.clear(e, e, e.form.radius, 0, e.form.height)).toBe(true)
    expect(sees(ai.nav, p, e, kind)).toBe(true)
    expect(ai.list).toEqual([natural, e])
    ai.update(p, 0.1)
    expect(e.stride).toBe(0)
  }
  expect(ai.serial).toBe(serial)
  clearTest(ai)
  expect(ai.list).toEqual([natural])
  const live = spawnTest(ai, p, 'watcher', 5, false)!
  expect(distance(live, p)).toBeCloseTo(5)
  ai.update(p, 0.05)
  expect(live.frozen).toBe(true)
  ai.configure('off', false)
  expect(spawnTest(ai, p, 'watcher', 9, true)).toBeUndefined()
  expect(ai.list).toHaveLength(0)
})
it('refuses a blocked view instead of placing a test actor behind the wall', () => {
  const space = map(14, 0, 1)
  space.tiles.get('0,0')!.solids.push({ x: 6, z: 9, a: 0, d: 0.3, w: 12, h: 3 })
  const ai = new Encounters(space)
  expect(spawnTest(ai, eye(), 'watcher', 9, true)).toBeUndefined()
  expect(ai.list).toHaveLength(0)
})

it('stops even long steps at a held Watcher and releases the player on retreat', () => {
  const ai = arena(),
    p = { ...eye(), contacts: new Contacts() }
  const e = new Entity('watcher', { x: p.x, z: p.z - 3 }, 118)
  e.test = 'hold'
  ai.list = [e]
  for (let i = 0; i < 8; i++) {
    ai.update(p, 0.05)
    p.contacts.reset(0, 1.8)
    for (const actor of ai.list) p.contacts.actor(actor, 0)
    move(p, 0, -7, [], () => true)
    expect(p.z - e.z).toBeCloseTo(bodyRadius(e) + RADIUS, 5)
  }
  move(p, 0, 1, [], () => true)
  expect(distance(p, e)).toBeGreaterThan(1)
  ai.configure('off', true)
  expect(ai.list).toHaveLength(0)
  p.contacts.reset(0, 1.8)
  move(p, 0, -4, [], () => true)
  expect(p.z).toBeLessThan(e.z)
})

it('keeps a moving attacker solid while allowing the existing capture lock to finish', () => {
  const ai = arena(),
    p = eye()
  p.contacts = new Contacts()
  p.contacts.reset(0, 1.8)
  p.yaw = Math.PI
  const e = new Entity('watcher', { x: p.x, z: p.z - 2 }, 118)
  ai.list = [e]
  let caught: Entity | undefined
  for (let i = 0; i < 180 && !caught; i++) {
    caught = ai.update(p, 1 / 60)
    expect(distance(e, p)).toBeGreaterThanOrEqual(RADIUS + bodyRadius(e) - 1e-6)
  }
  expect(caught).toBe(e)
})

it('slides along the body, respects tight walls and lets the player escape an overlap', () => {
  const p = { x: 0, z: 2, contacts: new Contacts() }
  p.contacts.reset(0, 1.8)
  const e = new Appearance('heavy', { x: 0, y: 0, z: 0, yaw: 0 }, 17, 1.6)
  p.contacts.appearance(e)
  const wall = { x: 0.45, z: 0, w: 0.2, d: 4, a: 0 }
  move(p, 0.9, -3, [wall], () => true)
  expect(p.x).toBeLessThanOrEqual(0.35 - RADIUS + 0.001)
  expect(p.z).toBeGreaterThan(0)
  expect(distance(e, p)).toBeGreaterThanOrEqual(creatureRadius(e) + RADIUS - 0.001)
  p.x = 0
  p.z = 0.1
  move(p, 0, 2, [], () => true)
  expect(p.z).toBeCloseTo(2.1)
  move(p, 2, -2, [], () => true)
  expect(p.x).toBeGreaterThan(1.5)
})

it('allows travel under ceiling bodies and past peeks but blocks intersecting bodies at depth', () => {
  const p = { x: 0, z: 2, contacts: new Contacts() }
  p.contacts.reset(0, 1.8)
  const e = new Appearance('spindle', { x: 0, y: 0, z: 0, yaw: 0 }, 17, 1)
  e.roof = 6
  p.contacts.appearance(e)
  const peek = new Appearance('peeker', e.site, 17, 1)
  peek.reveal = 1
  p.contacts.appearance(peek)
  move(p, 0, -4, [], () => true)
  expect(p.z).toBeCloseTo(-2)
  p.contacts.reset(-2, -1)
  p.contacts.add({ x: 0, z: 0 }, 0.4, -1.7, -1.2)
  move(p, 0, 4, [], () => true)
  expect(p.z).toBeCloseTo(-0.4 - RADIUS)
  p.z = 0
  expect(p.contacts.vertical(p, 0, -2)).toBe(false)
  expect(p.contacts.vertical(p, -2, -1)).toBe(false)
  expect(p.contacts.vertical(p, -2, -3)).toBe(true)
})

it('retimes outstanding encounters immediately and preserves arrival mercy', () => {
  const ai = new Encounters(map(2417, 0, 1), 'rare')
  ai.time = 3
  expect(ai.nextThreat).toBeCloseTo(33.6)
  ai.configure('normal', true)
  expect(ai.nextVisitor).toBeCloseTo(3 + (14.4 - 3) / 2.4)
  ai.configure('relentless', true)
  expect(ai.nextVisitor).toBeCloseTo(3 + ((14.4 - 3) * 0.48) / 2.4)
  expect(ai.nextThreat).toBeGreaterThan(ai.grace)
  ai.transfer(ai.space, false, true)
  expect(ai.nextThreat).toBeGreaterThan(30)
  ai.configure('off', true)
  ai.configure('rare', true)
  expect(ai.nextVisitor).toBeCloseTo(14.4)
})

it('increases successful spawns on matching worlds as the encounter setting rises', () => {
  const totals = []
  for (const mode of ['off', 'rare', 'normal', 'relentless'] as const) {
    const seen = new Set<Entity>(),
      visible = new Set<Entity>()
    for (const seed of [2417, 771, 4201]) {
      const ai = new Encounters(map(seed), mode),
        family = new Family(),
        p = eye()
      p.contacts = new Contacts()
      p.contacts.reset(0, 1.8)
      const field = { nav: ai.nav }
      const options = { mode, hostile: true, peekers: true, smilers: true, creatures: true }
      for (let i = 0; i < 1200; i++) {
        p.yaw = Math.sin(i * 0.016) * 2
        ai.update(p, 0.1)
        family.update(field, p, 0.1, options, ai.time < ai.grace, () => {})
        for (const a of [...ai.list, ...family.list]) {
          seen.add(a)
          if (a.observed && a.kind !== 'echo' && (!(a instanceof Appearance) || a.reveal > 0.1))
            visible.add(a)
        }
      }
    }
    const enemies = [...seen].filter((a) => a.enemy).length
    console.log(
      mode,
      seen.size,
      'spawns,',
      enemies,
      'hostile',
      visible.size,
      'in view',
      [...visible].filter((e) => e.enemy).length,
      'hostiles in view',
    )
    totals.push({ all: seen.size, enemies, visible: visible.size })
  }
  expect(totals[0].all).toBe(0)
  for (let i = 1; i < totals.length; i++) {
    expect(totals[i].all).toBeGreaterThan(totals[i - 1].all)
    expect(totals[i].visible).toBeGreaterThan(totals[i - 1].visible)
    expect(totals[i].enemies).toBeGreaterThan(totals[i - 1].enemies)
  }
}, 60000)

it('counts a full minute of active play regardless of movement, ignoring pauses and long frames', () => {
  const start = new QuietStart()
  start.advance(90000, false)
  start.advance(90000, true)
  for (let i = 0; i < 597; i++) start.advance(100, true)
  expect(start.ready).toBe(false)
  start.advance(49, true)
  expect(start.ready).toBe(false)
  start.advance(1, true)
  expect(start.ready).toBe(true)
  expect(new QuietStart().ready).toBe(false)
})

it('keeps spontaneous actors and warnings out of the opening without banking spawns', () => {
  const space = map(2417, 4)
  for (const mode of ['rare', 'normal', 'relentless'] as const) {
    const start = new QuietStart()
    const ai = new Encounters(space, mode)
    const family = new Family()
    const p = eye()
    const options = { mode, peekers: true, hostile: true, smilers: true, creatures: true }
    const emit = () => {
      throw Error('Unexpected paranormal cue')
    }
    const first = [ai.nextVisitor, ai.nextThreat, ai.nextWitness]
    for (let i = 0; i < 600; i++) {
      p.step = i < 300 && i % 4 === 0
      ai.update(p, 0.1, start.ready)
      family.update({ nav: ai.nav }, p, 0.1, options, false, emit, start.ready)
      start.advance(100, true)
    }
    expect(ai.serial).toBe(0)
    expect(ai.warning).toBe(0)
    expect(ai.list).toHaveLength(0)
    expect(family.time).toBe(0)
    expect(family.list).toHaveLength(0)
    const due = [ai.nextVisitor, ai.nextThreat, ai.nextWitness]
    due.forEach((t, i) => expect(t - ai.time).toBeCloseTo(first[i]))
    for (let i = 0; i < 380; i++) {
      ai.update(p, 0.1, start.ready)
      family.update({ nav: ai.nav }, p, 0.1, options, false, () => {}, start.ready)
    }
    expect(ai.serial).toBeGreaterThan(0)
    expect(family.time).toBeCloseTo(38)
  }
}, 15000)
