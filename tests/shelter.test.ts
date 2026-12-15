import { expect, it } from 'vitest'
import { entrance, Hiding } from '../src/player/hiding'
import { Player, resolve } from '../src/player/player'
import { room } from '../src/gen/room'
import { Encounters, Entity, type Observer } from '../src/entities/encounters'
import { type Rect } from '../src/gen/types'
import { bays } from '../src/gen/cover'

it('enters and exits occupied furniture with the camera and collision position together', () => {
  for (const door of [false, true])
    for (const sign of [-1, 1])
      for (const a of [0, Math.PI / 2, -0.7]) {
        const b: Rect = {
          x: 6,
          z: 6,
          w: door ? 0.82 : 1.8,
          d: door ? 1.28 : 0.88,
          h: door ? 1.94 : 0.78,
          a,
          shelter: door ? 'locker' : 'desk',
        }
        const p = new Player()
        const u = door ? 1.1 * sign : 0,
          v = door ? 0.35 : 1.1 * sign
        p.x = 6 + u * Math.cos(a) + v * Math.sin(a)
        p.z = 6 - u * Math.sin(a) + v * Math.cos(a)
        p.yaw = a + (door ? (sign * Math.PI) / 2 : sign > 0 ? 0 : Math.PI)
        p.torch = true
        const o = { x: p.x, z: p.z }
        const h = new Hiding()
        let max = 0,
          angle = 0
        const tick = (tap: boolean) => {
          const pose = { ...p, y: 1.7 }
          h.update(
            p,
            pose,
            [b],
            1 / 60,
            tap,
            false,
            (_x, _z, r) => {
              angle = r
              max = Math.max(max, Math.abs(r))
            },
            () => {},
          )
          expect(pose.x).toBe(p.x)
          expect(pose.z).toBe(p.z)
          if (!door && resolve({ ...p }, b, 0.001)) expect(pose.y).toBeLessThan(0.59)
        }
        for (let f = 0; f < 90; f++) tick(!f)
        expect(p.torch).toBe(false)
        expect(h.hidden).toBe(true)
        expect(resolve({ ...p }, b, 0.001)).toBe(true)
        expect(max > 1.56).toBe(door)
        expect(angle).toBeCloseTo(0)
        for (let f = 0; f < 90; f++) tick(!f)
        expect(h.active).toBe(false)
        expect(p.x).toBeCloseTo(o.x)
        expect(p.z).toBeCloseTo(o.z)
        expect(angle).toBeCloseTo(0)
      }
})
it('opens the bay under the crosshair from either aisle even if standing beside its neighbour', () => {
  for (const sign of [-1, 1])
    for (const a of [0, Math.PI / 2, -0.7]) {
      const bank: Rect = { x: -12, z: 25, w: 0.84, d: 1.92, a, h: 1.97, shelter: 'locker' }
      const point = (u: number, v: number) => ({
        x: bank.x + Math.cos(a) * u + Math.sin(a) * v,
        z: bank.z - Math.sin(a) * u + Math.cos(a) * v,
      })
      const p = { ...point(1.42 * sign, 0), yaw: a + sign * (Math.PI / 2 + Math.atan(0.64)) }
      const selected = entrance(p, [bank])!
      const middle = entrance({ ...p, yaw: a + (sign * Math.PI) / 2 }, [bank])!
      const target = point(sign * 0.117, 0.64)
      expect(selected.inside.x).toBeCloseTo(target.x)
      expect(selected.inside.z).toBeCloseTo(target.z)
      expect(
        Math.hypot(selected.pivot.x - middle.pivot.x, selected.pivot.z - middle.pivot.z),
      ).toBeCloseTo(0.64)
    }
})
it('rejects a blocked door swing even when the path down the centre is open', () => {
  const bank: Rect = { x: 0, z: 0, w: 0.84, d: 0.64, a: 0, h: 1.97, shelter: 'locker' }
  const post: Rect = { x: 0.87, z: -0.302, w: 0.04, d: 0.04, a: 0 }
  const p = { x: 1.4, z: 0, yaw: Math.PI / 2 }
  expect(entrance(p, [bank])).toBeDefined()
  expect(entrance(p, [bank, post])).toBeUndefined()
})
it('reverses entry mid-swing and returns the moving door to rest', () => {
  const bank: Rect = { x: 0, z: 0, w: 0.84, d: 0.64, a: 0, h: 1.97, shelter: 'locker' }
  const p = new Player()
  Object.assign(p, { x: 1.53, z: 0, yaw: Math.PI / 2 })
  const h = new Hiding()
  const angles: number[] = []
  for (let frame = 0; frame < 78; frame++)
    h.update(
      p,
      { ...p, y: 1.7 },
      [bank],
      1 / 60,
      frame === 0 || frame === 35,
      false,
      (_x, _z, a) => angles.push(a),
      () => {},
    )
  expect(Math.max(...angles)).toBeCloseTo(Math.PI / 2)
  expect(angles.at(-1)).toBe(0)
  expect(p.x).toBeCloseTo(1.53)
  expect(h.active).toBe(false)
})
it('rejects a table through a divider or from its closed side', () => {
  const b: Rect = { x: 4, z: 4, w: 2, d: 0.86, h: 0.78, a: 0, shelter: 'desk', deskFront: 1 }
  expect(entrance({ x: 4, z: 2.99, yaw: Math.PI }, [b])).toBeUndefined()
  const p = { x: 4, z: 5.7, yaw: 0 }
  expect(entrance(p, [b])).toBeDefined()
  expect(entrance(p, [b, { x: 4, z: 5, w: 2, d: 0.1, a: 0 }])).toBeUndefined()
})
it('uses the right hinge for each bay of a generated locker, including rotated banks', () => {
  const seen = new Set<number>()
  for (let i = 0; i < 10; i++) {
    const r = room(2417, i, -1, 5, -1)
    for (const b of r.solids.filter((o) => o.shelter === 'locker')) {
      seen.add(b.a)
      for (let j = 0; j < bays(b); j++)
        for (const s of [-1, 1]) {
          const v = b.d * ((j + 0.5) / bays(b) - 0.5)
          const p = {
            x: b.x + Math.cos(b.a) * s + Math.sin(b.a) * v,
            z: b.z - Math.sin(b.a) * s + Math.cos(b.a) * v,
            yaw: b.a + (s * Math.PI) / 2,
          }
          const spot = entrance(p, [b])!
          expect(
            r.boxes.some(
              (o) =>
                o.swing &&
                Math.hypot(o.x + o.swing.dx - spot.pivot.x, o.z + o.swing.dz - spot.pivot.z) <
                  0.001,
            ),
          ).toBe(true)
        }
    }
  }
  expect(seen.size).toBe(2)
})
it.each(['bell', 'wick'] as const)(
  'breaks the %s chase when the stimulus stops and respects cover',
  (kind) => {
    const cell = { x: 0, z: 0, solids: [], lamps: [], cuts: [], h: 3 }
    const s = new Encounters({ level: 0, seed: 174, storey: 0, tiles: new Map([['0,0', cell]]) })
    s.time = 10
    s.nextThreat = s.nextVisitor = s.nextWitness = Infinity
    const e = new Entity(kind, { x: 6, z: 2 }, 123)
    const p: Observer = {
      x: 6,
      z: 7,
      eye: 1.7,
      yaw: 0,
      pitch: 0,
      half: 1,
      torch: kind === 'wick',
      moving: kind === 'bell',
      step: false,
      sprint: false,
      crouch: false,
      click: false,
      hidden: false,
    }
    s.list = [e]
    s.update(p, 0.05)
    expect(e.state).toBe('chase')
    p.torch = p.moving = false
    for (let i = 0; i < 18; i++) expect(s.update(p, 0.05)).toBeUndefined()
    expect(e.state).toBe('lost')
    p.torch = p.moving = p.hidden = true
    for (let i = 0; i < 15; i++) expect(s.update(p, 0.05)).toBeUndefined()
    expect(e.state).not.toBe('chase')
  },
)
