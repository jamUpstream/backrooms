import { expect, it } from 'vitest'
import { Raycaster, Vector3 } from 'three/webgpu'
import { fixtures } from './fixtureMeshes'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { resolve } from '../src/player/player'

function preview(seed: number, key: 'truck' | 'market') {
  const p = locateExhibit(seed, key)!
  const [i, j] = p.id.split(',').map(Number)
  return room(seed, i, j, p.level)
}

it('rests both tyres on the floor and supports the loose cartons on the steel toe', () => {
  const r = preview(2417, 'truck')
  const models = fixtures(r)
  const [frame] = models('handTruck')
  const { x, z } = frame.mesh.position
  expect(frame.id).toBeUndefined()
  const plate = r.solids.find((s) => s.supportOnly)!
  const boxes = models('packingBox').sort((a, b) => a.bounds.min.y - b.bounds.min.y)
  expect(boxes).toHaveLength(2)
  expect(boxes[0].id).not.toBe(boxes[1].id)
  expect(r.loose![boxes[0].id!].y).toBeCloseTo(plate.h!, 6)
  for (const dx of [-0.252, 0.252]) {
    const up = new Raycaster(new Vector3(x + dx, -0.1, z - 0.11), new Vector3(0, 1, 0))
    expect(up.intersectObject(frame.mesh)[0].point.y).toBeCloseTo(0, 4)
  }
  for (const dx of [-0.22, 0.22]) {
    const rib = new Raycaster(
      new Vector3(x + Math.sign(dx) * 0.132, 0.4, z + 0.18),
      new Vector3(0, -1, 0),
    )
    expect(rib.intersectObject(frame.mesh)[0].point.y).toBeCloseTo(boxes[0].bounds.min.y, 4)
    const down = new Raycaster(new Vector3(x + dx, 0.4, z + 0.32), new Vector3(0, -1, 0))
    expect(down.intersectObject(frame.mesh)[0].point.y).toBeCloseTo(plate.h!, 3)
  }
})

it('fits each rack within its original row and keeps the central aisle clear over 100 seeds', () => {
  const heights = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const r = preview(seed, 'market')
    const rows = r.solids.filter((s) => s.h === 1.912 && s.w === 0.96)
    expect(rows).toHaveLength(4)
    for (const row of rows) {
      const posts = r.boxes
        .filter((b) => b.profile === 'rackPost' && b.x === row.x)
        .sort((a, b) => a.z - b.z)
      const shelves = r.boxes.filter((b) => b.profile === 'rackShelf' && b.x === row.x)
      expect(posts).toHaveLength(4)
      expect(shelves).toHaveLength(15)
      expect(posts[0].z - posts[0].d / 2).toBeCloseTo(row.z - row.d / 2, 6)
      expect(posts[3].z + posts[3].d / 2).toBeCloseTo(row.z + row.d / 2, 6)
      for (const shelf of shelves) {
        heights.add(shelf.y)
        const start = posts.findIndex((p) => p.z > shelf.z) - 1
        if (
          start < 0 ||
          Math.abs(shelf.z - shelf.d / 2 - posts[start].z - 0.001) > 0.00001 ||
          Math.abs(shelf.z + shelf.d / 2 - posts[start + 1].z + 0.001) > 0.00001
        )
          throw Error('Shelf missed an upright on seed ' + seed)
      }
    }
    for (let k = 0; k <= 45; k++) {
      const p = { x: r.x * 12 + 6, z: r.z * 12 + 1.5 + k * 0.2 }
      if (r.solids.some((s) => resolve({ ...p }, s, 0.35)))
        throw Error('Blocked market aisle on seed ' + seed)
    }
  }
  expect(heights.size).toBe(7)
})

it('mounts the ticket backs against the channel on both faces without overlapping', () => {
  const models = fixtures(preview(2417, 'market'))
  const shelves = models('rackShelf')
  const labels = models('shelfTicket')
  expect(new Set(labels.map(({ mesh }) => Math.sign(mesh.rotation.y))).size).toBe(2)
  for (const { mesh, bounds } of labels) {
    const { x, y, z } = mesh.position
    const side = Math.sign(mesh.rotation.y)
    const adjacent = shelves.filter(
      (s) =>
        Math.abs(s.mesh.position.y - y - 0.011) < 0.0001 &&
        z >= s.bounds.min.z - 0.002 &&
        z <= s.bounds.max.z + 0.002 &&
        Math.abs(s.mesh.position.x - x + side * 0.478) < 0.0001,
    )
    expect(adjacent.length).toBeGreaterThan(0)
    const hit = new Raycaster(
      new Vector3(x + 0.01 * side, y, z),
      new Vector3(-side, 0, 0),
    ).intersectObjects(adjacent.map((s) => s.mesh))[0]
    expect(hit.point.x).toBeCloseTo(side > 0 ? bounds.min.x : bounds.max.x, 4)
    expect(labels.some((other) => other.mesh !== mesh && other.bounds.intersectsBox(bounds))).toBe(
      false,
    )
  }
})
