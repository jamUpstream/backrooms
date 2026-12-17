import { expect, it } from 'vitest'
import { BufferAttribute, Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { trunks, vigil } from './studio-models'
import { apparition } from '../src/render/glitch/faces'
import { Fauna } from '../src/render/water/fauna'
import { Aquatic, species } from '../src/entities/water/tide'
import { site } from '../src/water/volumes'
import { Navigation, distance } from '../src/ai/navigation'
import { room } from '../src/gen/room'
import { Entity, Encounters } from '../src/entities/encounters'
import { spawnTest } from '../src/entities/testing'
import { Body } from '../src/render/bodies'
import { Appearance } from '../src/entities/peekers/family'
import { heavy, spindle } from '../src/entities/creatures/rig'
import { skeleton } from '../src/entities/water/rig'
import { SPAWN } from '../src/gen/types'

const space = { seed: 2417, level: 0 as const, storey: 0, tiles: new Map([['0,0', room(2417)]]) }
it('keeps the 22 original casts indexed, finite and painted', () => {
  const shapes = Object.values(vigil)
  expect(shapes).toHaveLength(22)
  for (const { p, n, finish, paint, indices } of shapes) {
    expect(p.count).toBeGreaterThan(500)
    for (const a of [p, n, finish, paint]) {
      expect(a.count).toBe(p.count)
      expect(a.array.every(Number.isFinite)).toBe(true)
    }
    expect(indices.length % 3).toBe(0)
    expect(indices.every((i) => i < p.count)).toBe(true)
    expect(new Set(paint.array).size).toBeGreaterThan(4)
  }
})
it('keeps independently moving apparitions out of the immutable bind pose', () => {
  for (const key of ['drifter', 'crawler', 'smiler'] as const) {
    const bind = vigil[key],
      a = apparition(bind),
      b = apparition(bind)
    const original = bind.p.getY(0)
    a.geometry.attributes.position.setY(0, 9)
    expect(bind.p.getY(0)).toBe(original)
    expect(b.geometry.attributes.position.getY(0)).toBe(original)
    expect(b.geometry.attributes.color.getX(0)).toBeCloseTo(bind.paint.getX(0) ** 2)
    for (const m of [a, b]) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
})
it('fits the detailed bodies at both distances, freezing every part of a stationary Watcher', () => {
  const nav = new Navigation(space)
  nav.sync()
  const mat = new MeshBasicNodeMaterial()
  for (const k of [
    'watcher',
    'listener',
    'dark',
    'sitter',
    'standing',
    'witness',
    'passerby',
    'wick',
    'bell',
  ] as const) {
    const group = new Group(),
      e = new Entity(k, { x: 6, z: 6 }, 812)
    const body = new Body(e, group, mat)
    const geo = (group.children[0] as Mesh).geometry
    for (const d of [2, 21]) {
      const observer = { x: 6, z: 6 + d }
      body.update(nav, observer)
      const pos = geo.attributes.position as BufferAttribute
      const count = pos.updateRanges[0].count / 3
      // Face grids include the entire jaw, from pole to pole, at both LODs.
      const sides = d === 2 ? 64 : ['standing', 'sitter', 'passerby'].includes(k) ? 20 : 32
      const faceCount = sides * (sides * 0.75 + 1)
      expect(count).toBeGreaterThan(
        k === 'bell' ? 22 * 4 * 7 : k === 'wick' ? 2 * 35 * 7 : faceCount + 500,
      )
      expect(Math.max(...geo.index!.array.subarray(0, geo.drawRange.count))).toBe(count - 1)
      expect(count).toBeLessThanOrEqual(pos.count)
      expect(geo.drawRange.count).toBeLessThanOrEqual(geo.index!.count)
      expect(geo.index!.array.subarray(0, geo.drawRange.count).every((i) => i < count)).toBe(true)
      const before = pos.array.slice(0, count * 3)
      expect(before.every(Number.isFinite)).toBe(true)
      e.age += 1.7
      body.update(nav, observer)
      if (k === 'watcher') expect(before.every((v, i) => pos.array[i] === v)).toBe(true)
    }
    body.dispose()
  }
  mat.dispose()
})
it('only allows three metre close-ups for held exhibits', () => {
  const ai = new Encounters(space)
  const p = { ...SPAWN, yaw: 0 }
  expect(distance(p, spawnTest(ai, p, 'watcher', 3, true)!)).toBeCloseTo(3)
  expect(distance(p, spawnTest(ai, p, 'watcher', 3, false)!)).toBeGreaterThanOrEqual(4.99)
})
it('reuses the aquatic head buffers across five colonies, culls and disposes them', () => {
  const fauna = new Fauna(),
    w = site(2417, 1, -1)
  const heads = (fauna.mesh.children[0] as Mesh).geometry
  const p = heads.attributes.position as BufferAttribute
  for (const k of species) {
    const group = Array.from({ length: 5 }, () => new Aquatic(k, w))
    for (let i = 0; i < group.length; i++) group[i].yaw = i * 1.3
    fauna.draw(group, w.x, 0, w.z)
    const size = vigil[k].p.count * 5
    expect(p.updateRanges[0].count).toBe(size * 3)
    expect(size).toBeLessThanOrEqual(p.count)
    expect(heads.drawRange.count).toBe(vigil[k].indices.length * 5)
    expect(heads.drawRange.count).toBeLessThanOrEqual(heads.index!.count)
    expect(heads.index!.array.subarray(0, heads.drawRange.count).every((i) => i < size)).toBe(true)
    expect(p.array.subarray(0, size * 3).every(Number.isFinite)).toBe(true)
    fauna.draw(group, w.x + 40, 0, w.z)
    expect(heads.drawRange.count).toBe(0)
  }
  let disposed = false
  heads.addEventListener('dispose', () => (disposed = true))
  fauna.mesh.geometry.dispose()
  expect(disposed).toBe(true)
  fauna.mesh.material.dispose()
})

it('keeps all three anatomical surfaces indexed, distinct and correctly wound', () => {
  for (const cast of Object.values(trunks)) {
    const { p, n, indices } = cast
    expect(p.count).toBeGreaterThan(3000)
    expect(indices.every((i) => i < p.count)).toBe(true)
    expect(p.array.every(Number.isFinite)).toBe(true)
    // Front, rear and side faces should all have outward normals.
    let outward = 0
    for (let i = 0; i < p.count; i++) {
      const dot = p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)
      if (dot > 0) outward++
    }
    expect(outward / p.count).toBeGreaterThan(0.76)
  }
})
it('uploads complete anatomical rigs with valid normals through a full walking cycle', () => {
  const nav = new Navigation(space)
  nav.sync()
  const material = new MeshBasicNodeMaterial()
  for (const species of ['heavy', 'spindle'] as const) {
    const group = new Group()
    const e = new Appearance(species, { x: 6, y: 0, z: 6, yaw: 0 }, 513, 1)
    const body = new Body(e, group, material)
    const g = (group.children[0] as Mesh).geometry
    for (let f = 0; f < 24; f++) {
      const phase = f / 24
      const rig =
        species === 'heavy'
          ? heavy(phase * 1.18, phase * 3)
          : spindle(phase * 1.18, phase * 3, 0, undefined, phase < 0.5)
      body.sighting(e, rig, nav, false, phase * 3, 0, 0)
      const normal = g.getAttribute('normal') as BufferAttribute
      const count = normal.updateRanges[0].count
      expect(count).toBeLessThanOrEqual(normal.array.length)
      expect(normal.array.subarray(0, count).every(Number.isFinite)).toBe(true)
      expect(g.index!.array.subarray(0, g.drawRange.count).every((i) => i < count / 3)).toBe(true)
      if (species === 'heavy')
        expect(count / 3).toBeGreaterThan(trunks.heavy.p.count + vigil.heavy.p.count)
    }
    body.dispose()
  }
  material.dispose()
})
it('retains both grasping tips and all free branches on the same colony', () => {
  const e = new Aquatic('undertow', site(47, 1, -1))
  const rest = skeleton(e)
  e.grip = { x: 1, y: 1, z: 1 }
  const reach = skeleton(e)
  expect(reach.length).toBe(rest.length)
  expect(reach.length).toBeGreaterThan(250)
  for (const i of [16, 32]) {
    const tip = reach[i]
    expect(Math.hypot(tip.x - 1, tip.y - 1, tip.z - 1)).toBeLessThan(1e-6)
  }
  expect(reach.slice(33)).toEqual(rest.slice(33))
})
