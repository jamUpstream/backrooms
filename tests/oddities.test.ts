import { it, expect } from 'vitest'
import { InstancedMesh, Matrix4, Raycaster, Vector3 } from 'three/webgpu'
import { room } from '../src/gen/room'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { propBody } from '../src/physics/props'
import { PropBatch } from '../src/render/loose'
import { fixtures } from './fixtureMeshes'

function visit(key: Exhibit, seed = 2417) {
  const spot = locateExhibit(seed, key)!
  const [x, z] = spot.id.split(',').map(Number)
  return room(seed, x, z, spot.level, spot.storey)
}

it('seats every mesh on its own physics foot, with separate left and right boots', () => {
  for (const seed of [0, 2417, -15751]) {
    for (const [key, names] of [
      ['clock', ['longcase']],
      ['boots', ['leftBoot', 'rightBoot']],
      ['bucket', ['pail']],
      ['birdhouse', ['birdhouse']],
    ] as const) {
      const r = visit(key, seed)
      const models = fixtures(r)
      const ids = new Set<number>()
      for (const name of names) {
        const matches = models(name)
        expect(matches).toHaveLength(1)
        const { id, mesh, bounds } = matches[0]
        const spec = r.loose![id!]
        ids.add(id!)
        expect(spec.kind).toBe(key === 'boots' ? 'boot' : key)
        const { body } = propBody(spec, true)
        expect(bounds.min.y).toBeCloseTo(spec.y, 5)
        expect(bounds.max.y).toBeCloseTo(body.aabb.upperBound.y, 1)
        expect(mesh.position.x).toBeCloseTo(spec.x, 4)
        expect(mesh.position.z).toBeCloseTo(spec.z, 4)
        expect(mesh.geometry.index!.count / 3).toBeLessThan(4500)
      }
      expect(ids.size).toBe(names.length)
    }
  }
})

it('rotates each loose mesh around its physical centre without moving the other boot', () => {
  for (const [key, name] of [
    ['clock', 'longcase'],
    ['boots', 'leftBoot'],
    ['birdhouse', 'birdhouse'],
    ['bucket', 'pail'],
  ] as const) {
    const r = visit(key)
    const models = fixtures(r)
    const props = r.loose!.map((spec) => propBody(spec, true))
    const batch = new PropBatch(r.x, r.z, props, new Uint8Array(0))
    const bind = (profile: typeof name | 'rightBoot') => {
      const { mesh, id } = models(profile)[0]
      const instance = new InstancedMesh(mesh.geometry, mesh.material, 1)
      batch.bind(id!, instance, 0, mesh.matrixWorld)
      const read = () => {
        const matrix = new Matrix4()
        instance.getMatrixAt(0, matrix)
        return matrix
      }
      return { read, p: props[id!] }
    }
    const target = bind(name)
    const other = key === 'boots' ? bind('rightBoot') : undefined
    batch.sync()
    const fixed = other?.read()
    const { p } = target
    const pivot = new Vector3(p.spec.x, p.spec.y + p.center, p.spec.z).applyMatrix4(
      target.read().invert(),
    )
    p.body.quaternion.setFromEuler(1.42, 0.2, -0.4)
    p.body.position.x += 0.65
    p.body.position.y += 0.08
    p.dirty = true
    batch.sync()
    const pos = p.body.position
    expect(
      pivot.applyMatrix4(target.read()).distanceTo(new Vector3(pos.x, pos.y, pos.z)),
    ).toBeLessThan(0.0001)
    if (other) expect(other.read()).toEqual(fixed)
  }
})

it('has a recessed nest opening and an open metal pail below the bail', () => {
  const nest = fixtures(visit('birdhouse'))('birdhouse')[0]
  const origin = nest.mesh.position.clone()
  origin.y = nest.bounds.min.y + 1.38
  origin.z += 0.4
  const ray = new Raycaster(origin, new Vector3(0, 0, -1))
  const inside = ray.intersectObject(nest.mesh)[0].distance
  ray.ray.origin.x += 0.075
  expect(inside - ray.intersectObject(nest.mesh)[0].distance).toBeGreaterThan(0.25)
  const pail = fixtures(visit('bucket'))('pail')[0]
  const point = pail.mesh.position.clone()
  point.x += 0.072
  point.y += 0.4
  ray.set(point, new Vector3(0, -1, 0))
  expect(ray.intersectObject(pail.mesh)[0].point.y - pail.bounds.min.y).toBeCloseTo(0.014, 4)
})
