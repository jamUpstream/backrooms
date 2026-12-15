import { it, expect } from 'vitest'
import { findApproach, type Approach } from '../src/gen/approach'
import { passageAt, duct, ladderFace, openPit, terrain, TURN } from '../src/gen/routes'
import { room } from '../src/gen/room'
import { SIZE, SPAWN, type Level } from '../src/gen/types'
import { Player, resolve } from '../src/player/player'
import { Traversal, eye } from '../src/player/travel'

function sample(k: Approach, level: Level = 0, seed = 2417) {
  const point = findApproach(seed, level, 0, SPAWN, k)!
  const i = Math.floor(point.x / SIZE),
    j = Math.floor(point.z / SIZE)
  const l = passageAt(seed, i, j, level)!
  const p = Object.assign(new Player(), point)
  const r = room(seed, i, j, level)
  const t = new Traversal()
  const next = l.storey ?? 0
  const peer = passageAt(seed, i, j, l.to, next)!
  const other = room(seed, i, j, l.to, next)
  let crossed = false
  function tick(ready = true) {
    const a = crossed ? peer : l,
      deck = crossed ? next : 0
    const step = t.update(
      p,
      1 / 60,
      seed,
      a.level,
      (crossed ? other : r).solids,
      () => true,
      false,
      a,
      ready,
      deck,
    )
    if (step !== undefined) crossed = !crossed
    const pose = eye(p, seed, crossed ? l.to : level, crossed ? next : 0)
    return pose.y + (crossed ? l.offset : 0)
  }
  function go(x: number, z: number) {
    p.keys.add('KeyW')
    for (let f = 0; f < 600 && Math.hypot(x - p.x, z - p.z) > 0.025; f++) {
      p.yaw = Math.atan2(p.x - x, p.z - z)
      tick()
    }
    expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(0.03)
  }
  return { p, l, peer, t, tick, go, r, other, crossed: () => crossed }
}

for (const k of ['climb', 'descend', 'longLadder'] as const) {
  it(k + ' mounts from the open edge on W, holds, reverses, and exits without remounting', () => {
    const { p, l, peer, t, tick, crossed, r, other } = sample(k)
    const sign = ladderFace(l)
    expect(ladderFace(peer)).toBe(-sign)
    if (k === 'longLadder') expect(l.extension).toBeGreaterThan(2)
    for (const [b, c] of [
      [l, r],
      [peer, other],
    ] as const) {
      if (b.side === 1) continue
      const grips = c.boxes.filter((v) => v.round && v.w === 0.085 && v.d === 0.401)
      expect(grips.length).toBe(2)
      for (const grip of grips) {
        expect((grip.z - b.z) * ladderFace(b)).toBeCloseTo(0.62)
        const foot = c.boxes.find((o) => o.x === grip.x && o.w === 0.194 && o.d === 0.235)!
        expect(foot.y - foot.h / 2).toBeLessThanOrEqual(0)
        expect((foot.z - b.z) * ladderFace(b) - foot.d / 2).toBeGreaterThanOrEqual(0.9)
        expect(
          c.boxes.filter(
            (o) =>
              o.round &&
              o.y === 0.058 &&
              Math.abs(o.x - foot.x) < foot.w / 2 &&
              Math.abs(o.z - foot.z) < foot.d / 2,
          ),
        ).toHaveLength(4)
      }
    }
    p.keys.add('KeyW')
    for (let f = 0; f < 95; f++) tick(false)
    expect(t.active).toBe(false)
    expect((p.z - l.z) * sign).toBeGreaterThan(1.1)
    p.yaw += Math.PI
    tick()
    expect(t.active).toBe(false)
    p.yaw -= Math.PI
    for (let f = 0; f < 115; f++) tick()
    expect(t.active).toBe(true)
    p.keys.clear()
    const held = tick()
    for (let f = 0; f < 30; f++) expect(tick()).toBe(held)
    p.keys.add('KeyS')
    for (let f = 0; f < 300 && t.active; f++) tick()
    expect(t.active || crossed()).toBe(false)
    p.keys = new Set(['KeyW'])
    let last = tick()
    for (let f = 0; f < 1100 && !(!t.active && crossed()); f++) {
      const y = tick()
      if (Math.abs(y - last) > 0.05) throw Error('vertical jump on ' + k)
      last = y
    }
    expect(crossed()).toBe(true)
    expect(t.active).toBe(false)
    expect((p.z - l.z) * sign).toBeCloseTo(-1.41)
    for (let f = 0; f < 30; f++) tick()
    expect(t.active).toBe(false)
    expect((p.z - l.z) * sign).toBeLessThan(-1.9)
  })
}
it('walks switchback landings, including reversal without stepping through the separator', () => {
  for (const id of [0, 1, 3, 6] as const) {
    const { p, l, peer, go, crossed } = sample('winding', id)
    expect(l.returns && peer.returns).toBe(true)
    const { x, z, side: s } = l
    const route = [
      [x + TURN.x, z + s * 0.35],
      [x + TURN.x, z + s * 4.2],
      [x, z + s * 4.2],
      [x, z - s * 4.2],
      [x + TURN.x, z - s * 4.2],
      [x + TURN.x, z - s * 0.35],
    ]
    for (const [a, b] of route) go(a, b)
    expect(crossed()).toBe(true)
    for (const [a, b] of route.reverse()) go(a, b)
    expect(crossed()).toBe(false)
    expect(terrain(2417, id, p.x, p.z)).toBe(0)
  }
})
it('can release crouch inside a six-cell duct, reach the next side and turn back', () => {
  const { p, l, t, go, crossed } = sample('longVent')
  const cells = duct(l)
  expect(cells.length).toBe(6)
  const start = { x: p.x, z: p.z }
  p.keys.add('KeyC')
  for (const c of [...cells].reverse()) {
    go(c.x, c.z)
    p.keys.delete('KeyC')
    expect(t.low).toBe(true)
  }
  go(l.x, l.z - l.side * 0.46)
  expect(crossed()).toBe(true)
  for (const c of cells) go(c.x, c.z)
  go(start.x, start.z)
  expect(crossed() || t.low).toBe(false)
})
it('selects reproducible, unobstructed dry and wet landings from all eleven environments over 100 seeds', () => {
  for (let id = 0; id < 11; id++) {
    const level = id as Level
    const destinations = new Set<number>()
    for (let seed = 0; seed < 100; seed++) {
      const deck = (seed % 5) - 2
      const a = findApproach(seed, level, deck, SPAWN, 'plunge')!
      const x = Math.floor(a.x / SIZE),
        z = Math.floor(a.z / SIZE)
      const b = openPit(seed, x, z, level, deck)!
      const p = b.landing
      expect(openPit(seed, x, z, level, deck)).toEqual(b)
      expect(Math.hypot(x * 12 + b.x - SPAWN.x, z * 12 + b.z - SPAWN.z)).toBeGreaterThan(52)
      const from = room(seed, x, z, level, deck)
      expect(from.solids.find((v) => v.plunge)?.plunge).toEqual(p)
      const r = room(seed, 0, Math.floor(p.z / SIZE), p.level, p.storey)
      if (
        r.solids.some((s) => resolve({ ...p }, s, 0.36)) ||
        terrain(seed, p.level, p.x, p.z, p.storey) !== 0
      )
        throw Error('unsafe landing ' + JSON.stringify({ level, seed, p }))
      if (level === p.level) expect(p.storey).toBe(deck - 1)
      destinations.add(p.level)
    }
    expect(destinations.size).toBeGreaterThan(2)
  }
  expect(openPit(2417, 0, -5, 0)?.landing.level).toBe(1)
})
