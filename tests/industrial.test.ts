import { expect, it } from 'vitest'
import { Vector3 } from 'three/webgpu'
import { room } from '../src/gen/room'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { SIZE } from '../src/gen/types'
import { fixtures } from './fixtureMeshes'

function visit(seed: number, key: Exhibit) {
  const p = locateExhibit(seed, key)!
  const [x, z] = p.id.split(',').map(Number)
  return room(seed, x, z, p.level)
}

it('joins both ends of every header to its floor risers across 100 seeds', () => {
  for (let seed = 0; seed < 100; seed++) {
    const r = visit(seed, 'headers')
    const elbows = r.boxes.filter((b) => b.profile === 'headerElbow')
    expect(elbows).toHaveLength(12)
    const pipes = r.boxes.filter((b) => b.round && b.w === 0.276)
    for (const e of elbows) {
      const drop = pipes.find((p) => p.x === e.x && p.z === e.z && p.pitch === Math.PI / 2)!
      const header = pipes.find((p) => p.x === e.x && !p.pitch)!
      expect(drop.y + drop.d / 2).toBeCloseTo(e.y, 6)
      expect(header.y - e.y).toBeCloseTo(0.3, 6)
      expect(e.z - Math.cos(e.a) * 0.3).toBeCloseTo(header.z + (Math.cos(e.a) * header.d) / 2, 6)
      expect(
        r.boxes.some((b) => b.profile === 'pipeFoot' && b.x === e.x && b.z === e.z && b.y === 0),
      ).toBe(true)
    }
  }
})

it('keeps elbow sockets over both pipes and clear of the ceiling after instancing', () => {
  const r = visit(2417, 'plant')
  const models = fixtures(r)
  const bends = models('headerElbow')
  expect(bends).toHaveLength(12)
  for (const { mesh, bounds } of bends) {
    const p = mesh.position
    expect(bounds.min.y).toBeLessThan(p.y)
    expect(bounds.max.y).toBeLessThan(r.h)
    const side = Math.sign(p.z - r.z * SIZE - 6)
    const edge = side > 0 ? bounds.min.z : bounds.max.z
    expect(side * (p.z - edge)).toBeCloseTo(0.338, 4)
  }
  const [valve] = models('globeValve'),
    [wheel] = models('handwheel')
  expect(valve.bounds.intersectsBox(wheel.bounds)).toBe(true)
  expect(wheel.mesh.position.z - valve.mesh.position.z).toBeCloseTo(0.32, 4)
})

it('places seeded pointers inside both dial scales and on the gauge axis', () => {
  for (const key of ['dial', 'tanks'] as const) {
    const angles = new Set<number>()
    for (let seed = 0; seed < 12; seed++) {
      const r = visit(seed, key)
      const gauges = r.boxes.filter((b) => b.profile === 'gaugeCase')
      const needles = r.boxes.filter((b) => b.profile === 'gaugePointer')
      expect(gauges).toHaveLength(key === 'dial' ? 1 : 4)
      expect(needles).toHaveLength(gauges.length)
      for (const [i, g] of gauges.entries()) {
        const p = needles[i]
        expect([p.x, p.y, p.z]).toEqual([g.x, g.y, g.z])
        angles.add(p.pitch!)
        expect(Math.abs(Math.PI / 2 - p.pitch!)).toBeLessThan(Math.PI * 0.75)
      }
      if (seed === 0) {
        const models = fixtures(r)
        const pointers = models('gaugePointer')
        for (const [i, dial] of models('gaugeCase').entries()) {
          const { mesh, bounds } = pointers[i]
          expect(bounds.min.z).toBeGreaterThan(dial.bounds.min.z)
          expect(bounds.max.z).toBeLessThan(dial.bounds.max.z)
          const tip = mesh
            .localToWorld(new Vector3(0.065 / 0.093, 0, -0.055 / 0.158))
            .sub(dial.mesh.position)
          expect(Math.atan2(tip.y, tip.x)).toBeCloseTo(needles[i].pitch!, 3)
        }
      }
    }
    expect(angles.size).toBeGreaterThan(2)
  }
})

it('aligns both steam wheel hubs and surrounds the existing vapour source with the gland', () => {
  const r = room(2417, 0, 0, 5)
  const models = fixtures(r)
  const stems = models('steamStem')
  expect(stems).toHaveLength(2)
  for (const { mesh, bounds } of stems) {
    const sign = Math.sign(6 - mesh.position.x)
    const wheel = models('handwheel').find(
      (w) => Math.abs(w.mesh.position.x - mesh.position.x - sign * 0.23) < 0.001,
    )!
    expect(bounds.intersectsBox(wheel.bounds)).toBe(true)
    expect(wheel.mesh.position.y).toBeCloseTo(mesh.position.y, 4)
    expect(wheel.mesh.position.z).toBeCloseTo(mesh.position.z, 4)
    if (sign < 0) {
      const source = r.solids.find((b) => b.steam)!
      const local = mesh.worldToLocal(new Vector3(source.x + 0.117, 1.495, source.z))
      expect(local.z * 0.47).toBeCloseTo(0.073, 4)
      expect(Math.hypot(local.x, local.y) * 0.102).toBeLessThan(0.052)
    }
  }
})

it('mounts the tunnel box against the wall with the conduit on the kerb', () => {
  const r = visit(2417, 'intercom')
  const [call] = fixtures(r)('intercom')
  const wall = r.solids.find((b) => b.d === 8 && b.x < r.x * SIZE + 6)!
  const kerb = r.boxes.find((b) => b.d === 8 && b.w === 0.74 && b.x < r.x * SIZE + 6)!
  expect(call.bounds.min.x).toBeCloseTo(wall.x + wall.w / 2, 4)
  expect(call.bounds.min.y).toBeCloseTo(kerb.y + kerb.h / 2, 4)
  const solid = r.solids.find((b) => b.prop && b.h === 1.74)!
  expect(call.bounds.max.x).toBeLessThan(solid.x + solid.w / 2)
  expect(call.bounds.max.y).toBeLessThan(solid.h!)
})
