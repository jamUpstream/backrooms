import { expect, it } from 'vitest'
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { type Box } from '../src/gen/types'
import { furnishings } from '../src/render/furnishings'

function visit(seed: number, key: 'sofa' | 'loveseat' | 'register') {
  const p = locateExhibit(seed, key)!
  const [i, j] = p.id.split(',').map(Number)
  return room(seed, i, j, p.level)
}

const material = new MeshBasicMaterial({ side: DoubleSide })
function fixture(b: Box) {
  const mesh = new Mesh(furnishings[b.profile as keyof typeof furnishings](), material)
  mesh.position.set(b.x, b.y, b.z)
  mesh.scale.set(b.w, b.h, b.d)
  mesh.updateMatrixWorld()
  return { mesh, bounds: new Box3().setFromObject(mesh) }
}

function top(mesh: Mesh, x: number, z: number) {
  return new Raycaster(new Vector3(x, 2, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0].point.y
}

it('fits two or three seat modules between the arms and supports them on the frame', () => {
  for (const key of ['sofa', 'loveseat'] as const) {
    const r = visit(2417, key)
    const frames = r.boxes.filter((b) => b.profile === 'sofaFrame')
    const pillows = r.boxes.filter((b) => b.profile === 'sofaCushion')
    expect(frames).toHaveLength(key === 'sofa' ? 1 : 4)
    expect(pillows).toHaveLength(key === 'sofa' ? 3 : 11)
    for (const b of frames) {
      const { mesh, bounds } = fixture(b)
      expect(bounds.min.y).toBeCloseTo(0, 5)
      expect(r.solids).toContainEqual({ x: b.x, z: b.z, w: b.w, h: 0.354, d: 0.83, a: 0 })
      const seats = pillows.filter((c) => c.z === b.z && Math.abs(c.x - b.x) < b.w / 2)
      expect(seats).toHaveLength(b.w === 1.81 ? 2 : 3)
      let right = bounds.min.x
      for (const c of seats) {
        const cushion = fixture(c).bounds
        expect(c.color).toBe(b.color)
        expect(cushion.min.x).toBeGreaterThan(right)
        expect(cushion.max.x).toBeLessThan(bounds.max.x)
        expect(cushion.max.z).toBeLessThan(bounds.max.z)
        const overlap = top(mesh, c.x, c.z) - cushion.min.y
        expect(overlap).toBeGreaterThanOrEqual(0)
        expect(overlap).toBeLessThan(0.006)
        right = cushion.max.x
      }
    }
  }
})

it('keeps both shade finishes on the floor lamp clear of the nearest sofa', () => {
  const tones = new Set<number>()
  for (let seed = 0; seed < 32; seed++) {
    const r = visit(seed, 'sofa')
    const lamp = r.boxes.find((b) => b.profile === 'readingLamp')!
    const frame = r.boxes.find((b) => b.profile === 'sofaFrame')!
    tones.add(lamp.color)
    const { bounds } = fixture(lamp)
    expect(bounds.min.y).toBeCloseTo(0, 5)
    expect(bounds.max.y).toBeLessThan(r.h)
    expect(fixture(frame).bounds.min.x - bounds.max.x).toBeGreaterThan(0.06)
  }
  expect(tones).toEqual(new Set([0xdbb370, 0xcc8d48]))
})

it('rests the drawer and customer display on the bare worktop inside the checkout rails', () => {
  const r = visit(2417, 'register')
  const lane = r.boxes.find((b) => b.profile === 'checkoutLane')!
  const till = r.boxes.find((b) => b.profile === 'cashRegister')!
  const { mesh, bounds } = fixture(lane)
  const register = fixture(till)
  expect(bounds.min.y).toBeCloseTo(0, 5)
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(0.992, 4)
  expect(register.bounds.min.x).toBeGreaterThan(bounds.min.x)
  expect(register.bounds.max.x).toBeLessThan(bounds.max.x)
  expect(register.bounds.max.z).toBeLessThan(bounds.max.z)
  expect(register.bounds.max.y).toBeLessThan(r.h)
  for (const [x, z] of [
    [-0.23, -0.09],
    [-0.23, 0.09],
    [0.23, 0.09],
    [0.23, -0.09],
    [0.409, -0.14],
  ]) {
    const y = top(mesh, till.x + x, till.z + z)
    const base = new Raycaster(
      new Vector3(till.x + x, 0, till.z + z),
      new Vector3(0, 1, 0),
    ).intersectObject(register.mesh)[0]
    expect(base.point.y).toBeCloseTo(y, 5)
  }
})
