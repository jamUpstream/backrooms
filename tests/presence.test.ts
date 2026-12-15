import { expect, it } from 'vitest'
import { Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { Entity } from '../src/entities/encounters'
import { Disturbance } from '../src/entities/disturbance'
import { M, random } from '../src/gen/types'
import { Player } from '../src/player/player'
import { synthStep, stepRate } from '../src/audio/steps'
import { Navigation } from '../src/ai/navigation'
import { Body, visitorStride } from '../src/render/bodies'
import { room } from '../src/gen/room'

it('keeps the visitor meshes grounded, finite and within the rig and draw budgets', () => {
  const tiles = new Map([['0,0', room(2417, 0, 0, 0)]])
  const nav = new Navigation({ seed: 2417, storey: 0, level: 0, tiles })
  nav.sync()
  const material = new MeshBasicNodeMaterial()
  for (const kind of ['sitter', 'passerby', 'standing', 'witness'] as const) {
    const e = new Entity(kind, { x: 6, z: 6 }, 55)
    const group = new Group(),
      body = new Body(e, group, material)
    const g = (group.children[0] as Mesh).geometry,
      pos = g.getAttribute('position')
    for (const far of [false, true])
      for (let step = 0; step < (kind === 'passerby' ? 32 : 2); step++) {
        e.age = step * 0.58
        if (kind === 'passerby') e.stride = (visitorStride * step) / 32
        body.update(nav, { x: 6, z: far ? 30 : 7 })
        const count = g.drawRange.count
        expect(count).toBeLessThanOrEqual(g.index!.count)
        const vertices = g.index!.getX(count - 5) + 1
        expect(vertices).toBeLessThanOrEqual(pos.count)
        let top = 0,
          bottom = 1,
          radius = 0
        const thigh = [
          { lo: 1, hi: 0 },
          { lo: 1, hi: 0 },
        ]
        for (let i = 0; i < vertices; i++) {
          const x = pos.getX(i),
            y = pos.getY(i),
            z = pos.getZ(i)
          top = Math.max(top, y)
          bottom = Math.min(bottom, y)
          radius = Math.max(radius, Math.hypot(x, z))
          if (
            kind === 'sitter' &&
            z < -0.2 &&
            z > -0.34 &&
            y > 0.39 &&
            y < 0.64 &&
            Math.abs(x) < 0.2 &&
            g.getAttribute('surface').getX(i) === M.Fabric
          ) {
            const side = thigh[Number(x > 0)]
            side.lo = Math.min(side.lo, y)
            side.hi = Math.max(side.hi, y)
          }
        }
        expect(top * e.form.y, kind).toBeLessThanOrEqual(e.form.height)
        expect(bottom, kind).toBeCloseTo(0, 4)
        expect(radius, kind + ' at ' + step).toBeLessThanOrEqual(e.form.radius)
        if (kind === 'sitter')
          for (const side of thigh) expect(side.hi - side.lo).toBeGreaterThan(0.12)
      }
    body.dispose()
  }
  material.dispose()
})

it('keeps every near and far monster within its collision envelope and vertex budget', () => {
  const tiles = new Map([['0,0', room(2417, 0, 0, 0)]])
  const nav = new Navigation({ seed: 2417, storey: 0, level: 0, tiles })
  nav.sync()
  const material = new MeshBasicNodeMaterial()
  for (const kind of ['watcher', 'dark', 'listener'] as const) {
    for (const seed of [8247, 34, 81]) {
      const e = new Entity(kind, { x: 6, z: 6 }, seed)
      const group = new Group(),
        body = new Body(e, group, material)
      const g = (group.children[0] as Mesh).geometry
      const pos = g.getAttribute('position')
      let radius = 0,
        top = 0,
        bottom = 1
      for (let i = 0; i < 60; i++) {
        e.age = i * 0.47
        e.stride = i * 0.058
        body.update(nav, { x: 6, z: i % 5 === 0 ? 28 : 7 })
        const count = g.drawRange.count
        expect(count).toBeLessThanOrEqual(g.index!.count)
        const vertices = g.index!.getX(count - 5) + 1
        expect(vertices).toBeLessThanOrEqual(pos.count)
        expect(vertices).toBeGreaterThan(500)
        for (let j = 0; j < vertices; j++) {
          radius = Math.max(radius, Math.sqrt(pos.getX(j) ** 2 + pos.getZ(j) ** 2))
          top = Math.max(top, pos.getY(j))
          bottom = Math.min(bottom, pos.getY(j))
        }
      }
      expect(radius, kind).toBeLessThanOrEqual(e.form.radius)
      expect(top * e.form.y, kind).toBeLessThanOrEqual(e.form.height)
      expect(bottom, kind).toBeGreaterThanOrEqual(0)
      if (kind === 'watcher') {
        const before = pos.array.slice()
        e.age += 20
        body.update(nav, e)
        expect(pos.array.every((v, i) => before[i] === v)).toBe(true)
      }
      body.dispose()
    }
  }
  material.dispose()
})
it('tears the frame on sight independently of the lens and ends the burst', () => {
  const p = { x: 6, z: 6 },
    actor = new Entity('watcher', { x: 6, z: 4 }, 18)
  const d = new Disturbance()
  const frame = (enabled = true) => d.update(0.02, p, [actor], 3, true, false, false, enabled)
  frame()
  expect(d.glitch).toBe(0)
  actor.observed = true
  frame()
  expect(d.glitch).toBe(1)
  expect(d.bend).toBe(0)
  for (let i = 0; i < 36; i++) frame()
  expect(d.glitch).toBe(0)
  d.clear()
  const off = new Disturbance()
  off.update(0.02, p, [actor], 3, true, false, true, false)
  expect(off.glitch).toBe(0)
  expect(off.bend).toBeGreaterThan(0)
})
it('disturbs water once in each direction, settles, and stirs on crouched movement before a step', () => {
  for (const fps of [20, 60, 144]) {
    const p = new Player()
    const tick = (depth = 0.5) => p.update(1 / fps, [], () => true, false, false, false, depth)
    const hold = (depth = 0.5) => {
      let hits = 0
      for (let i = 0; i < fps; i++) {
        tick(depth)
        if (p.displacement > 0) hits++
      }
      return hits
    }
    expect(hold()).toBe(0)
    p.keys.add('KeyC')
    expect(hold()).toBe(1)
    expect(hold()).toBe(0)
    p.keys.add('KeyW')
    expect(tick()).toBe(false)
    expect(p.displacement).toBeGreaterThan(0)
    expect(hold()).toBeGreaterThan(0)
    p.releaseInput()
    expect(hold()).toBe(1)
    p.keys.add('KeyC')
    p.keys.add('KeyW')
    expect(hold(0)).toBe(0)
  }
})
it('synthesizes reproducible heavy impacts, quiet crouching, and a distinct trailing splash', () => {
  const energy = (x: Float32Array, start = 0) =>
    x.slice(Math.round(start * stepRate)).reduce((a, b) => a + b * b, 0)
  for (const seed of [13, 2417, 88, 901]) {
    const dry = synthStep(M.Concrete, random(seed), 1)
    const wet = synthStep(M.Water, random(seed), 1)
    const copy = synthStep(M.Concrete, random(seed), 1)
    expect(dry.every((v, i) => v === copy[i])).toBe(true)
    expect(energy(dry)).toBeGreaterThan(10)
    expect(energy(dry, 0.2)).toBeLessThan(0.05)
    expect(energy(wet, 0.2)).toBeGreaterThan(0.12)
    for (const m of [M.Water, M.Concrete, M.Wood, M.Metal, M.Tile, M.Carpet, M.Asphalt]) {
      const run = synthStep(m, random(seed), 1.9)
      expect(run.every((v) => Math.abs(v) < 1)).toBe(true)
      expect(energy(synthStep(m, random(seed), 0.31))).toBeLessThan(energy(run) * 0.04)
    }
  }
})
