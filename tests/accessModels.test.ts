import { Raycaster, Vector3 } from 'three/webgpu'
import { expect, it } from 'vitest'
import { passage } from '../src/gen/portals'
import { duct, ladderFace, ladderShift, type Link } from '../src/gen/routes'
import { M, type Room } from '../src/gen/types'
import { fixtures } from './fixtureMeshes'

function build(l: Link) {
  const r: Room = { x: 0, z: 0, h: 3, boxes: [], solids: [], lamps: [], cuts: [] }
  passage(r, l, M.Paper, 0xddca98)
  return fixtures(r)
}

function route(kind: 'ladder' | 'vent', side: number, code: number, reverse = false): Link {
  const lower = side > 0 !== reverse
  return {
    kind,
    side,
    code,
    x: 3,
    z: 6,
    level: lower ? 0 : 8,
    to: lower ? 8 : 0,
    offset: side * 7.38,
    extension: 4.38,
  }
}

it('fits a single hollow flange to every vent connection and leaves the crawl route open', () => {
  const paths = new Set<string>()
  for (let code = 0; code < 80; code++)
    for (const side of [-1, 1]) {
      const l = route('vent', side, code)
      const cells = duct(l)
      const key = [side, cells.length, cells.at(-1)!.x].join('/')
      if (paths.has(key)) continue
      paths.add(key)
      const end = cells.at(-1)!
      const models = build(l)
      const sleeves = models('ductJoint')
      const skins = models('ductLiner')
      const decks = models('ductDeck')
      const frames = models('ventFrame')
      expect(frames).toHaveLength(1)
      expect(sleeves).toHaveLength(cells.length - Number(side < 0))
      expect(skins).toHaveLength(2 * cells.length)
      expect(decks).toHaveLength(cells.length)
      const frame = frames[0].mesh
      expect(frame.position.z).toBeCloseTo(end.z + 0.73 * side, 4)
      const face = new Vector3(0, 0, -side)
      const entry = new Raycaster(new Vector3(end.x, 0.7, end.z + side * 1.35), face)
      expect(entry.intersectObject(frame)).toHaveLength(0)
      entry.ray.origin.y = 1.09
      expect(entry.intersectObject(frame).length).toBeGreaterThan(0)
      const metal = [...sleeves, ...skins, ...decks, ...frames].map((item) => item.mesh)
      const path = [l, ...cells, { x: end.x, z: end.z + 1.22 * side }]
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j]
        const d = new Vector3(b.x - a.x, 0, b.z - a.z)
        const length = d.length()
        d.normalize()
        for (const width of [-0.27, 0, 0.27])
          for (const h of [0.21, 0.88]) {
            const ray = new Raycaster(
              new Vector3(a.x + d.z * width, h, a.z - d.x * width),
              d,
              0,
              length,
            )
            expect(ray.intersectObjects(metal)).toHaveLength(0)
          }
      }
    }
  expect(paths.size).toBeGreaterThanOrEqual(10)
})

it('lands the clamps and grooved treads on both inclined stiles for either shaft offset', () => {
  for (const reverse of [true, false])
    for (const code of [0, 1]) {
      const l = route('ladder', 1, code, reverse)
      const direction = -ladderFace(l)
      const models = build(l)
      const steps = models('ladderTread')
      expect(steps.length).toBeGreaterThan(20)
      for (const { mesh, bounds } of steps) {
        const x = l.x + ladderShift(l, mesh.position.y)
        expect(mesh.position.x).toBeCloseTo(x, 5)
        expect(bounds.min.x).toBeLessThan(x - 0.366)
        expect(bounds.max.x).toBeGreaterThan(x + 0.366)
        const z = l.z + direction * 0.62
        expect(bounds.min.z).toBeLessThan(z)
        expect(bounds.max.z).toBeGreaterThan(z)
      }
      const anchors = models('ladderAnchor')
      expect(anchors.length).toBeGreaterThan(10)
      for (const { mesh, bounds } of anchors) {
        expect(Math.abs(mesh.position.x - l.x - ladderShift(l, mesh.position.y))).toBeCloseTo(
          0.366,
          5,
        )
        const wall = direction > 0 ? bounds.max.z : bounds.min.z
        // The shim beds half a millimetre into the backing wall.
        expect((wall - l.z) * direction).toBeCloseTo(0.9005, 4)
        const axis = new Vector3(mesh.position.x, mesh.position.y, l.z + direction * 0.62)
        expect(bounds.containsPoint(axis)).toBe(true)
      }
    }
})

it('keeps the upper grips aligned with the deck sockets and the guard open toward the landing', () => {
  for (const reverse of [true, false]) {
    const l = route('ladder', -1, 0, reverse)
    const side = ladderFace(l)
    const models = build(l)
    const grips = models('ladderGrip')
    const shoes = models('ladderShoe')
    const [rail] = models('hatchGuard')
    expect(grips).toHaveLength(2)
    expect(shoes).toHaveLength(2)
    for (const { mesh, bounds } of grips) {
      expect(bounds.min.y).toBeCloseTo(0.643, 4)
      expect(bounds.max.y).toBeCloseTo(1.054, 4)
      const foot = shoes.find((o) => Math.abs(o.mesh.position.x - mesh.position.x) < 0.01)!
      expect(foot.bounds.min.y).toBeCloseTo(0, 4)
      expect(foot.bounds.containsPoint(new Vector3(mesh.position.x, 0.17, mesh.position.z))).toBe(
        true,
      )
    }
    const eye = new Vector3(l.x, 0.48, l.z)
    const near = new Raycaster(eye, new Vector3(0, 0, side))
    expect(near.intersectObject(rail.mesh)).toHaveLength(0)
    const far = new Raycaster(eye, new Vector3(0, 0, -side))
    expect(far.intersectObject(rail.mesh)[0].distance).toBeCloseTo(0.785, 2)
  }
})
