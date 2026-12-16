import { expect, it } from 'vitest'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { propNames, SIZE } from '../src/gen/types'
import { overlaps } from '../src/props/lockers/placement'
import { furnishings } from '../src/render/furnishings'
import { meshRoom, propOffset, shapeTag } from '../src/render/geometry'

function visit(seed: number, key: 'vending' | 'cart' | 'cooler') {
  const p = locateExhibit(seed, key)!
  const [i, j] = p.id.split(',').map(Number)
  return room(seed, i, j, p.level)
}

it('leaves an approach to every machine and keeps the bench, cooler and centre aisle clear', () => {
  const lights = new Set<boolean>()
  const variations = new Set<boolean>()
  for (let seed = 0; seed < 100; seed++) {
    const r = visit(seed, 'vending')
    const machine = r.boxes.find((b) => b.profile === 'sodaMachine')!
    const divider = r.solids.find((b) => b.d === 0.066 && b.w === 2.36)!
    const approach = { ...machine, z: machine.z - machine.d / 2 - 0.61, d: 1.2 }
    // The existing gap between the two window walls is 1.03 m.
    const aisle = { x: r.x * SIZE + 6, z: r.z * SIZE + 6, w: 1, d: 9, a: 0 }
    for (const fixture of [machine, divider, approach, aisle]) {
      expect(
        r.solids.find((b) => b !== fixture && overlaps(fixture, b)),
        JSON.stringify(fixture),
      ).toBeUndefined()
    }
    expect(machine.h).toBeLessThan(r.h)
    expect(machine.a).toBe(Math.PI)
    expect(visit(seed, 'vending').boxes.find((b) => b.profile === 'sodaMachine')).toEqual(machine)
    lights.add(r.lamps.some((l) => Math.abs(l.z - machine.z + 0.398) < 0.0001))
    variations.add(visit(seed, 'cooler').boxes.some((b) => b.profile === 'sodaMachine'))
  }
  expect(lights.size).toBe(2)
  expect(variations.size).toBe(2)
})

it('seats the four rendered casters on the floor and connects their bearings to the rotated frame', () => {
  const material = new MeshBasicMaterial({ side: DoubleSide })
  const frame = new Mesh(furnishings.basketCart(), material)
  const wheel = furnishings.caster()
  wheel.computeBoundingBox()
  for (const seed of [1, 22, 77, 2417]) {
    const r = visit(seed, 'cart')
    const { details: a } = meshRoom(r, [r])
    const indices = (profile: string) => {
      const positions = []
      for (let j = 0; j < a.length; j += 13)
        if (propNames[Math.floor(a[j + 7] / shapeTag) - propOffset] === profile) positions.push(j)
      return positions
    }
    const frames = indices('basketCart')
    expect(frames).toHaveLength(1)
    const [j] = frames
    frame.position.fromArray(a, j)
    frame.scale.set(a[j + 3], a[j + 4], -a[j + 5])
    frame.rotation.y = a[j + 6]
    frame.updateMatrixWorld()
    const wheels = indices('caster')
    expect(wheels).toHaveLength(4)
    for (const k of wheels) {
      const point = new Vector3().fromArray(a, k)
      expect(point.y + wheel.boundingBox!.min.y * a[k + 4]).toBeCloseTo(0, 5)
      const top = point.y + wheel.boundingBox!.max.y * a[k + 4]
      const hit = new Raycaster(point, new Vector3(0, 1, 0)).intersectObject(frame)[0]
      expect(hit.point.y).toBeLessThanOrEqual(top)
      expect(top - hit.point.y).toBeLessThan(0.025)
    }
  }
})

it('fits the cooler and the soda cabinet meshes to their generated footprints', () => {
  const r = visit(2417, 'vending')
  for (const name of ['waterCooler', 'sodaMachine'] as const) {
    const b = r.boxes.find((o) => o.profile === name)!
    const solid = name === 'sodaMachine' ? b : r.solids.find((o) => o.w === 0.521)!
    const g = furnishings[name]()
    g.computeBoundingBox()
    const bounds = g.boundingBox!
    expect(bounds.min.y * b.h + b.y).toBeCloseTo(0, 4)
    expect(bounds.max.y * b.h + b.y).toBeCloseTo(solid.h!, 4)
    for (const x of [bounds.min.x, bounds.max.x])
      expect(Math.abs(x * b.w + b.x - solid.x)).toBeLessThanOrEqual(solid.w / 2 + 0.0001)
    for (const z of [bounds.min.z, bounds.max.z])
      expect(Math.abs(z * b.d + b.z - solid.z)).toBeLessThanOrEqual(solid.d / 2 + 0.0001)
  }
})
