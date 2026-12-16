import { it, expect } from 'vitest'
import { samples } from '../src/audio/entities/whispers'
import { previews, preview } from '../src/entities/creatures/preview'
import { Navigation, distance, type Cell } from '../src/ai/navigation'
import { refuge } from '../src/ai/refuge'
import { Family, Appearance, type Options } from '../src/entities/peekers/family'
import { inView, findSite, darkEnough, type Species } from '../src/entities/peekers/sites'
import { type Observer } from '../src/entities/encounters'
import { JumpscareManager, comfort, envelope, sting } from '../src/jumpscares/manager'
import { heavy, spindle, wallGrip } from '../src/entities/creatures/rig'
import { norm, offset } from '../src/anim/skeleton'
import { Disturbance } from '../src/entities/disturbance'
const config: Options = {
  mode: 'normal',
  peekers: false,
  smilers: true,
  creatures: true,
  hostile: true,
}
function setup() {
  const tiles = new Map<string, Cell>()
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++)
      tiles.set(i + ',' + j, { x: i * 12, z: j * 12, h: 6.1, cuts: [], solids: [], lamps: [] })
  const nav = new Navigation({ tiles, seed: 177, level: 0, storey: 0 })
  nav.sync()
  const p: Observer = {
    x: 6,
    z: 6,
    eye: 1.4,
    yaw: 0,
    pitch: 0,
    half: 1,
    torch: false,
    hidden: false,
    step: false,
    click: false,
    crouch: false,
    sprint: false,
  }
  const family = new Family()
  const cues: string[] = []
  function step(mercy = false) {
    return family.update({ nav }, p, 0.05, config, mercy, (_, c) => cues.push(c))
  }
  step()
  function actor(k: Species, d: number) {
    const e = new Appearance(k, { x: p.x, z: p.z - d, y: 0, yaw: Math.PI }, 42, 1)
    e.roof = 6.1
    family.list.push(e)
    return e
  }
  return { nav, p, family, actor, step, cues }
}
const kinds: Species[] = ['smiler', 'hunter', 'follower', 'spindle', 'heavy']
it('previews each new actor in light during mercy without enabling live AI', () => {
  for (const k of previews) {
    const { family, p, nav, step, cues } = setup()
    const tile = nav.tile(p)!
    tile.lamps.push({ x: 6, z: 1, y: 2, power: 4, phase: 0 })
    const staged = preview({ nav }, p, k, 2417, 5)!
    expect(staged.range).toBeCloseTo(5)
    const e = staged.actor
    expect(darkEnough({ nav }, e)).toBe(false)
    expect(e.test).toBe('hold')
    expect(e.species).toBe(k)
    family.list.push(e)
    for (let i = 0; i < 70; i++) expect(step(true)).toBeUndefined()
    expect(family.list).toContain(e)
    expect(e.stride).toBeCloseTo(0.18 * e.scale)
    expect(cues).toHaveLength(0)
    family.configure({ ...config, mode: 'off' })
    expect(family.list).toHaveLength(0)
    for (const cell of nav.space.tiles.values()) cell.h = 1
    expect(preview({ nav }, p, k, 2417, 5)).toBeUndefined()
  }
})
it('Bacteria calls once, howls on pursuit and stops mid-lunge under observation', () => {
  const { p, step, cues, actor } = setup()
  const e = actor('spindle', 10)
  for (let i = 0; i < 45; i++) step()
  expect(cues).toEqual(['call'])
  p.yaw = Math.PI
  for (let i = 0; i < 6; i++) step()
  expect(cues).toContain('howl')
  expect(e.surgeUntil).toBeGreaterThan(e.age)
  const stride = e.stride
  expect(stride).toBeGreaterThan(0.5)
  p.yaw = 0
  for (let i = 0; i < 10; i++) step()
  expect(e.stride).toBe(stride)
  p.yaw = Math.PI
  for (let i = 0; i < 6; i++) step()
  expect(cues.filter((c) => c === 'howl')).toHaveLength(1)
  for (const cue of ['call', 'howl'] as const) {
    const data = samples(e.seed, cue)
    expect(data.every(Number.isFinite)).toBe(true)
    const copy = samples(e.seed, cue)
    expect(data.every((v, i) => v === copy[i])).toBe(true)
    const peak = Math.max(...data.map(Math.abs))
    expect(peak).toBeGreaterThan(0.1)
    expect(peak).toBeLessThan(0.9)
  }
})
it('ground Bacteria follows on sight in lit rooms until the beam holds it back', () => {
  const { nav, p, step, actor, family } = setup()
  const e = actor('spindle', 9)
  e.roof = undefined
  nav.tile(p)!.lamps.push({ x: 6, z: 5, y: 2, power: 4, phase: 0 })
  expect(darkEnough({ nav }, p)).toBe(false)
  p.pitch = Math.atan2(2.16 - p.eye, 9)
  for (let i = 0; i < 10; i++) step()
  expect(e.observed).toBe(true)
  expect(e.stride).toBeGreaterThan(0)
  const d = distance(e, p)
  p.torch = true
  for (let i = 0; i < 40; i++) step()
  expect(distance(e, p)).toBe(d)
  for (let i = 0; i < 8; i++) step()
  expect(e.state).toBe('retreat')
  expect(distance(e, p)).toBeGreaterThan(d)
  for (let i = 0; i < 40; i++) step()
  expect(family.list).not.toContain(e)
})
it('selects both supports from the seed and fits the larger Heavy under the ceiling', () => {
  const { nav, p } = setup()
  const modes = new Set<boolean>()
  for (let seed = 1; seed <= 100; seed++) {
    const get = () => new Family().spawn({ nav }, p, 'spindle', seed)!
    const e = get()
    expect(get().roof).toBe(e.roof)
    modes.add(e.roof === undefined)
    const h = new Family().spawn({ nav }, p, 'heavy', seed)!
    expect(h.scale).toBeGreaterThanOrEqual(1.12)
    expect(h.form.height).toBeLessThanOrEqual(nav.tile(h)!.h)
  }
  expect(modes.size).toBe(2)
  for (const c of nav.space.tiles.values()) c.h = 2.65
  const h = preview({ nav }, p, 'heavy', 88, 5)!.actor
  expect(h.form.height).toBeLessThan(2.65)
  expect(h.scale).toBeGreaterThanOrEqual(1.12)
})
it('repeats sizes, routes and blind-side spawns with a way out', () => {
  const { nav, p } = setup()
  for (const k of kinds)
    for (let seed = 1; seed <= 100; seed++) {
      const a = new Family().spawn({ nav }, p, k, seed)!
      const b = new Family().spawn({ nav }, p, k, seed)!
      expect(a.site).toEqual(b.site)
      expect(a.scale).toBe(b.scale)
      expect(inView(p, a, a.form.radius)).toBe(false)
      if (a.enemy) {
        expect(distance(a, p)).toBeGreaterThan(25)
        expect(a.escape).toBeDefined()
      }
    }
})
it('honours independent groups, mercy and the Smiler cap on the live scheduler', () => {
  const { family, step, actor } = setup()
  for (let i = 0; i < 2400; i++) {
    step(true)
    if (family.list.length > 2 || family.list.some((e) => e.enemy))
      throw Error('Mercy or cap bypass')
  }
  expect(family.list.some((e) => e.species === 'follower' || e.species === 'smiler')).toBe(true)
  actor('spindle', 12)
  actor('heavy', 14)
  family.configure({ ...config, smilers: false })
  expect(family.list.map((e) => e.species)).toEqual(['spindle', 'heavy'])
  family.configure({ ...config, creatures: false })
  expect(family.list.length).toBe(0)
  actor('smiler', 11)
  family.configure({ ...config, mode: 'off' })
  expect(family.list.length).toBe(0)
})
it('requires darkness at spawn and every step and drives Smilers away with the beam', () => {
  for (const k of ['smiler', 'hunter', 'follower'] as const) {
    const { p, nav, step, actor, family } = setup()
    const e = actor(k, 9)
    p.torch = true
    for (let i = 0; i < 14; i++) step()
    if (k === 'smiler') expect(family.list).not.toContain(e)
    else expect(distance(e, p)).toBeGreaterThan(9)
    p.torch = false
    for (const cell of nav.space.tiles.values()) {
      for (let x = 1; x < 12; x += 3)
        for (let z = 1; z < 12; z += 3)
          cell.lamps.push({ x: cell.x + x, z: cell.z + z, y: 2, power: 5, phase: 0 })
    }
    expect(findSite({ nav }, k, p, 4, 1)).toBeUndefined()
    step()
    expect(family.list).not.toContain(e)
  }
  const { p, nav, step, actor } = setup()
  const e = actor('hunter', 8)
  nav.tile(p)!.lamps.push({ x: 6, z: 5, y: 2, power: 1, phase: 0 })
  for (let i = 0; i < 200; i++) {
    step()
    if (!darkEnough({ nav }, e)) throw Error('crossed light boundary')
  }
})
it('interrupts the attack timer on beam, hiding, light, range loss or mercy', () => {
  const { step, p, actor, cues, nav } = setup()
  const e = actor('hunter', 1.6)
  for (const interrupt of ['beam', 'hide', 'lamp', 'range']) {
    e.z = p.z - 1.6
    for (let i = 0; i < 50; i++) expect(step()).toBeUndefined()
    p.torch = interrupt === 'beam'
    p.hidden = interrupt === 'hide'
    if (interrupt === 'lamp') nav.tile(p)!.lamps.push({ ...p, y: 1, power: 0.42, phase: 0 })
    if (interrupt === 'range') e.z = p.z - 4
    step()
    expect(e.lock).toBe(0)
    p.torch = p.hidden = false
    nav.tile(p)!.lamps = []
  }
  e.z = p.z - 1.6
  for (let i = 0; i < 52; i++) expect(step()).toBeUndefined()
  expect(step()).toBe(e)
  expect(cues).toContain('pulse')
  expect(cues).toContain('giggle')
  expect(step(true)).toBeUndefined()
})
it('routes the old face separately and blocks repeat, cutscene and mercy scares', () => {
  const manager = new JumpscareManager()
  for (const k of ['follower', 'smiler', 'heavy', 'spindle'])
    expect(manager.start(k, 'full', 1, false, false)).toBe(false)
  expect(manager.start('hunter', 'full', 1, true, false)).toBe(false)
  expect(manager.start('hunter', 'full', 1, false, true)).toBe(false)
  expect(manager.start('hunter', 'full', 1, false, false)).toBe(true)
  manager.tick(89.99)
  expect(manager.start('hunter', 'full', 1, false, false)).toBe(false)
  manager.tick(0.02)
  expect(manager.start('disturbance', 'full', 1, false, false)).toBe(true)
  expect(manager.active?.kind).toBe('face')
  // Exercise a fresh qualifying tile with the normal timer already expired.
  const event = new Disturbance()
  event.update(25, { x: 1, z: 1 }, [], 1, true, true, true)
  event.update(0.15, { x: 2, z: 1 }, [], 6, true, true, true)
  expect(event.update(0.2, { x: 2, z: 1 }, [], 6, true, true, true)).toBe(true)
  expect(event.image).toBeGreaterThan(0)
})
it('limits sting samples, uses a monotone dim and one visibility pulse, and recovers outside all threats', () => {
  expect(comfort('full', false, true)).toBe('reduced')
  expect(comfort('full', true, false)).toBe('off')
  for (const mode of ['off', 'reduced', 'full'] as const) {
    const manager = new JumpscareManager()
    manager.start('hunter', mode, 42, false, false)
    const a = manager.active!
    expect(a.length).toBeLessThanOrEqual(3)
    expect(a.length).toBe(mode === 'full' ? 2.42 : mode === 'reduced' ? 1.36 : 1.05)
    let pulses = 0,
      previous = 0,
      dim = 0,
      cues = 0
    for (let i = 0; i < 360; i++) {
      const frame = envelope(a.time / a.length, mode)
      if (frame.alpha > 0 && previous === 0) pulses++
      if (frame.dim < dim || frame.dim - dim > 0.035) throw Error('discontinuous fade')
      previous = frame.alpha
      dim = frame.dim
      if (manager.tick(1 / 120) === 'sting') cues++
    }
    expect(pulses).toBe(mode === 'off' ? 0 : 1)
    expect(cues).toBe(pulses)
    expect(manager.active).toBeUndefined()
    for (let i = 0; i < 16; i++)
      expect(Math.max(...sting(i, mode).map(Math.abs))).toBeCloseTo(
        mode === 'full' ? 0.32 : mode === 'reduced' ? 0.105 : 0,
        5,
      )
  }
  const { p, nav, actor } = setup(),
    enemies = [actor('spindle', 20), actor('hunter', 1.5), actor('heavy', 36)]
  const r = refuge(nav.space, p, enemies, 1)
  for (const e of enemies) expect(distance(r, e)).toBeGreaterThan(40)
})
it('keeps the Spindle still in sight and shakes a Heavy by stopping or hiding', () => {
  const { p, step, actor } = setup()
  const spider = actor('spindle', 8)
  for (let i = 0; i < 45; i++) step()
  expect(spider.stride).toBe(0)
  p.yaw = Math.PI
  for (let i = 0; i < 12; i++) step()
  expect(spider.stride).toBeGreaterThan(0)
  for (const hidden of [false, true]) {
    const { actor, p, step } = setup()
    const h = actor('heavy', 15)
    p.moving = true
    step()
    expect(h.state).toBe('chase')
    p.moving = false
    p.hidden = hidden
    for (let i = 0; i < 60; i++) step()
    expect(h.state).toBe('lost')
  }
})
it('rattles the latch before reaching for the occupied door', () => {
  const { p, actor, step, cues } = setup()
  const h = actor('heavy', 1.25)
  p.hidden = true
  p.locker = { inside: p, wait: { x: 6, z: 5 }, face: 0 }
  for (let i = 0; i < 25; i++) step()
  expect(cues).toContain('rattle')
  expect(h.reach).toBe(0)
  for (let i = 0; i < 22; i++) step()
  expect(h.reach).toBe(1)
  expect(h.inspectTime).toBeGreaterThan(2.2)
})
it('preserves all links and ceiling and wall grips over ten simulated minutes', () => {
  const { nav, actor } = setup()
  const e = actor('spindle', 3)
  e.yaw = 0
  nav.tile(e)!.solids.push({ x: 7.4, z: 3, w: 0.2, d: 3, h: 6.1, a: 0 })
  const contact = wallGrip(e, nav)!
  expect(contact.x).toBeCloseTo(1.3)
  const walking = (stride: number, t: number, reach = 0, _wall?: typeof contact) =>
    spindle(stride, t, reach, undefined, true)
  for (const fn of [heavy, spindle, walking]) {
    const rest = fn(0, 0, 0, contact).bones.map(({ a, b }) => norm(offset(b, a)))
    for (let i = 0; i < 36000; i++) {
      const scale = 0.6 + (i % 15) * 0.1,
        t = i / 60
      e.stride = t * 1.35
      const pin = wallGrip(e, nav)!
      if (!pin || Math.abs(6 + pin.x - 7.3) > 1e-7 || pin.y > e.roof!)
        throw Error('wall grip missed')
      const pose = fn(e.stride, t, 0.5 + 0.5 * Math.sin(t), pin)
      if (fn === walking && Math.abs(Math.min(...pose.feet.map((f) => f.y)) - 0.012) > 1e-7)
        throw Error('Foot lost ground')
      const joints = new Set([pose.root])
      pose.bones.forEach(({ a, b }, n) => {
        if (
          !joints.has(a) ||
          Math.abs(norm(offset(b, a)) * scale - rest[n] * scale) > 0.02 * rest[n] * scale
        )
          throw Error('link ' + [fn.name, i, n, norm(offset(b, a)), rest[n]])
        joints.add(b)
      })
      if (
        fn === spindle &&
        (!pose.palms.length ||
          pose.palms.some((p) => Math.abs(p.y - 2.79) > 1e-8) ||
          pose.tips[0] !== pin)
      )
        throw Error('Grip lost')
    }
  }
}, 15000)
