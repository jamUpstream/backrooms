import { findHall } from '../src/gen/halls/layout'
import { it, expect } from 'vitest'
import { Raycaster, Vector3 } from 'three/webgpu'
import { room } from '../src/gen/room'
import { wingLocation } from '../src/gen/routes'
import { grille, housing, panelRow } from '../src/gen/ceiling'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { M, SIZE, type Room } from '../src/gen/types'
import { fixtures } from './fixtureMeshes'

function example(key: Exhibit, seed = 2417) {
  const p = locateExhibit(seed, key)!
  const [x, z] = p.id.split(',').map(Number)
  expect(p.pitch).toBeGreaterThan(0.5)
  return room(seed, x, z, p.level, p.storey)
}

it('mounts the frame at the ceiling and leaves each powered and unpowered lens exposed', () => {
  for (const key of ['ceilingPanel', 'deadPanel', 'stripLight', 'twinLight'] as const) {
    const r = example(key)
    const housings = fixtures(r)(key === 'deadPanel' ? 'ceilingPanel' : key)
    expect(housings.length).toBeGreaterThan(0)
    for (const { bounds, mesh } of housings) {
      expect(bounds.max.y).toBeCloseTo(r.h, 4)
      const lenses = r.boxes.filter(
        (b) =>
          b.m === M.Diffuser && Math.hypot(b.x - mesh.position.x, b.z - mesh.position.z) < 0.11,
      )
      expect(lenses.length).toBe(key === 'twinLight' ? 2 : 1)
      for (const b of lenses) {
        const y = b.y - b.h / 2
        expect(bounds.min.y).toBeLessThan(y)
        // Trace up through the middle of each half to the back pan.
        for (const side of [-1, 1]) {
          const z = b.d * side * 0.25
          const ray = new Raycaster(
            new Vector3(b.x + z * Math.sin(b.a), y - 0.5, b.z + z * Math.cos(b.a)),
            new Vector3(0, 1, 0),
          )
          const surface = ray.intersectObject(mesh)[0]
          expect(surface.point.y).toBeGreaterThan(y + 0.01)
        }
      }
    }
  }
})

it('keeps panel placement, faults and phase paired with the seeded light over 100 seeds', () => {
  let count = 0,
    failed = 0
  for (let seed = 0; seed < 100; seed++) {
    const r = room(seed)
    for (const lamp of r.lamps) {
      if (lamp.lumens === undefined) continue
      count++
      if (!lamp.power) failed++
      const parts = r.boxes.filter((b) => b.x === lamp.x && b.z === lamp.z)
      const panel = parts.find((b) => b.m === M.Diffuser)!
      expect(parts.some((b) => b.profile === 'ceilingPanel')).toBe(true)
      expect(panel.phase).toBe(lamp.phase)
      expect(!!panel.power).toBe(!!lamp.power)
      expect(lamp.lumens).toBe(Math.round(lamp.power * 2550))
    }
  }
  expect(count).toBeGreaterThan(200)
  expect(failed).toBeGreaterThan(0)
})

it('fits each recessed grille within a ceiling tile and keeps the blades inside the rim', () => {
  for (const key of ['supplyVent', 'returnVent'] as const) {
    const r = example(key)
    const vents = fixtures(r)(key)
    expect(vents).toHaveLength(1)
    const { bounds, mesh } = vents[0]
    for (const axis of ['x', 'z'] as const) {
      const middle = mesh.position[axis] / 0.6
      expect(middle - Math.floor(middle)).toBeCloseTo(0.5, 3)
      expect(bounds.max[axis] - bounds.min[axis]).toBeCloseTo(0.58, 4)
    }
    expect(bounds.max.y).toBeCloseTo(r.h, 4)
    expect(bounds.min.y).toBeGreaterThan(r.h - 0.054)
    const heights = new Set<number>()
    for (let i = 0; i < 40; i++) {
      const ray = new Raycaster(
        new Vector3(mesh.position.x + 0.052, 1, mesh.position.z + i * 0.006),
        new Vector3(0, 1, 0),
      )
      heights.add(Math.round(1000 * ray.intersectObject(mesh)[0].point.y))
    }
    expect(heights.size).toBeGreaterThan(5)
  }
})

it('moves supply air to a free tile or omits it if the entire patch is a shaft', () => {
  const r: Room = {
    x: 0,
    z: 0,
    h: 3,
    boxes: [],
    solids: [],
    lamps: [],
    cuts: [{ x: 5.7, z: 1.5, w: 0.59, d: 0.59, ceiling: true }],
  }
  grille(r, true)
  expect(r.boxes).toHaveLength(1)
  expect(r.boxes[0].x).toBeCloseTo(5.1)
  r.cuts[0].w = r.cuts[0].d = 2
  grille(r, true)
  expect(r.boxes).toHaveLength(1)
})

it('keeps the outdoor lobby lights attached to the canopy and clear of the posts', () => {
  const hall = findHall(2417)
  const r = room(2417, hall.x + Math.floor(hall.w / 2), hall.z + hall.d, 10)
  const lights = fixtures(r)('stripLight')
  expect(lights).toHaveLength(4)
  const posts = r.solids.filter((b) => b.w === 0.29 && b.d === 0.29)
  expect(posts).toHaveLength(4)
  for (const { bounds } of lights) {
    expect(bounds.max.y).toBeCloseTo(3.5, 4)
    for (const b of posts)
      expect(b.z + b.d / 2 < bounds.min.z || b.z - b.d / 2 > bounds.max.z).toBe(true)
  }
})

it('seats the Electropolis strip on the underside of the bridge, above indoor ceiling height', () => {
  const r = room(2417, 0, 0, 6, 1)
  const [lamp] = fixtures(r)('stripLight')
  const shoe = r.boxes.find((b) => b.y === 4.872)!
  expect(lamp.bounds.max.y).toBeCloseTo(shoe.y - shoe.h / 2 + 0.003, 4)
  expect(lamp.bounds.min.y).toBeGreaterThan(r.h)
  expect(lamp.mesh.scale.y).toBeGreaterThan(0)
})

it('keeps the arcade counter strips separate from the grid across 100 seeds', () => {
  let rooms = 0,
    moved = 0
  for (let i = 0; i < 100; i++) {
    const seed = i === 0 ? 2417 : i
    const spot = wingLocation(seed, 'arcade')!
    const cx = Math.floor(spot.x / SIZE),
      cz = Math.floor(spot.z / SIZE)
    const r = room(seed, cx, cz)
    const strips = r.boxes.filter((b) => b.profile === 'stripLight')
    if (!strips.length) continue
    rooms++
    const panels = r.boxes.filter((b) => b.profile === 'ceilingPanel')
    for (const b of panels) {
      for (const other of [...strips, ...panels]) {
        if (
          other !== b &&
          Math.abs(b.x - other.x) < (b.w + other.w) / 2 + 0.01 &&
          Math.abs(b.z - other.z) < (b.d + other.d) / 2 + 0.01
        )
          throw Error('overlap on seed ' + seed)
      }
      if (Math.abs(b.z - cz * SIZE - 3.3) < 0.001) moved++
      const lens = r.boxes.find((l) => l.m === M.Diffuser && l.x === b.x && l.z === b.z)
      const lamp = r.lamps.find((l) => l.x === b.x && l.z === b.z)
      expect(lamp).toBeDefined()
      expect(lens?.phase).toBe(lamp!.phase)
    }
    if (!i) {
      expect([cx, cz]).toEqual([-1, 0])
      expect(panels.some((b) => Math.abs(b.x + 2.4) < 0.001 && Math.abs(b.z - 3.3) < 0.001)).toBe(
        true,
      )
    }
  }
  expect(rooms).toBeGreaterThan(60)
  expect(moved).toBeGreaterThan(30)
})

it('reserves unlit housings and skips a grid light if every alternative is blocked', () => {
  const r: Room = { x: 0, z: 0, h: 3, boxes: [], lamps: [], solids: [], cuts: [] }
  housing(r, 2.1, 2.1, 3, 2.9, 1.07, 0.235)
  expect(panelRow(r, 2.4, 2.1, false)).toBeCloseTo(3.3)
  r.cuts.push({ x: 2.4, z: 3.3, w: 2, d: 1, ceiling: true })
  expect(panelRow(r, 2.4, 2.1, false)).toBeCloseTo(0.9)
  r.cuts.push({ x: 2.4, z: 0.9, w: 2, d: 1, ceiling: true })
  expect(panelRow(r, 2.4, 2.1, false)).toBeUndefined()
})
