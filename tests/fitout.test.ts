import { it, expect } from 'vitest'
import { Box3, Mesh, InstancedMesh, MeshBasicNodeMaterial, Color } from 'three/webgpu'
import { fixtures } from './fixtureMeshes'
import { locateExhibit, type Exhibit } from '../src/gen/showcase'
import { M } from '../src/gen/types'
import { room } from '../src/gen/room'
import { generate } from '../src/objectives/plan'
import { kinds } from '../src/save/schema'
import { equipment, serviceStand, lockReader } from '../src/render/equipment'
import { ObjectiveView } from '../src/render/objective'
import { Kit } from '../src/render/stopmotion/kit'

function visit(key: Exhibit, seed = 2417) {
  const p = locateExhibit(seed, key)!
  const [x, z] = p.id.split(',').map(Number)
  return room(seed, x, z, p.level, p.storey)
}
it('backs cleaning equipment against full walls and leaves a clear approach across 100 seeds', () => {
  for (let seed = 0; seed < 100; seed++) {
    for (const key of ['linenCart', 'pedalBin', 'wringer'] as const) {
      const r = visit(key, seed)
      const b = r.boxes.find((b) => b.profile === key)!
      const wall = r.boxes.find(
        (o) =>
          o.z === r.z * 12 &&
          o.d === 0.2 &&
          o.y - o.h / 2 < 0.01 &&
          o.h >= 2.1 &&
          Math.abs(b.x - o.x) + b.w / 2 < o.w / 2,
      )
      expect(wall).toBeDefined()
      expect(r.solids).toContain(b)
      expect(b.z - b.d / 2).toBeGreaterThan(wall!.z + 0.11)
      const sign = r.boxes.find((o) => o.profile === 'wetSign')
      if (key !== 'pedalBin') {
        expect(Math.abs(sign!.x - b.x)).toBeGreaterThan(b.w / 2 + 0.21)
        expect(Math.abs(sign!.x - wall!.x) + 0.21).toBeLessThan(wall!.w / 2)
      }
      if (!seed) {
        const models = fixtures(r)
        for (const { bounds } of [...models(key), ...models('wetSign')]) {
          expect(bounds.min.y).toBeCloseTo(0, 2)
          expect(bounds.min.z).toBeGreaterThan(wall!.z + 0.1)
        }
      }
    }
  }
})
it('plants cabinets, tableware, stools and monitors at each actual support height', () => {
  const office = fixtures(visit('archiveDesk'))
  for (const { bounds } of office('archiveDesk')) {
    expect(bounds.min.y).toBeCloseTo(0, 4)
    expect(bounds.max.y).toBeCloseTo(0.8125, 4)
  }
  for (const item of ['chinaMug', 'desktopCRT'] as const) {
    expect(office(item).length).toBeGreaterThan(0)
    for (const { bounds } of office(item)) expect(bounds.min.y).toBeCloseTo(0.8125, 4)
  }
  const party = fixtures(visit('cake'))
  expect(party('foldingTable')).toHaveLength(2)
  expect(party('latexBalloon')).toHaveLength(6)
  expect(party('waxCandle')).toHaveLength(2)
  for (const key of ['waxCup', 'cakeTray', 'sidePlate'] as const) {
    const low = Math.min(...party(key).map((e) => e.bounds.min.y))
    expect(low).toBeCloseTo(0.782, 3)
  }
  const counter = fixtures(visit('dinerStool'))
  expect(counter('dinerStool')[0].bounds.min.y).toBeCloseTo(0, 4)
  expect(counter('counterTray')[0].bounds.min.y).toBeCloseTo(1.104, 4)
  expect(counter('strawCup')[0].bounds.min.y).toBeCloseTo(1.104, 4)
  const tanks = fixtures(visit('tanks'))('pressureTank')
  expect(tanks).toHaveLength(4)
  for (const t of tanks) expect(t.bounds.min.y).toBeCloseTo(0.248, 4)
})
it('bakes the pressure jacket in rusted metal and keeps the gauge clear of the shell', () => {
  const models = fixtures(visit('tanks'))
  const tanks = models('pressureTank')
  const { finish } = tanks[0].mesh.geometry.attributes
  const layers = new Set(
    Array.from({ length: finish.count }, (_, i) => Math.round(finish.getX(i) * 255)),
  )
  expect(layers.has(M.Rust)).toBe(true)
  expect(layers.has(M.Brocade)).toBe(false)
  for (const { mesh, bounds } of models('gaugeCase')) {
    const support = tanks.find(
      (t) =>
        Math.abs(t.mesh.position.x - mesh.position.x) < 0.001 &&
        Math.abs(t.mesh.position.z + 0.643 - mesh.position.z) < 0.001,
    )
    expect(support).toBeDefined()
    expect(bounds.max.z).toBeGreaterThan(support!.bounds.max.z)
  }
})
it('retains all three mounted devices, and turns the three lock indicators green after release', () => {
  for (const kind of kinds) {
    const plan = generate(2417, kind),
      view = new ObjectiveView(),
      start = plan.steps[0]
    const frame = () => view.update(plan, 0, 2417, start, 'None', true)
    frame()
    const batch = view.group.children[0]
    const item = batch.children.find(
      (b) => b instanceof Mesh && b.geometry === equipment(kind),
    ) as Mesh
    const plinth = item.children.find((b) => b instanceof Mesh && b.geometry === serviceStand)!
    view.group.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(plinth)
    expect(bounds.min.y).toBeCloseTo(0, 4)
    expect(bounds.max.y).toBeCloseTo(item.position.y, 4)
    frame()
    expect(view.group.children[0]).toBe(batch)
    item.removeFromParent()
    frame()
    expect(view.group.children[0]).not.toBe(batch)
    const n = plan.steps.length - 1
    for (const sealed of [true, false]) {
      view.update(plan, n, 2417, plan.steps[n], 'None', true, sealed)
      const lock = view.group.children[0] as InstancedMesh
      expect(lock.children.some((o) => o instanceof Mesh && o.geometry === lockReader)).toBe(true)
      for (let i = 0; i < 3; i++) {
        const color = new Color()
        lock.getColorAt(i, color)
        expect(color.getHex()).toBe(sealed ? 0xb2301b : 0x88d898)
      }
    }
  }
})
it('assembles Motion miniatures with the clay shader, seeded tint and aligned tank roof', () => {
  const k = new Kit(),
    surface = new MeshBasicNodeMaterial(),
    miniature = new MeshBasicNodeMaterial()
  k.at = 4
  for (const prop of [
    'saloon',
    'tower',
    'crown',
    'spot',
    'lamp',
    'fountain',
    'camera',
    'modelTable',
    'dollhouse',
  ] as const)
    k.model(prop, 0x4211a7, 0, prop === 'crown' ? 2.69 : 0)
  const batch = k.build({ surface, miniature })
  expect(batch.layersOfPaint.length).toBe(9)
  batch.assemble(2)
  for (const { mesh } of batch.layersOfPaint) {
    expect(mesh.material).toBe(miniature)
    expect(mesh.geometry.attributes.paint.count).toBe(mesh.geometry.attributes.position.count)
    expect(mesh.geometry.attributes.pigment.count).toBe(1)
    expect(mesh.instanceMatrix.array[13]).toBeLessThan(-100)
  }
  batch.assemble(6)
  const roof = batch.layersOfPaint.find(({ parts }) => parts[0].m.elements[13] === 2.69)!
  const tank = batch.layersOfPaint.find(({ mesh }) => {
    mesh.computeBoundingBox()
    return mesh.boundingBox!.min.y === 0 && Math.abs(mesh.boundingBox!.max.y - 2.76) < 0.01
  })!
  roof.mesh.computeBoundingBox()
  expect(tank.mesh.boundingBox!.max.y).toBeGreaterThanOrEqual(roof.mesh.boundingBox!.min.y)
  batch.dispose()
  expect(batch.children).toHaveLength(0)
  surface.dispose()
  miniature.dispose()
})
