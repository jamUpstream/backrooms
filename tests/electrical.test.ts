import { it, expect } from 'vitest'
import { Raycaster, Vector3 } from 'three/webgpu'
import { room } from '../src/gen/room'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { SIZE } from '../src/gen/types'
import { fixtures } from './fixtureMeshes'

function visit(seed: number, key: Exhibit) {
  const p = locateExhibit(seed, key)!
  const [x, z] = p.id.split(',').map(Number)
  return room(seed, x, z, p.level)
}

it('keeps the aisle, pilot lamps and feed connections in both cabinet orientations over 100 seeds', () => {
  const sides = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const r = visit(seed, 'cabinet')
    const cabinets = r.boxes.filter((b) => b.profile === 'switchboard')
    expect(cabinets.length).toBeGreaterThan(0)
    for (const c of cabinets) {
      const side = Math.sign(c.a)
      sides.add(side)
      expect(Math.sign(r.x * SIZE + 6 - c.x)).toBe(side)
      expect(r.solids).toContainEqual({ x: c.x, z: c.z, a: 0, w: 0.67, d: 1.61, h: 2.04 })
      const wall = r.solids.find((s) => s.w === 1.3 && Math.abs(s.x - c.x) < 1)!
      expect(Math.abs(wall.x - c.x) - wall.w / 2).toBeCloseTo(0.33)
      for (const v of [-1, 1]) {
        const z = c.z + v * 0.395
        const feed = r.boxes.find(
          (b) => b.round && b.w === 0.082 && Math.abs(b.z - z) < 1e-5 && Math.abs(b.x - c.x) < 0.1,
        )!
        expect(feed.x - c.x).toBeCloseTo(side * 0.02)
        const trunk = r.boxes.find((b) => b.x === feed.x && b.round && !b.pitch && b.d === 11.56)!
        expect(feed.y + feed.d / 2).toBeCloseTo(trunk.y)
        expect(feed.y - feed.d / 2).toBeLessThan(2.092)
        const lamp = r.boxes.find(
          (b) => b.power === 0.19 && Math.abs(b.z - z) < 1e-5 && Math.abs(b.x - c.x) < 0.6,
        )
        const row = Math.round((c.z - SIZE * r.z - 3.18) / 1.84)
        expect(!!lamp).toBe(v === 1 && row % 2 === 0)
        if (lamp) {
          expect(lamp.x - c.x).toBeCloseTo(side * 0.46)
          expect(lamp.y).toBeCloseTo(1.256)
        }
      }
    }
  }
  expect(sides.size).toBe(2)
})

it('holds the meter pointers on the graduations and repeats the breaker pattern for a seed', () => {
  const variants = new Set<string>()
  const readings = new Set<number>()
  for (let seed = 0; seed < 12; seed++) {
    const r = visit(seed, 'meter')
    const meters = r.boxes.filter((b) => b.profile === 'ammeter')
    const needles = r.boxes.filter((b) => b.color === 0xa31f11)
    const trays = r.boxes.filter((b) => b.profile === 'breakers' || b.profile === 'breakerTrip')
    expect(needles).toHaveLength(meters.length)
    expect(trays).toHaveLength(meters.length)
    for (const [i, b] of meters.entries()) {
      const p = needles[i]
      const dy = (-Math.sin(p.pitch!) * p.d) / 2,
        dz = (Math.cos(p.pitch!) * p.d) / 2
      expect(p.y - dy).toBeCloseTo(b.y, 5)
      expect(p.z - dz).toBeCloseTo(b.z, 5)
      expect(Math.hypot(2 * dy + 0.055, 2 * dz)).toBeCloseTo(0.155, 5)
      expect(Math.abs(Math.atan2(2 * dz, 2 * dy + 0.055))).toBeLessThan(0.86)
      variants.add(trays[i].profile!)
      readings.add(p.pitch!)
    }
    const repeat = visit(seed, 'meter').boxes
    expect(repeat.filter((b) => b.color === 0xa31f11)).toEqual(needles)
    expect(repeat.filter((b) => b.profile === 'breakers' || b.profile === 'breakerTrip')).toEqual(
      trays,
    )
  }
  expect(variants.size).toBe(2)
  expect(readings.size).toBeGreaterThan(10)
})

it('seats every rendered instrument against its door and plants the casing on the floor', () => {
  const models = fixtures(visit(2417, 'cabinet'))
  const cabinets = models('switchboard')
  const modules = [...models('ammeter'), ...models('breakers'), ...models('breakerTrip')]
  expect(modules).toHaveLength(cabinets.length * 4)
  for (const { mesh, bounds } of modules) {
    const p = mesh.position
    const c = cabinets.find(
      (c) => Math.abs(c.mesh.position.z - p.z) < 0.4 && Math.abs(c.mesh.position.x - p.x) < 0.4,
    )!
    const side = Math.sign(p.x - c.mesh.position.x)
    const direction = new Vector3(-side, 0, 0)
    const hit = new Raycaster(
      p.clone().addScaledVector(direction, -0.25),
      direction,
    ).intersectObject(c.mesh)[0]
    expect(hit.point.x).toBeCloseTo(p.x, 4)
    expect(bounds.intersectsBox(c.bounds)).toBe(true)
    expect(c.bounds.min.y).toBeCloseTo(0, 5)
  }
})

it('keeps four radiator bodies apart and all twelve insulators connected to the overhead leads', () => {
  const r = visit(2417, 'transformer')
  const models = fixtures(r)
  const tanks = models('transformer'),
    posts = models('bushing')
  expect(tanks).toHaveLength(4)
  expect(posts).toHaveLength(12)
  for (const tank of tanks) {
    const p = tank.mesh.position
    const slab = r.solids.find((b) => b.w === 3.24 && Math.abs(b.z - p.z) < 0.001)!
    expect(tank.bounds.min.y).toBeCloseTo(slab.h!, 5)
    for (const other of tanks)
      if (other !== tank) expect(tank.bounds.intersectsBox(other.bounds)).toBe(false)
    const insulators = posts.filter((b) => b.bounds.intersectsBox(tank.bounds))
    expect(insulators).toHaveLength(3)
    for (const { mesh, bounds } of insulators) {
      const lead = r.boxes.find(
        (b) =>
          b.round &&
          b.w === 0.06 &&
          Math.hypot(b.x - mesh.position.x, b.z - mesh.position.z) < 0.001,
      )!
      expect(lead.y - lead.d / 2).toBeLessThan(bounds.max.y)
      expect(lead.y + lead.d / 2).toBeCloseTo(r.h)
    }
  }
})

it('fits the wall plates to actual wall faces after room translation', () => {
  for (const name of ['wallSwitch', 'outlet'] as const) {
    const r = visit(2417, name)
    const plates = fixtures(r)(name)
    expect(plates.length).toBeGreaterThan(0)
    for (const p of plates) {
      expect(
        r.solids.some(
          (w) =>
            Math.abs(w.z + w.d / 2 - p.bounds.min.z) < 0.0001 &&
            w.x - w.w / 2 <= p.bounds.min.x &&
            w.x + w.w / 2 >= p.bounds.max.x,
        ),
      ).toBe(true)
    }
  }
})
