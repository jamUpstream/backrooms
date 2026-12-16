import { it, expect } from 'vitest'
import { Mesh, MeshBasicMaterial, Raycaster, Vector3, DoubleSide } from 'three/webgpu'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { room } from '../src/gen/room'
import { propNames } from '../src/gen/types'
import { entrance } from '../src/player/hiding'
import { meshRoom, shapeTag, propOffset } from '../src/render/geometry'
import { furnishings } from '../src/render/furnishings'

function preview(seed: number, exhibit: Exhibit) {
  const p = locateExhibit(seed, exhibit)!
  const [x, z] = p.id.split(',').map(Number)
  const r = room(seed, x, z, p.level)
  const batch = meshRoom(r, [r])
  const shape = (j: number) => propNames[Math.floor(batch.details[j + 7] / shapeTag) - propOffset]
  return { r, p, batch, shape }
}

it('keeps each baked prop on its original rigid body, including stacked cartons', () => {
  const models = {
    visitor: 'visitorSeat',
    chair: 'nurseryChair',
    carton: 'packingBox',
    crate: 'shippingCrate',
  } as const
  for (const seed of [0, 47, 2417]) {
    const seen = new Set()
    for (const key of ['chair', 'chairs', 'parcels', 'truck', 'crates'] as const) {
      const { r, batch, shape } = preview(seed, key)
      const a = batch.details
      r.loose?.forEach((spec, id) => {
        if (!(spec.kind in models)) return
        const name = models[spec.kind as keyof typeof models]
        const offsets = Object.keys(batch.bodies!)
          .map(Number)
          .filter((j) => batch.bodies![j] === id)
        expect(offsets).toHaveLength(1)
        const [j] = offsets
        expect(shape(j)).toBe(name)
        expect(a[j]).toBeCloseTo(spec.x, 4)
        expect(a[j + 2]).toBeCloseTo(spec.z, 4)
        expect(a[j + 6]).toBeCloseTo(spec.yaw ?? 0, 5)
        const g = furnishings[name]()
        g.computeBoundingBox()
        const bounds = g.boundingBox!
        expect(a[j + 1] + bounds.min.y * a[j + 4]).toBeCloseTo(spec.y, 2)
        expect(bounds.max.y).toBeCloseTo(0.5, 2)
        expect(Math.max(...g.index!.array)).toBeLessThan(g.attributes.position.count)
        expect(g.index!.count / 3).toBeLessThan(4500)
        seen.add(name)
      })
    }
    expect(seen).toEqual(new Set(Object.values(models)))
  }
})

it('keeps both mirrored locker leaves on the swing axis and both vents open at their centres', () => {
  const material = new MeshBasicMaterial({ side: DoubleSide })
  for (const seed of [1, 12, 2417]) {
    for (const key of ['storage', 'lockerAisle'] as const) {
      const { r, p, batch, shape } = preview(seed, key)
      const spot = entrance(p, r.solids)!
      expect(spot.kind).toBe('locker')
      const name = spot.sign === 1 ? 'lockerRight' : 'lockerLeft'
      const a = batch.details
      const leaves = Object.keys(batch.doors!)
        .map(Number)
        .filter((j) => shape(j) === name)
      expect(leaves).toHaveLength(2)
      const mesh = new Mesh(furnishings[name](), material)
      const hits = (height: number) =>
        new Raycaster(new Vector3(0, height - 1.0205, 2), new Vector3(0, 0, -1)).intersectObject(
          mesh,
        ).length
      expect(hits(1.2)).toBeGreaterThan(0)
      for (const height of [0.365, 1.676]) {
        expect(hits(height)).toBe(0)
        expect(hits(height + 0.0185)).toBeGreaterThan(0)
      }
      for (const j of leaves) {
        mesh.position.fromArray(a, j)
        mesh.scale.set(a[j + 3], a[j + 4], -a[j + 5])
        mesh.rotation.y = a[j + 6]
        const pin = mesh.localToWorld(new Vector3((spot.sign * 0.202) / 0.398, 0, 0.14))
        const pivot = batch.doors![j]
        expect(pin.x).toBeCloseTo(pivot.x, 4)
        expect(pin.z).toBeCloseTo(pivot.z, 4)
      }
    }
  }
})

it('leaves the garage footing clear without removing any shipping crates', () => {
  let pillars = 0
  for (let seed = 0; seed < 100; seed++) {
    const p = locateExhibit(seed, 'crates')!
    const [x, z] = p.id.split(',').map(Number)
    const r = room(seed, x, z, p.level)
    const crates = r.loose!.filter((b) => b.kind === 'crate' && b.dimensions?.[0] === 1.37)
    expect(crates).toHaveLength(3)
    for (const b of r.boxes) {
      if (b.w !== 0.84 || b.h !== 0.48 || b.d !== 0.84) continue
      pillars++
      for (const c of crates) {
        const [w, , d] = c.dimensions!
        expect(Math.abs(b.x - c.x) > (b.w + w) / 2 || Math.abs(b.z - c.z) > (b.d + d) / 2).toBe(
          true,
        )
      }
    }
  }
  expect(pillars).toBeGreaterThan(0)
})
