import { it, expect } from 'vitest'
import { Mesh, MeshBasicMaterial, Raycaster, Vector3, DoubleSide } from 'three/webgpu'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { room } from '../src/gen/room'
import { M, propNames } from '../src/gen/types'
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

it('uses the original TV rigid body and seats the larger set on the lounge console', () => {
  const g = furnishings.tubeTV()
  g.computeBoundingBox()
  for (const key of ['television', 'consoleTV'] as const) {
    const { r, batch, shape } = preview(2417, key)
    const a = batch.details
    const entries = []
    for (let j = 0; j < a.length; j += 13) if (shape(j) === 'tubeTV') entries.push(j)
    expect(entries).toHaveLength(1)
    const [j] = entries
    const bottom = a[j + 1] + g.boundingBox!.min.y * a[j + 4]
    if (key === 'television') {
      const id = batch.bodies![j]
      const body = r.loose![id]
      expect(body.kind).toBe('television')
      expect(bottom).toBeCloseTo(body.y, 5)
      expect(a[j]).toBeCloseTo(body.x, 4)
      expect(a[j + 2]).toBeCloseTo(body.z, 4)
    } else {
      expect(batch.bodies![j]).toBeUndefined()
      expect(bottom).toBeCloseTo(0.586, 5)
    }
    expect(a[j + 1] + g.boundingBox!.max.y * a[j + 4]).toBeLessThan(r.h)
  }
})

it('keeps the desk entrances clear and monitor feet on the surface after suite rotation', () => {
  const rotations = new Set<number>()
  const fronts = new Set<number>()
  for (let seed = 0; seed < 8; seed++) {
    for (const key of ['typing', 'cubicle'] as const) {
      const { p, batch, shape, r } = preview(seed, key)
      const spot = entrance(p, r.solids)!
      expect(spot.kind).toBe('desk')
      const a = batch.details
      const desks = r.solids.filter(
        (b) => b.shelter === 'desk' && (key === 'typing' ? b.framedDesk && !b.prop : b.deskFront),
      )
      for (const desk of desks) {
        if (key === 'typing') rotations.add(desk.a)
        else fronts.add(desk.deskFront!)
      }
      let devices = 0
      for (let j = 0; j < a.length; j += 13) {
        if (shape(j) === 'typingDesk') expect(a[j + 1] - a[j + 4] / 2).toBeCloseTo(0, 5)
        if (key === 'typing' && shape(j) === 'desktopCRT') {
          expect(a[j + 1] - a[j + 4] / 2).toBeCloseTo(0.7745, 5)
          devices++
        }
        if (key === 'cubicle' && shape(j) === 'pedestal') {
          const desk = desks.find((d) => Math.hypot(d.x - a[j], d.z - a[j + 2]) < 1.1)!
          expect(Math.cos(a[j + 6])).toBeCloseTo(desk.deskFront!, 5)
          expect(a[j + 1] + a[j + 4] / 2).toBeCloseTo(0.725, 5)
          devices++
        }
      }
      expect(devices).toBe(desks.length * 2)
    }
  }
  expect(rotations.size).toBe(2)
  expect(fronts.size).toBe(2)
})

it('aligns the extended file drawer with the tray and the collision footprint in every aisle', () => {
  for (let seed = 0; seed < 10; seed++) {
    const { r } = preview(seed, 'records')
    const cases = r.boxes.filter((b) => b.profile === 'fileCase')
    const drawers = r.boxes.filter((b) => b.profile === 'fileDrawer')
    expect(drawers.length).toBe(cases.length * 5)
    expect(drawers.filter((b) => b.openFile)).toHaveLength(2)
    for (const d of drawers) {
      const at = (distance: number) => ({
        x: d.x - Math.sin(d.a) * distance,
        z: d.z - Math.cos(d.a) * distance,
      })
      const origin = at(d.openFile ? 0.591 : 0.382)
      expect(
        cases.some((b) => Math.hypot(b.x - origin.x, b.z - origin.z) < 0.0001 && b.a === d.a),
      ).toBe(true)
      if (d.openFile) {
        const stop = at(0.087)
        expect(
          r.solids.some((b) => b.w === 0.298 && Math.hypot(b.x - stop.x, b.z - stop.z) < 0.0001),
        ).toBe(true)
      }
    }
  }
})

it('keeps the phosphor screens inside a single clear pane on both renderers', () => {
  for (const make of [furnishings.desktopCRT, furnishings.tubeTV]) {
    const { uv, finish } = make().attributes
    const glass = []
    for (let i = 0; i < uv.count; i++) {
      if (Math.round(finish.getX(i) * 255) === M.Glazing) glass.push(uv.getX(i) / 1.2)
    }
    expect(glass.length).toBeGreaterThan(100)
    expect(Math.min(...glass)).toBeGreaterThan(0.053)
    expect(Math.max(...glass)).toBeLessThan(1)
  }
})
