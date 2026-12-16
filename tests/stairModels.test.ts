import { expect, it } from 'vitest'
import { Raycaster, Vector3 } from 'three/webgpu'
import { passage } from '../src/gen/portals'
import { stairPit } from '../src/gen/pit'
import { stairFloor, STAIRS, TURN } from '../src/gen/routes'
import { M, type Room } from '../src/gen/types'
import { fixtures } from './fixtureMeshes'

function stairRoom(side: number, returns = false, exposed = true) {
  const r: Room = { x: 0, z: 0, h: 3, boxes: [], cuts: [], solids: [], lamps: [] }
  if (side === 0) stairPit(r, 0)
  else
    passage(
      r,
      {
        x: 3,
        z: 6,
        level: 0,
        to: exposed ? 0 : 3,
        kind: 'stairs',
        side,
        code: 147,
        returns,
        offset: -4.76 * side,
        storey: exposed ? -side : undefined,
      },
      M.Paper,
      0xdec998,
    )
  return r
}

it('keeps the tread surface on the walking slope with the grip strip facing downhill', () => {
  for (const side of [1, -1])
    for (const turns of [false, true]) {
      const parts = fixtures(stairRoom(side, turns))
      const treads = parts('stairStep')
      expect(treads).toHaveLength(turns ? 17 : 14)
      for (const { mesh } of treads) {
        const { x, y, z } = mesh.position
        const elevation = turns
          ? stairFloor(side, x - 3, side * (z - 6))
          : (z - 6) * 0.5 - 2.38 * side
        expect(Math.abs(elevation - y)).toBeLessThan(0.0032)
        const downhill = turns && x > 4 ? 1 : -1
        const probe = new Raycaster(new Vector3(x, y + 0.15, z), new Vector3(0, -1, 0))
        expect(probe.intersectObject(mesh)[0].point.y).toBeCloseTo(y, 4)
        probe.ray.origin.z += downhill * 0.144
        expect(probe.intersectObject(mesh)[0].point.y).toBeGreaterThan(y + 0.0008)
        probe.ray.origin.z -= downhill * 0.288
        expect(probe.intersectObject(mesh)[0].point.y).toBeCloseTo(y, 4)
      }
      if (turns) {
        const [platform] = parts('stairLanding')
        expect(platform.bounds.min.x).toBeCloseTo(3 - TURN.width / 2, 4)
        expect(platform.bounds.max.x).toBeCloseTo(3 + TURN.x + TURN.width / 2, 4)
        expect(platform.bounds.max.y).toBeCloseTo(-side * 7 * TURN.rise, 2)
      }
    }
})

it('overlaps both tread meshes at the transition without exposing the top riser to clipping', () => {
  for (const turns of [false, true]) {
    const last = (s: number) => fixtures(stairRoom(s, turns))('stairStep').at(-1)!
    const upper = last(1),
      lower = last(-1)
    expect(upper.bounds.min.z).toBeGreaterThan(6)
    expect(lower.bounds.max.z).toBeGreaterThan(upper.bounds.min.z)
    expect(upper.mesh.position.y + 4.76 - lower.mesh.position.y).toBeCloseTo(turns ? 0.14 : 0.17, 4)
    expect(upper.bounds.min.y + 4.76).toBeLessThan(lower.bounds.max.y)
  }
})

it('fixes every bracket to a rail and a wall or a bolted upright, including the stair pit', () => {
  for (const r of [
    stairRoom(0),
    stairRoom(1),
    stairRoom(-1),
    stairRoom(1, false, false),
    stairRoom(1, true),
    stairRoom(-1, true),
  ]) {
    const models = fixtures(r)
    const posts = models('guardPost')
    const supports = models('railBracket')
    expect(supports.length).toBeGreaterThan(8)
    const runs = r.boxes.filter((b) => b.round)
    for (const { mesh } of supports) {
      const point = mesh.position
      const connected = runs.some((b) => {
        const dx = point.x - b.x,
          dz = point.z - b.z
        const along = dx * Math.sin(b.a) + dz * Math.cos(b.a)
        const pitch = b.pitch ?? 0
        return (
          Math.abs(dx * Math.cos(b.a) - dz * Math.sin(b.a)) < 0.001 &&
          Math.abs(along) <= (b.d * Math.cos(pitch)) / 2 + 0.001 &&
          Math.abs(point.y - b.y + along * Math.tan(pitch)) < 0.001
        )
      })
      expect(connected).toBe(true)
      const base = mesh.localToWorld(new Vector3(0, -0.104 / 0.15, -1))
      const fixed = r.boxes
        .filter((b) => r.solids.includes(b))
        .some(
          (b) =>
            Math.abs(base.x - b.x) <= b.w / 2 + 0.001 &&
            Math.abs(base.z - b.z) <= b.d / 2 + 0.001 &&
            base.y <= b.y + b.h / 2 + 0.001,
        )
      if (!fixed) {
        const post = posts.find(
          (o) =>
            Math.abs(o.mesh.position.z - base.z) < 0.001 &&
            Math.abs(o.mesh.position.x - base.x) < 0.11,
        )
        expect(post).toBeDefined()
        expect(
          runs.some(
            (b) =>
              Math.abs(b.y - base.y) < 0.001 &&
              Math.abs(b.z - base.z) < 0.001 &&
              Math.abs(b.x - base.x) < b.d / 2 &&
              Math.abs(b.x - post!.mesh.position.x) < b.d / 2,
          ),
        ).toBe(true)
      }
    }
    if (posts.length) {
      expect(posts.length).toBeGreaterThanOrEqual(10)
      for (const { mesh, bounds } of posts) {
        const { x, z } = mesh.position
        const curb = r.boxes.find(
          (b) =>
            r.solids.includes(b) && Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2,
        )!
        // The 18 mm foot plate is sunk 1 mm into the curb.
        expect(bounds.min.y).toBeCloseTo(curb.y + curb.h / 2 - 0.001, 4)
      }
    }
  }
})

it('leaves the warm lenses visible through their metal housings and keeps the pit landing level', () => {
  for (const r of [
    stairRoom(0),
    stairRoom(1),
    stairRoom(-1),
    stairRoom(1, true),
    stairRoom(-1, true),
  ]) {
    const models = fixtures(r)
    const lights = [...models('stairLamp'), ...models('stepLamp')]
    expect(lights).toHaveLength(r.lamps.length)
    for (const { mesh } of lights) {
      const lens = r.boxes.find(
        (b) => b.m === M.Diffuser && mesh.position.distanceTo(new Vector3(b.x, b.y, b.z)) < 0.1,
      )!
      expect(lens.power).toBeGreaterThan(0)
      const origin = new Vector3(lens.x, lens.y, lens.z)
      const dir = origin.clone().sub(mesh.position).normalize()
      // Sample through an opening between the slats, away from the wire cage.
      origin.add(new Vector3(0.03, 0.011, 0).applyQuaternion(mesh.quaternion))
      expect(new Raycaster(origin, dir).intersectObject(mesh)).toHaveLength(0)
    }
  }
  const parts = fixtures(stairRoom(0))
  const [base] = parts('stairLanding')
  expect(base.mesh.position.y).toBeCloseTo(-STAIRS.count * STAIRS.rise, 4)
  expect(base.bounds.max.z).toBeCloseTo(parts('stairStep').at(-1)!.bounds.min.z, 2)
})
