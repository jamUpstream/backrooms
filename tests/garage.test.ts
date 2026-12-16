import { it, expect } from 'vitest'
import { room } from '../src/gen/room'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { SIZE } from '../src/gen/types'
import { propBody } from '../src/physics/props'
import { fixtures } from './fixtureMeshes'

function preview(key: Exhibit, seed = 2417) {
  const p = locateExhibit(seed, key)!
  const [x, z] = p.id.split(',').map(Number)
  return room(seed, x, z, p.level, p.storey)
}

it('binds one complete cone to the matching rigid body between the two floor posts', () => {
  for (const seed of [0, 1, 2417, -15751]) {
    const r = preview('cone', seed)
    const models = fixtures(r)
    const cones = models('cone')
    expect(cones).toHaveLength(1)
    const { id, bounds } = cones[0]
    const spec = r.loose![id!]
    expect(spec.kind).toBe('cone')
    const { body } = propBody(spec, false)
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(bounds.min[axis]).toBeCloseTo(body.aabb.lowerBound[axis], 4)
      expect(bounds.max[axis]).toBeCloseTo(body.aabb.upperBound[axis], 4)
    }
    const posts = models('bollard').filter((b) => b.bounds.min.y < 0.01)
    expect(posts).toHaveLength(2)
    for (const post of posts) {
      expect(post.bounds.min.y).toBeCloseTo(0, 5)
      expect(post.bounds.max.y).toBeCloseTo(1, 5)
      expect(post.bounds.intersectsBox(bounds)).toBe(false)
      expect(Math.abs(post.mesh.position.x - spec.x)).toBeCloseTo(0.46, 4)
    }
  }
})

it('mounts each charger flush toward the aisle with the whole cable above its island', () => {
  const r = preview('charger')
  const models = fixtures(r)
  const units = models('charger')
  expect(units).toHaveLength(2)
  const bollards = models('bollard')
  for (const { bounds, mesh } of units) {
    const slab = r.solids.find((s) => s.w === 1.47 && Math.abs(s.z - mesh.position.z) < 0.001)!
    const pillar = r.boxes.find((b) => b.x === slab.x && b.z === slab.z && b.w === 0.648)!
    const side = Math.sign(r.x * SIZE + 6 - pillar.x)
    const back = side > 0 ? bounds.min.x : bounds.max.x
    expect(back).toBeCloseTo(pillar.x + (side * pillar.w) / 2, 4)
    expect(bounds.min.x).toBeGreaterThan(slab.x - slab.w / 2)
    expect(bounds.max.x).toBeLessThan(slab.x + slab.w / 2)
    expect(bounds.min.y).toBeGreaterThan(slab.h!)
    expect(bounds.max.y).toBeLessThan(r.h - 0.275)
    const posts = bollards.filter((b) => Math.abs(b.mesh.position.x - slab.x) < 0.001)
    expect(posts).toHaveLength(2)
    for (const post of posts) {
      expect(post.bounds.min.y).toBeCloseTo(slab.h!, 5)
      expect(post.bounds.max.y).toBeCloseTo(1.165, 5)
      expect(Math.abs(post.mesh.position.z - slab.z)).toBeCloseTo(2, 4)
      expect(post.bounds.intersectsBox(bounds)).toBe(false)
    }
  }
})

it('seats both Blue Deck arms in their motor collars without moving the lane colliders', () => {
  const r = preview('barrier')
  expect(r.storey).toBe(-1)
  const models = fixtures(r)
  const motors = models('gateMotor')
  const arms = models('gateArm')
  expect(motors).toHaveLength(2)
  expect(arms).toHaveLength(2)
  for (const motor of motors) {
    const p = motor.mesh.position
    const side = Math.sign(p.x - r.x * SIZE - 6)
    const arm = arms.find((a) => a.bounds.intersectsBox(motor.bounds))!
    expect(motor.bounds.min.y).toBeCloseTo(0, 5)
    expect(arm.mesh.position.x - p.x).toBeCloseTo(side * 0.79, 4)
    expect(arm.mesh.position.y).toBeCloseTo(0.83, 4)
    expect(arm.mesh.position.z).toBeCloseTo(p.z, 4)
    const edge = side > 0 ? arm.bounds.max.x : arm.bounds.min.x
    expect(edge - p.x).toBeCloseTo(side * 1.588, 4)
    for (const [mesh, w, d] of [
      [motor.mesh, 0.49, 0.53],
      [arm.mesh, 1.54, 0.099],
    ] as const) {
      expect(
        r.solids.some(
          (b) =>
            b.w === w &&
            b.d === d &&
            Math.hypot(b.x - mesh.position.x, b.z - mesh.position.z) < 0.0001,
        ),
      ).toBe(true)
    }
  }
})
