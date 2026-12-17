import { expect, it } from 'vitest'
import { BufferAttribute, Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { apparition, vigil } from '../src/render/glitch/faces'
import { Fauna } from '../src/render/water/fauna'
import { Aquatic, species } from '../src/entities/water/tide'
import { site } from '../src/water/volumes'
import { Navigation, distance } from '../src/ai/navigation'
import { room } from '../src/gen/room'
import { Entity, Encounters } from '../src/entities/encounters'
import { spawnTest } from '../src/entities/testing'
import { Body } from '../src/render/bodies'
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
      expect(count).toBeGreaterThan(vigil[k].p.count)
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
