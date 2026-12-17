import { expect, it } from 'vitest'
import { Box3, type BufferAttribute, MeshBasicNodeMaterial, Raycaster, Vector3 } from 'three/webgpu'
import { builder } from '../src/gen/build'
import { playground, slideBed } from '../src/gen/playground'
import { type Room } from '../src/gen/types'
import { town } from '../src/levels/motion/layout'
import { village } from '../src/render/stopmotion/models'
import { fixtures } from './fixtureMeshes'

function tower(seed: number, h: number) {
  const r: Room = { scene: 'play', boxes: [], solids: [], cuts: [], lamps: [], h, x: 0, z: 0 }
  builder(r).part(6, -0.1, 6, 12, 0.2, 12, 0)
  playground(r, seed)
  return fixtures(r)
}

it('seats the molded chute, mats and upright anchors from low rooms to high bridges', () => {
  for (const [seed, h] of [2.48, 2.99, 3.29, 3.34, 3.6, 4.3].entries()) {
    const parts = tower(seed, h)
    const posts = parts('playPost')
    expect(posts).toHaveLength(16)
    for (const p of posts) expect(p.bounds.min.y).toBeCloseTo(0, 5)
    const [{ mesh }] = parts('slide')
    const { x, z } = mesh.position
    const deck = mesh.scale.y
    const mat = parts('playMat').find((p) => Math.abs(p.mesh.scale.x - 1.31) < 0.001)!
    expect(mat.bounds.min.y).toBeCloseTo(0, 5)
    for (const t of [0.001, 0.28, 0.54, 0.82, 0.965, 0.998]) {
      const ray = new Raycaster(
        new Vector3(x, h, z + (t - 0.5) * mesh.scale.z),
        new Vector3(0, -1, 0),
      )
      const hits = ray.intersectObject(mesh)
      expect(Math.abs(h - hits[0].distance - deck * slideBed(t))).toBeLessThan(
        t > 0.97 ? 0.02 : 0.002,
      )
      if (t > 0.97) expect(hits.at(-1)!.point.y).toBeLessThanOrEqual(mat.bounds.max.y)
    }
  }
})

it('keeps both tube orientations hollow with open side ports and a continuous lower shell', () => {
  for (const h of [2.48, 3.29, 3.34, 4.3]) {
    const parts = tower(2417, h)
    const sleeves = parts('barrel')
    const rings = parts('tubeFlange')
    expect(sleeves).toHaveLength(3)
    expect(rings).toHaveLength(4)
    const axis = h >= 3.34 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1)
    const side = new Vector3(axis.z, 0, axis.x)
    const meshes = [...sleeves, ...rings].map((p) => p.mesh)
    const start = rings[0].mesh.position.clone().addScaledVector(axis, -0.15)
    expect(new Raycaster(start, axis).intersectObjects(meshes)).toHaveLength(0)
    for (const { mesh } of sleeves) {
      expect(new Raycaster(mesh.position, side).intersectObject(mesh)).toHaveLength(0)
      for (const t of [-0.41, -0.17, 0, 0.23, 0.46]) {
        const ray = new Raycaster(
          mesh.position.clone().addScaledVector(axis, mesh.scale.z * t),
          new Vector3(0, -1, 0),
        )
        expect(ray.intersectObject(mesh)[0].distance).toBeCloseTo(0.411, 3)
      }
    }
  }
})

it('keeps the Motion ball pit walls seated around the original ball packing limits', () => {
  const core = town(2417)
  const pit = core.items.find((o) => o.kind === 'pit')!
  const surface = new MeshBasicNodeMaterial()
  const batch = village({ core: { ...core, items: [pit] } }, true).build({ surface })
  const wall = batch.layersOfPaint.find(
    (g) => g.mesh.geometry.hasAttribute('finish') && g.mesh.count === 14,
  )!
  const bounds = wall.parts.map((part) =>
    new Box3()
      .setFromBufferAttribute(wall.mesh.geometry.getAttribute('position') as BufferAttribute)
      .applyMatrix4(part.m),
  )
  const insideX = pit.w * 0.48 - 0.13,
    insideZ = pit.d * 0.49 - 0.145
  for (const b of bounds) {
    expect(b.min.y).toBeCloseTo(pit.y, 4)
    expect(b.max.y).toBeCloseTo(pit.y + 0.52, 4)
    expect(
      b.max.x <= pit.x - insideX + 0.001 ||
        b.min.x >= pit.x + insideX - 0.001 ||
        b.max.z <= pit.z - insideZ + 0.001 ||
        b.min.z >= pit.z + insideZ - 0.001,
    ).toBe(true)
    expect(bounds.filter((other) => other !== b && b.intersectsBox(other))).toHaveLength(2)
  }
  batch.dispose()
  surface.dispose()
})
