import { expect, it } from 'vitest'
import { Box3, Raycaster, Vector3 } from 'three/webgpu'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { M, SIZE } from '../src/gen/types'
import { furnishings } from '../src/render/furnishings'
import { fixtures } from './fixtureMeshes'

function visit(seed: number, key: 'machinePlug' | 'junctionBox' | 'cableSpan' | 'waitingWindow') {
  const p = locateExhibit(seed, key)!
  const [i, j] = p.id.split(',').map(Number)
  return room(seed, i, j, p.level, p.storey)
}

it('keeps ten glazed openings behind their reflection planes and seated against the wall', () => {
  const r = visit(19, 'waitingWindow')
  const panes = fixtures(r)('waitingWindow')
  const base = r.z * SIZE
  expect(panes).toHaveLength(10)
  for (const [i, { mesh, bounds }] of panes.entries()) {
    const { position, finish } = mesh.geometry.attributes
    const glass = new Box3()
    for (let j = 0; j < position.count; j++) {
      if (Math.round(finish.getX(j) * 255) === M.Glazing)
        glass.expandByPoint(mesh.localToWorld(new Vector3().fromBufferAttribute(position, j)))
    }
    const x = r.x * SIZE + (i < 5 ? 3.53 : 8.47) + ((i % 5) - 2) * 0.721
    const wall = r.solids.find((b) => b.w === 3.91 && Math.abs(b.x - x) < b.w / 2)!
    expect(bounds.min.z).toBeCloseTo(wall.z + wall.d / 2, 4)
    expect(bounds.max.x - bounds.min.x).toBeLessThan(0.721)
    expect(glass.getCenter(new Vector3()).x).toBeCloseTo(x, 4)
    expect(glass.getCenter(new Vector3()).y).toBeCloseTo(1.625, 4)
    expect(glass.max.z).toBeCloseTo(base + 2.262 - 0.0035, 4)
    expect(bounds.max.z).toBeGreaterThan(base + 2.262)
  }
})

it('connects the surface socket to the real rear sheet above the kick strip', () => {
  const r = visit(12, 'machinePlug')
  const divider = r.solids.find((b) => b.w === 2.36 && b.d === 0.066)!
  const models = fixtures(r)
  const [{ mesh, bounds }] = models('machinePlug')
  const [machine] = models('sodaMachine')
  expect(bounds.max.z).toBeCloseTo(divider.z - divider.d / 2, 4)
  expect(bounds.min.y).toBeGreaterThan(0.146)
  const ray = new Raycaster(
    new Vector3(mesh.position.x + 0.325, mesh.position.y - 0.18, divider.z + 1),
    new Vector3(0, 0, -1),
  )
  const rear = ray.intersectObject(machine.mesh)[0].point.z
  const gland = ray.intersectObject(mesh).at(-1)!.point.z
  expect(rear - gland).toBeCloseTo(0.001, 3)
})

it('supports each pair of conductors at slab-mounted boxes and intermediate clips', () => {
  const r = visit(6, 'cableSpan')
  const models = fixtures(r)
  const mounts = [...models('cableSaddle'), ...models('pullBox')].sort(
    (a, b) => a.mesh.position.z - b.mesh.position.z,
  )
  const spans = models('cableSpan')
  expect(mounts).toHaveLength(5)
  expect(spans).toHaveLength(4)
  for (const { bounds } of mounts) expect(bounds.max.y).toBeCloseTo(r.h, 4)
  for (const [i, { mesh, bounds }] of spans.entries()) {
    expect(bounds.min.y).toBeGreaterThan(r.h - 0.201)
    expect(bounds.min.y).toBeLessThan(r.h - 0.19)
    for (const [j, z] of [bounds.min.z, bounds.max.z].entries()) {
      const mount = mounts[i + j]
      expect(z).toBeCloseTo(mount.mesh.position.z, 2)
      for (const dx of [-0.019, 0.019]) {
        const p = new Vector3(mesh.position.x + dx, r.h - 0.096, z)
        expect(mount.bounds.containsPoint(p)).toBe(true)
        const ray = new Raycaster(
          p.clone().add(new Vector3(0, 0.015, j ? -0.003 : 0.003)),
          new Vector3(0, -1, 0),
        )
        expect(ray.intersectObject(mesh)[0].distance).toBeLessThan(0.007)
      }
    }
  }
})

it('aligns the twin riser with the real garage wall and ceiling above the guards', () => {
  for (const seed of [1, 6, 19, 43]) {
    const r = visit(seed, 'junctionBox')
    const models = fixtures(r)
    const [{ mesh, bounds }] = models('junctionBox')
    const wall = r.solids.find(
      (b) => Math.abs(b.x - mesh.position.x) < 0.001 && b.z === r.z * SIZE,
    )!
    expect(bounds.min.z).toBeCloseTo(wall.z + wall.d / 2, 4)
    expect(bounds.max.y).toBeCloseTo(r.h, 4)
    expect(bounds.min.y).toBeGreaterThan(1.22)
    expect(models('bollard').some((b) => bounds.intersectsBox(b.bounds))).toBe(false)
  }
})

it('keeps the fittings within their triangle budgets with finite UVs', () => {
  const limits = {
    waitingWindow: 1400,
    machinePlug: 3600,
    junctionBox: 2300,
    cableSpan: 1000,
    cableSaddle: 500,
    pullBox: 600,
  }
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const g = furnishings[key]()
    expect(g.index!.count / 3).toBeLessThanOrEqual(limits[key])
    expect(g.attributes.uv.array.every(Number.isFinite)).toBe(true)
  }
})
