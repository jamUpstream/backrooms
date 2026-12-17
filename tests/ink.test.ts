import { expect, it } from 'vitest'
import { M, type Box } from '../src/gen/types'
import { locateExhibit } from '../src/gen/showcase'
import { room } from '../src/gen/room'
import { Bindings } from '../src/player/bindings'
import { Pack, markerSupply, supply } from '../src/player/supplies'
import { aimInk, cross, extend, validMarks, maxMarks } from '../src/player/ink'

const eye = { x: 0, y: 1.63, z: 1.5 }
const dir = { x: 0, y: 0, z: -1 }
const wall: Box = { x: 0, y: 1.5, z: 0, w: 3, d: 0.2, h: 3, a: 0, m: M.Paper, color: 0 }

it('places a pen on the tray and repeatable clear floor drops without replacing supplies', () => {
  for (let seed = 1; seed <= 24; seed++)
    for (const key of ['marker', 'dryBoard'] as const) {
      const p = locateExhibit(seed, key)!
      const [x, z] = p.id.split(',').map(Number)
      const r = room(seed, x, z, p.level, p.storey)
      const pen = markerSupply(seed, r)!
      expect(pen.kind).toBe(3)
      expect(markerSupply(seed, room(seed, x, z, p.level, p.storey))).toEqual(pen)
      if (key === 'marker') {
        expect(supply(seed, r)).toBeUndefined()
        expect(pen.y).toBe(0.005)
      } else {
        const board = r.boxes.find((b) => b.profile === 'dryBoard')!
        expect(pen.y).toBeCloseTo(board.y - 0.61)
        expect(Math.hypot(pen.x - board.x, pen.z - board.z)).toBeCloseTo(0.096)
        const hit = aimInk(
          r.solids,
          [board],
          { x: p.x, y: board.y, z: p.z },
          {
            x: -Math.sin(p.yaw),
            y: 0,
            z: -Math.cos(p.yaw),
          },
        )!
        expect(Math.hypot(hit.x - board.x, hit.z - board.z)).toBeCloseTo(0.0575, 5)
      }
    }
})

it('aims at the nearest real face, including rotated sides, rejects doors and limits reach', () => {
  for (const a of [0, 0.3, Math.PI / 2, -Math.PI / 3, Math.PI]) {
    const c = Math.cos(a),
      s = Math.sin(a)
    const h = aimInk([{ ...wall, a }], [], { x: s, y: 1.6, z: c }, { x: -s, y: 0, z: -c })!
    expect(h.yaw).toBeCloseTo(a)
    expect(h.x).toBeCloseTo(s * 0.1)
    expect(h.z).toBeCloseTo(c * 0.1)
  }
  const side = aimInk([wall], [], { x: 2, y: 1.6, z: 0 }, { x: -1, y: 0, z: 0 })!
  expect(side.x).toBeCloseTo(1.5)
  expect(side.yaw).toBeCloseTo(Math.PI / 2)
  expect(aimInk([wall, { ...wall, z: 0.6, gate: true }], [], eye, dir)).toBeUndefined()
  expect(aimInk([wall], [], { ...eye, z: 2.1 }, dir)).toBeUndefined()
  expect(aimInk([wall], [], { ...eye, x: 1.49 }, dir)).toBeUndefined()
  expect(cross(aimInk([wall], [], { ...eye, x: 1.45 }, dir)!, 0, 0).radius).toBeLessThan(0.05)
})

it('keeps quick taps, draws in the local plane and ends at a gap or corner', () => {
  const hit = aimInk([wall], [], eye, dir)!
  const m = cross(hit, 3, -1)
  expect(extend(m, { ...hit, x: 0.003 })).toBe('wait')
  expect(m.radius).toBeGreaterThan(0)
  expect(extend(m, { ...hit, x: 0.2, y: hit.y - 0.05 })).toBe('draw')
  expect(extend(m, { ...hit, yaw: 1 })).toBe('end')
  expect(extend(m, { ...hit, z: 0.4 })).toBe('end')
  expect(extend(m, { ...hit, x: 0.8 })).toBe('end')
  expect(m.points).toEqual([0, 0, 200, -50])
  expect(validMarks([m])).toBe(true)
  expect(validMarks([{ ...m, points: [0, 0, 1000, 0] }])).toBe(false)
  expect(validMarks(Array(maxMarks + 1).fill(m))).toBe(false)
})

it('keeps the marker and strokes in the same pack without consuming a slot', () => {
  const pack = Pack.load('[[],[2],[3,4]]')
  const pen = { ...eye, id: 'marker', kind: 3, page: 0 }
  expect(pack.take(pen)).toBe(true)
  expect(pack.take(pen)).toBe(false)
  pack.marks.push(cross(aimInk([wall], [], eye, dir)!, 7, -2))
  const restored = Pack.load(pack.save())
  expect(restored.marker).toBe(true)
  expect(locateExhibit(2417, 'marker', undefined, restored.taken)).toBeUndefined()
  expect(restored.count).toEqual([3, 4])
  expect([...restored.pages]).toEqual([2])
  expect(restored.marks).toEqual(pack.marks)
  expect(new Pack().marks).toEqual([])
})

it('respects older remaps of M and restores new marker shortcuts', () => {
  const keys = new Bindings(true)
  const old = keys.slots.slice(0, -1)
  old[0] = 'KeyM'
  keys.restore(old)
  expect(keys.action('KeyM')).toBe('KeyW')
  expect(keys.physical('KeyM')).toBe('KeyW')
  keys.assign(keys.keys.indexOf('KeyM'), 'KeyB')
  const next = new Bindings(true)
  next.restore(keys.slots)
  expect(next.slots).toEqual(keys.slots)
})
