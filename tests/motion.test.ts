import { it, expect } from 'vitest'
import { Plan, start, ground, tick, nightAt, town, patch } from '../src/levels/motion/layout'
import { Company } from '../src/levels/motion/actors'
import { motionDoor, rareExit } from '../src/gen/exit'
import { Glimpse, length } from '../src/sequences/glimpse'
import { assemble } from '../src/sequences/motion'
import { move } from '../src/player/player'

it('keeps one stable site and rolls an independent Motion outcome', () => {
  let natural = 0,
    entered = 0,
    all = 0
  for (let seed = 0; seed < 1000; seed++) {
    const a = rareExit(seed),
      b = rareExit(seed),
      motion = motionDoor(seed)
    expect(a).toEqual(b)
    expect(motionDoor(seed, 'mixed')).toBe(motion)
    expect(motionDoor(seed, 'outside')).toBe(false)
    expect(motionDoor(seed, 'motion')).toBe(true)
    if (motion) all++
    if (a) {
      natural++
      if (motion) entered++
    }
  }
  expect(entered).toBe(14)
  expect(all).toBe(249)
  expect(natural).toBe(59)
  expect(Math.abs(entered / natural - 0.25)).toBeLessThan(0.075)
  expect(Math.abs(all / 1000 - 0.25)).toBeLessThan(0.04)
})
it('walks from the shops to the hills, all three rooms and the studio door for 100 seeds', () => {
  for (let seed = 0; seed < 100; seed++) {
    const p = new Plan(seed)
    expect(p.core).toEqual(town(seed))
    expect(patch(seed, -4, 3)).toEqual(patch(seed, -4, 3))
    const route = [
      start,
      { x: 2.74, z: -6 },
      { x: 2.74, z: -24 },
      { x: 0, z: -29 },
      { x: 0, z: -59.9 },
      { x: -8, z: -59.9 },
      { x: 9, z: -59.9 },
      { x: p.core.door.x, z: p.core.door.z - 0.79 },
    ]
    let previous = start
    for (const target of route) {
      p.stream(previous)
      expect(p.nav.clear(previous, target, 0.36)).toBe(true)
      const q = { ...previous }
      move(q, target.x - q.x, target.z - q.z, p.solids, () => true)
      expect(q.x).toBeCloseTo(target.x)
      expect(q.z).toBeCloseTo(target.z)
      previous = target
    }
    expect(ground(seed, previous.x, previous.z)).toBe(10)
    const q = { ...previous }
    move(q, 0, 5, p.solids, () => true)
    expect(q.z).toBeLessThan(p.core.door.z - 0.18)
  }
})
it('streams bounded neighborhoods indefinitely and preserves their colliders', () => {
  const p = new Plan(1145),
    first = p.solids
  for (let i = 0; i < 120; i++) {
    const q = { x: -79 * i, z: 112 * i }
    p.stream(q)
    expect(p.patches.size).toBe(81)
    expect(p.cells.size).toBe(324)
    expect(Number.isFinite(ground(p.seed, q.x, q.z))).toBe(true)
  }
  p.stream(start)
  expect(p.solids).toEqual(first)
})
it('skips to precisely the playable edge on every sampled frame and moves the camera between ticks', () => {
  const site = rareExit(2417, true)!
  const p = { x: site.x, z: site.z + 1, y: 1.7, yaw: 0.1, pitch: -0.2, roll: 0 }
  for (let frame = 0; frame < length * 60; frame++) {
    const g = new Glimpse(site, p, 2417)
    g.time = frame / 60
    expect(g.advance(0.6, true)).toBe(true)
    const { pose, fade } = assemble(g, 1)
    expect(pose.z - site.z + 10).toBeCloseTo(start.z)
    expect(pose.x - site.x).toBeCloseTo(start.x)
    expect(fade).toBe(1)
  }
  const g = new Glimpse(site, p, 2417)
  g.time = 5.01
  const a = assemble(g, 1)
  g.time += 1 / 60
  expect(tick(g.time)).toBe(tick(5.01))
  expect(assemble(g, 1).pose.z).toBeLessThan(a.pose.z)
})
it('keeps townsfolk passive and stalkers away in light, and drops all actors when off', () => {
  const p = new Plan(2417),
    actors = new Company()
  const player = { x: 2.88, z: 4, yaw: 0, torch: false }
  for (let t = 0; t < 8; t += 0.1) {
    expect(actors.update(p, player, t, nightAt(t), 'normal', true)).toBe(false)
    expect(
      actors.figures.every((f) => !f.enemy && Math.hypot(f.x - player.x, f.z - player.z) > 1),
    ).toBe(true)
  }
  for (let t = 105; t < 142; t += 0.09) {
    expect(actors.update(p, player, t, nightAt(t), 'relentless', true)).toBe(false)
    expect(actors.hunters.every((h) => p.nav.clear(h, h, 0.3))).toBe(true)
  }
  expect(actors.hunters.length).toBe(2)
  actors.update(p, player, 144, 1, 'off', true)
  expect(actors.figures.length + actors.hunters.length).toBe(0)
})
