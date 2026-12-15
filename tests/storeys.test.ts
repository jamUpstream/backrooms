import { expect, it } from 'vitest'
import { passageAt, nearest, layerTag, terrain, floorSeed } from '../src/gen/routes'
import { room } from '../src/gen/room'
import { type Level, SIZE } from '../src/gen/types'
import { officePlan, plans } from '../src/gen/office'
import { objects } from '../src/gen/misplaced'
import { Traversal } from '../src/player/travel'
import { Player, resolve } from '../src/player/player'

it('pairs each internal flight across storeys while preserving the level and seed', () => {
  for (let seed = 0; seed < 100; seed++)
    for (let i = 0; i < 11; i++)
      for (let floor = -3; floor <= 3; floor++) {
        const level = i as Level
        const ways = new Set<number>()
        for (const [x, z] of [
          [2, 0],
          [-2, 0],
          [0, 2],
          [2, 2],
          [-3, -3],
        ]) {
          const a = passageAt(seed, x, z, level, floor)!
          const b = passageAt(seed, x, z, level, a.storey)!
          if (
            a.to !== level ||
            b.to !== level ||
            a.storey === undefined ||
            Math.abs(a.storey - floor) !== 1 ||
            b.storey !== floor ||
            a.offset !== -b.offset ||
            a.side !== -b.side ||
            a.kind !== b.kind ||
            layerTag(level, floor) === layerTag(level, a.storey)
          )
            throw Error('Orphaned stair or ladder')
          if (nearest(seed, a.x, a.z, level, 22, floor)?.storey !== a.storey)
            throw Error('Wrong active passage')
          ways.add(Math.sign(a.offset))
        }
        if (ways.size !== 2) throw Error('Missing direction')
      }
})
it('walks a same-level flight in either direction and reverses without an eye-height jump', () => {
  for (const level of [3, 7] as const) {
    const seed = 2417
    const first = passageAt(seed, 0, -1, level, 0)!
    const p = new Player(),
      travel = new Traversal()
    p.x = first.x
    p.z = first.z + first.side * 5.19
    p.yaw = first.side === 1 ? 0 : Math.PI
    let floor = 0
    const rooms = [room(seed, 0, -1, level), room(seed, 0, -1, level, first.storey)]
    const y = () => terrain(seed, level, p.x, p.z, floor) + (floor ? first.offset : 0)
    for (const key of ['KeyW', 'KeyS']) {
      p.keys = new Set([key])
      for (let i = 0; i < 335; i++) {
        const prev = y(),
          l = passageAt(seed, 0, -1, level, floor)!
        const next = travel.update(
          p,
          1 / 60,
          seed,
          level,
          rooms[Number(floor !== 0)].solids,
          () => true,
          false,
          l,
          true,
        )
        if (next !== undefined) {
          expect(next).toBe(level)
          floor = l.storey!
        }
        expect(Math.abs(y() - prev)).toBeLessThan(0.018)
      }
      expect(floor).toBe(key === 'KeyW' ? first.storey : 0)
    }
  }
})
it('changes the office architecture and keeps every adjacent plan different', () => {
  const found = new Set<string>()
  for (let x = -12; x < 12; x++)
    for (let z = -12; z < 12; z++) {
      const plan = officePlan(2417, x, z)
      expect(plan).not.toBe(officePlan(2417, x + 1, z))
      expect(plan).not.toBe(officePlan(2417, x, z + 1))
      found.add(plan)
    }
  expect(found.size).toEqual(plans.length)
  expect(floorSeed(2417, 0)).toBe(2417)
  expect(room(2417, 0, 0, 7, 1).boxes).not.toEqual(room(2417, 0, 0, 7, 0).boxes)
})
it('scatters reproducible objects away from passages and out of the spawn path', () => {
  const found = new Set<string>()
  for (let x = -16; x < 16; x++)
    for (let z = -16; z < 16; z++) {
      const r = room(2417, x, z, 7)
      if (!r.oddity) continue
      const b = r.solids.at(-1)!
      expect(passageAt(2417, x, z, 7)).toBeUndefined()
      expect(r.oddity).toBe(room(2417, x, z, 7).oddity)
      expect(r.solids.slice(0, -1).some((o) => resolve({ ...b }, o, 0.86))).toBe(false)
      if (x === 0) expect(Math.abs(SIZE / 2 - b.x) - b.w / 2).toBeGreaterThan(0.34)
      found.add(r.oddity)
    }
  expect(room(2417, 0, 0, 7).oddity).toBe('ball')
  expect(found).toEqual(new Set(objects))
})

it('can back down a ladder after the eye passes into the upper Yellow Rooms', () => {
  const p = new Player(),
    t = new Traversal()
  const route = passageAt(2417, 0, 2, 0)!
  p.x = route.x
  p.z = route.z + 1.41
  const rooms = [room(2417, 0, 2, 0), room(2417, 0, 2, 0, 1)]
  let floor = 0
  function tick() {
    const slot = passageAt(2417, 0, 2, 0, floor)!
    const to = t.update(p, 1 / 60, 2417, 0, rooms[floor].solids, () => true, false, slot, true)
    p.keys.delete('Space')
    if (to !== undefined) {
      expect(to).toBe(0)
      floor = slot.storey!
    }
  }
  p.keys = new Set(['Space', 'KeyW'])
  for (let i = 0; i < 200 && floor === 0; i++) tick()
  expect(floor).toBe(1)
  const y = p.eye
  p.keys.clear()
  for (let i = 0; i < 20; i++) tick()
  expect(p.eye).toBe(y)
  p.keys.add('KeyS')
  for (let i = 0; i < 280 && t.active; i++) tick()
  expect(floor).toBe(0)
  expect(t.active).toBe(false)
  expect(p.z).toBeCloseTo(route.z + 1.41)
})
