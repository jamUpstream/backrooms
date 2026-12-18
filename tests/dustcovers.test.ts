import { expect, it } from 'vitest'
import { Raycaster, Vector3 } from 'three/webgpu'
import { fixtures } from './fixtureMeshes'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { furnishings } from '../src/render/furnishings'
import { M } from '../src/gen/types'

const covers = ['shroud', 'coveredSettee', 'coveredDesk', 'coveredPress'] as const

it('keeps all four cloth meshes inside the solid with a continuous grounded hem', () => {
  for (const key of covers) {
    const g = furnishings[key]()
    const { position: p, normal, finish } = g.attributes
    g.computeBoundingBox()
    const box = g.boundingBox!
    expect(box.min.y).toBeCloseTo(-0.5, 5)
    expect(box.max.y).toBeCloseTo(0.5, 5)
    expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThanOrEqual(0.5)
    expect(g.index!.count / 3).toBeLessThan(7500)
    const floor = new Set<number>()
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < -0.499)
        floor.add(Math.floor(((Math.atan2(p.getZ(i), p.getX(i)) + Math.PI) * 8) / Math.PI) % 16)
      if (
        Math.round(finish.getX(i) * 255) !== M.Fabric ||
        normal.getX(i) ** 2 + normal.getY(i) ** 2 + normal.getZ(i) ** 2 < 0.97
      )
        throw Error(key + ' invalid fabric at ' + i)
    }
    expect(floor.size, key).toBe(16)
    g.dispose()
  }
})

it('matches packed cloth to the original rotated storage and lounge solids across 100 seeds', () => {
  for (let seed = 0; seed < 100; seed++) {
    for (const exhibit of ['shroud', 'coveredSettee'] as const) {
      const view = locateExhibit(seed, exhibit)!
      const [x, z] = view.id.split(',').map(Number)
      const r = room(seed, x, z, view.level)
      // Pack only these fixtures so this sweep doesn't remesh 200 unrelated rooms.
      const models = fixtures({
        ...r,
        boxes: r.boxes.filter((b) => covers.some((k) => k === b.profile)),
      })
      for (const key of exhibit === 'shroud'
        ? (['shroud', 'coveredDesk', 'coveredPress'] as const)
        : (['coveredSettee'] as const)) {
        const placed = models(key)
        expect(placed).toHaveLength(key === 'shroud' ? 2 : 1)
        for (const { mesh, bounds } of placed) {
          const box = r.boxes.find(
            (b) =>
              b.profile === key &&
              Math.abs(b.x - mesh.position.x) < 0.001 &&
              Math.abs(b.z - mesh.position.z) < 0.001,
          )!
          expect(r.solids.includes(box)).toBe(true)
          expect(mesh.rotation.y).toBeCloseTo(box.a, 5)
          expect(mesh.scale.x).toBeCloseTo(box.w, 5)
          expect(mesh.scale.z).toBeCloseTo(box.d, 5)
          expect(bounds.min.y).toBeCloseTo(0, 5)
          expect(bounds.max.y).toBeCloseTo(box.h, 5)
          mesh.geometry.dispose()
        }
      }
    }
  }
})

it('gives the seats and writing desk a lower front than the press', () => {
  for (const key of covers) {
    const { id, level } = locateExhibit(2417, key)!
    const [x, z] = id.split(',').map(Number)
    const [item] = fixtures(room(2417, x, z, level))(key)
    const front = item.mesh.localToWorld(new Vector3(0, 1, 0.22))
    const ray = new Raycaster(front, new Vector3(0, -1, 0))
    const hits = ray.intersectObject(item.mesh)
    const ratio = hits[0].point.y / item.bounds.max.y
    if (key === 'coveredPress') expect(ratio).toBeGreaterThan(0.93)
    else expect(ratio, key).toBeLessThan(0.8)
  }
})
