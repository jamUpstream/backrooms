import { expect, it } from 'vitest'
import { Raycaster, Vector3 } from 'three/webgpu'
import { overhangs } from '../src/ai/headroom'
import { intersects } from '../src/ai/navigation'
import { ajar } from '../src/gen/remnants'
import { blindDoor, doorFrame } from '../src/gen/joinery'
import { passage } from '../src/gen/portals'
import { passageAt } from '../src/gen/routes'
import { locateExhibit } from '../src/gen/showcase'
import { M, type Room } from '../src/gen/types'
import { fixtures } from './fixtureMeshes'
import { meshRoom, hingeTag } from '../src/render/geometry'

function empty(): Room {
  return { x: 0, z: 0, h: 3, boxes: [], solids: [], cuts: [], lamps: [] }
}

it('matches rendered frame headroom to the clearance used by navigation on both axes', () => {
  for (const yaw of [0, -Math.PI / 2]) {
    const r = empty()
    doorFrame(r, 6, 6, yaw, 1.33, 2.1525, 0.266, 0x967949)
    const roofs = overhangs(r.boxes)
    const [frame] = fixtures(r)('doorFrame')
    const p = { x: 6, z: 6 }
    const overhead = roofs.filter((b) => intersects(p, p, b, 0.34))
    expect(overhead).toHaveLength(1)
    const up = new Raycaster(new Vector3(6, 0.1, 6), new Vector3(0, 1, 0))
    expect(up.intersectObject(frame.mesh)[0].point.y).toBeCloseTo(overhead[0].bottom, 4)
    for (const sign of [-1, 1]) {
      const side = new Raycaster(
        new Vector3(6, 1, 6),
        new Vector3(Math.cos(yaw) * sign, 0, -Math.sin(yaw) * sign),
      )
      const hit = side.intersectObject(frame.mesh)[0]
      expect(hit.distance).toBeCloseTo(sign === 1 ? 0.5735 : 0.577, 3)
      expect(roofs.some((b) => b.bottom === 0 && intersects(hit.point, hit.point, b, 0.005))).toBe(
        true,
      )
    }
  }
})

function checkHardware(r: Room) {
  const models = fixtures(r)
  const [leaf] = models('woodLeaf')
  const locks = models('mortise')
  expect(locks).toHaveLength(2)
  expect(models('doorHinge')).toHaveLength(3)
  for (const { mesh } of locks) {
    const normal = new Vector3(0, 0, 1).applyQuaternion(mesh.quaternion)
    const ray = new Raycaster(mesh.position, normal.negate())
    const hit = ray.intersectObject(leaf.mesh)[0]
    expect(hit.distance).toBeCloseTo(0.079, 4)
    const plate = ray.intersectObject(mesh).at(-1)!
    expect(plate.distance - hit.distance).toBeCloseTo(0.0005, 4)
  }
}

it('seats both lock plates and preserves the floor slit across the seeded hinge angles', () => {
  for (const west of [false, true])
    for (let code = 0; code < 8; code++) {
      const r = empty()
      ajar(r, west, 5, code)
      expect(fixtures(r)('woodLeaf')[0].bounds.min.y).toBeCloseTo(0.0195, 4)
      expect(overhangs(r.boxes).every((o) => o.bottom > 1.6)).toBe(true)
      checkHardware(r)
    }
})

it('turns the wide passage mesh along the through-level collision slab', () => {
  const exhibit = locateExhibit(2417, 'passageDoor')!
  const [i, j] = exhibit.id.split(',').map(Number)
  const link = passageAt(2417, i, j, 0)!
  expect(link.side).toBe(1)
  const r = empty()
  passage(r, link, M.Paper, 0xfff0c4)
  checkHardware(r)
  const [leaf] = fixtures(r)('woodLeaf')
  expect(leaf.bounds.min.z).toBeCloseTo(6.304, 4)
  expect(leaf.bounds.max.z).toBeGreaterThan(7.712)
  expect(leaf.bounds.max.x).toBeLessThan(3 - 0.6)
})

it('packs a common pivot for the moving panel and knob while the three hinge pins remain fixed', () => {
  const r = empty()
  blindDoor(r, 3, 0, 0, 0x886b51, true)
  const d = meshRoom(r, [r]).details
  const pivots = []
  for (let i = 0; i < d.length; i += 13)
    if (d[i + 12] >= hingeTag) pivots.push(d[i + 12] - hingeTag)
  expect(pivots).toHaveLength(2)
  expect(pivots[0]).toBe(pivots[1])
  const pins = fixtures(r)('doorHinge')
  expect(pins).toHaveLength(3)
  for (const { mesh } of pins) {
    expect(mesh.position.x).toBeCloseTo(pivots[0], 4)
    expect(mesh.position.z).toBeCloseTo(0.173, 4)
  }
})
