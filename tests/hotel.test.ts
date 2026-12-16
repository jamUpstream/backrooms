import { it, expect } from 'vitest'
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu'
import { locateExhibit } from '../src/gen/showcase'
import { room } from '../src/gen/room'
import { SIZE, propNames, type Room } from '../src/gen/types'
import { propBody } from '../src/physics/props'
import { furnishings } from '../src/render/furnishings'
import { meshRoom, propOffset, shapeTag } from '../src/render/geometry'

function visit(seed: number, key: 'hotel' | 'case' = 'hotel') {
  const p = locateExhibit(seed, key)!
  const [x, z] = p.id.split(',').map(Number)
  return room(seed, x, z, p.level)
}

// Read the actual instance transforms and physics bindings after packing.
function fixtures(r: Room) {
  const { details: d, bodies } = meshRoom(r, [r])
  const material = new MeshBasicMaterial({ side: DoubleSide })
  return (profile: keyof typeof furnishings) => {
    const result = []
    for (let i = 0; i < d.length; i += 13) {
      if (propNames[Math.floor(d[i + 7] / shapeTag) - propOffset] !== profile) continue
      const mesh = new Mesh(furnishings[profile](), material)
      mesh.position.fromArray(d, i)
      mesh.scale.set(d[i + 3], d[i + 4], -d[i + 5])
      mesh.rotation.set(d[i + 12], d[i + 6], 0, 'YXZ')
      mesh.updateMatrixWorld()
      result.push({ mesh, bounds: new Box3().setFromObject(mesh), id: bodies?.[i] })
    }
    return result
  }
}
function height(m: Mesh, x: number, z: number, from: number, direction: number) {
  return new Raycaster(new Vector3(x, from, z), new Vector3(0, direction, 0)).intersectObject(m)[0]
    .point.y
}

it('keeps the desk and cart opposite one another with both seeded leather finishes', () => {
  const orientations = new Set<number>(),
    finishes = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const r = visit(seed)
    const cart = r.boxes.find((b) => b.profile === 'bellCart')!
    const desk = r.boxes.find((b) => b.profile === 'hotelDesk')!
    const bag = r.boxes.find((b) => b.profile === 'suitcase')!
    const center = r.x * SIZE + 6
    orientations.add(Math.sign(cart.a))
    finishes.add(bag.color)
    expect(cart.a).toBe(-desk.a)
    expect(Math.sign(cart.a)).toBe(Math.sign(center - cart.x))
    expect(cart.x + desk.x).toBeCloseTo(2 * center, 5)
    expect(bag.a).toBe(cart.a)
    expect(cart.h).toBeLessThan(r.h)
    expect(r.solids).toContainEqual({ x: desk.x, z: desk.z, w: 1.13, d: 5.88, a: 0, h: 1.078 })
    expect(r.solids).toContainEqual({
      x: cart.x,
      z: cart.z,
      w: 0.696,
      d: 1.138,
      a: 0,
      h: 1.81,
      prop: true,
    })
  }
  expect(orientations.size).toBe(2)
  expect(finishes).toEqual(new Set([0xa86732, 0x7d4534]))
})

it('plants the wheels, luggage and service bell on their supporting surfaces in both hotel layouts', () => {
  const sides = new Set<number>()
  for (let seed = 0; seed < 100 && sides.size < 2; seed++) {
    const r = visit(seed)
    const yaw = r.boxes.find((b) => b.profile === 'bellCart')!.a
    if (sides.has(yaw)) continue
    sides.add(yaw)
    const models = fixtures(r)
    const [desk] = models('hotelDesk'),
      [bell] = models('serviceBell')
    const [cart] = models('bellCart'),
      [bag] = models('suitcase')
    const wheels = models('porterWheel')
    expect(wheels).toHaveLength(4)
    for (const wheel of wheels) {
      const { x, z } = wheel.mesh.position
      expect(wheel.bounds.min.y).toBeCloseTo(0, 5)
      const overlap = wheel.bounds.max.y - height(cart.mesh, x, z, 0, 1)
      expect(overlap).toBeGreaterThan(0)
      expect(overlap).toBeLessThan(0.004)
    }
    expect(bag.id).toBeUndefined()
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const x = bag.mesh.position.x + (u * 0.084 * 0.317) / 0.26,
          z = bag.mesh.position.z + (v * 0.195 * 0.683) / 0.636
        expect(height(bag.mesh, x, z, 0.2, 1)).toBeCloseTo(height(cart.mesh, x, z, 0.5, -1), 4)
      }
    expect(desk.bounds.min.y).toBeCloseTo(0, 5)
    const { x, z } = bell.mesh.position
    expect(height(desk.mesh, x, z, 2, -1)).toBeCloseTo(bell.bounds.min.y, 5)
    expect(Math.abs(x - desk.mesh.position.x)).toBeCloseTo(0.37, 4)
  }
  expect(sides.size).toBe(2)
})

it('binds the loose suitcase and its handle to a single matching physics body', () => {
  const r = visit(2417, 'case')
  const bags = fixtures(r)('suitcase')
  expect(bags).toHaveLength(1)
  const { bounds, id } = bags[0]
  const spec = r.loose![id!]
  expect(spec.kind).toBe('case')
  const { body } = propBody(spec, true)
  expect(body.mass).toBe(4)
  for (const axis of ['x', 'y', 'z'] as const) {
    expect(Math.abs(bounds.min[axis] - body.aabb.lowerBound[axis])).toBeLessThan(0.005)
    expect(Math.abs(bounds.max[axis] - body.aabb.upperBound[axis])).toBeLessThan(0.005)
  }
})
