import { expect, it } from 'vitest'
import { FrontSide, Vector3, Raycaster } from 'three/webgpu'
import { room } from '../src/gen/room'
import { findHall } from '../src/gen/halls/layout'
import { locateExhibit } from '../src/gen/showcase'
import { M, type Room } from '../src/gen/types'
import { RADIUS } from '../src/player/player'
import { fixtures } from './fixtureMeshes'

const stations = ['fireBottle', 'hoseReel', 'alarmBox'] as const

function example(key: (typeof stations)[number] | 'bulkheadLamp' | 'redLantern', seed = 2417) {
  const p = locateExhibit(seed, key)!
  const [i, j] = p.id.split(',').map(Number)
  return room(seed, i, j, p.level, p.storey)
}

function installation(r: Room, key: (typeof stations)[number]) {
  const models = fixtures(r)(key)
  expect(models.length).toBeGreaterThan(0)
  for (const { mesh, bounds } of models) {
    const normal = new Vector3(0, 0, 1).applyQuaternion(mesh.quaternion)
    const back = mesh.position.clone().addScaledVector(normal, -mesh.scale.z / 2)
    const west = Math.abs(normal.x) > 0.5
    const sign = west ? normal.x : normal.z
    const support = r.solids.some((b) => {
      const along = west ? Math.abs(b.z - back.z) : Math.abs(b.x - back.x)
      const face = west ? b.x + (sign * b.w) / 2 : b.z + (sign * b.d) / 2
      return (
        Math.abs((west ? back.x : back.z) - face) < 0.0002 &&
        along + mesh.scale.x / 2 <= (west ? b.d : b.w) / 2 &&
        (b.h ?? 0) > bounds.max.y &&
        !b.a
      )
    })
    expect(support).toBe(true)
    const axis = west ? 'x' : 'z'
    const near = sign > 0 ? bounds.min : bounds.max
    const far = sign > 0 ? bounds.max : bounds.min
    expect(Math.abs(near[axis] - back[axis])).toBeLessThan(0.002)
    expect(Math.abs(far[axis] - back[axis])).toBeLessThan(RADIUS)
    expect(bounds.min.y).toBeGreaterThan(0.8)
  }
}

it('fits the equipment against a real wall within player clearance', () => {
  for (const key of stations)
    for (const seed of [2417, 11, -71]) installation(example(key, seed), key)
})

it('faces the hall aisle on all four wall orientations', () => {
  const seen = new Set<number>()
  for (let seed = 0; seed < 10 && seen.size < 4; seed++) {
    const h = findHall(seed)
    for (let i = 0; i < h.w; i++)
      for (let j = 0; j < h.d; j++) {
        if (i && j && i < h.w - 1 && j < h.d - 1) continue
        const r = room(seed, h.x + i, h.z + j)
        const b = r.boxes.find((b) => b.profile === 'fireBottle')
        if (!b || seen.has(b.a)) continue
        installation(r, 'fireBottle')
        seen.add(b.a)
      }
  }
  expect(seen.size).toBe(4)
})

it('keeps the existing four red lamp probes and leaves both faces of the suspended lantern visible', () => {
  const r = example('bulkheadLamp')
  expect(example('redLantern').boxes.some((b) => b.profile === 'redLantern')).toBe(true)
  const parts = fixtures(r)
  for (const key of ['bulkheadLamp', 'redLantern'] as const) {
    const wall = key === 'bulkheadLamp'
    const lights = parts(key)
    expect(lights).toHaveLength(2)
    for (const { mesh, bounds } of lights) {
      const b = r.boxes.find(
        (b) => b.m === M.Diffuser && mesh.position.distanceTo(new Vector3(b.x, b.y, b.z)) < 0.045,
      )!
      const l = r.lamps.find((l) => l.z === b.z && Math.abs(l.x - b.x) < 0.2)!
      expect(l.phase).toBe(wall ? 4.3 : 2.4)
      expect(l.power).toBe(wall ? 0.93 : 0.54)
      if (wall) {
        expect(Math.abs(l.x - b.x)).toBeCloseTo(0.15)
        expect(bounds.min.y).toBeGreaterThan(1.75)
      } else expect(bounds.max.y).toBeCloseTo(r.h + 0.001, 4)
      for (const sign of wall ? [1] : [-1, 1]) {
        const n = new Vector3(0, 0, sign).applyQuaternion(mesh.quaternion)
        const origin = new Vector3(0.031, 0.021, 0)
          .applyQuaternion(mesh.quaternion)
          .add(new Vector3(b.x, b.y, b.z))
        expect(new Raycaster(origin, n).intersectObject(mesh).length).toBe(0)
      }
    }
  }
})

it('presents the canvas windings toward the player through the cabinet window', () => {
  const [cabinet] = fixtures(example('hoseReel'))('hoseReel')
  const { mesh } = cabinet
  mesh.material.side = FrontSide
  // Look between the reel spokes at each winding with back faces culled.
  const forward = new Vector3(0, 0, 1).applyQuaternion(mesh.quaternion)
  for (let i = 1; i < 10; i++) {
    const origin = new Vector3(-0.027 - (0.054 + i * 0.0147), 0.007, 0.34)
      .applyQuaternion(mesh.quaternion)
      .add(mesh.position)
    const hit = new Raycaster(origin, forward.clone().negate()).intersectObject(mesh)[0]
    expect(hit.distance).toBeCloseTo(0.34 + 0.101 - 0.115, 3)
  }
})

it('reserves separate tiles for the ceiling lanterns with both fluorescent grids', () => {
  const grids = new Set<number>()
  for (let seed = 0; seed < 20; seed++) {
    const r = example('redLantern', seed)
    for (const b of r.boxes.filter((b) => b.profile === 'redLantern')) {
      for (const panel of r.boxes.filter((p) => p.profile === 'ceilingPanel')) {
        grids.add(Math.round((panel.z - 12 * r.z) * 10))
        expect(
          Math.abs(panel.x - b.x) > (panel.w + b.w) / 2 ||
            Math.abs(panel.z - b.z) > (panel.d + b.d) / 2,
        ).toBe(true)
      }
    }
  }
  expect(grids.has(93)).toBe(true)
  expect(grids.has(105)).toBe(true)
})
