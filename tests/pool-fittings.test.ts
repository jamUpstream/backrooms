import { Raycaster, Vector3 } from 'three/webgpu'
import { expect, it } from 'vitest'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { fixtures } from './fixtureMeshes'
import { clearWater, site, Waters, wetLevels } from '../src/water/volumes'
import { shallowDrain } from '../src/water/layout'

it('keeps wall stays between treads at every generated pool and flooded-room depth', () => {
  const depths = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    for (const [l, floor] of [
      [1, 0],
      [1, -1],
      [3, 0],
    ] as const) {
      const w = site(seed, l, floor)
      if (depths.has(w.depth)) continue
      depths.add(w.depth)
      const r = room(seed, Math.floor(w.x / 12), Math.floor(w.z / 12), l, floor)
      const steps = r.boxes.filter((b) => b.profile === 'poolTread')
      const mounts = r.boxes.filter((b) => b.profile === 'poolSocket' && !b.pitch)
      expect(mounts.length).toBeGreaterThanOrEqual(4)
      for (const b of steps) {
        expect(b.y - b.h / 2).toBeGreaterThan(-w.depth)
        for (const mount of mounts)
          expect(Math.abs(b.y - mount.y)).toBeGreaterThan((b.h + mount.h) / 2)
      }
    }
  }
  expect(depths.size).toBe(24)
})

it('fits the packed sockets, treads, lights and grates to both types of basin', () => {
  for (const l of wetLevels) {
    const w = site(2417, l, 0)
    const r = room(2417, Math.floor(w.x / 12), Math.floor(w.z / 12), l)
    const models = fixtures(r)
    const deck = w.pool ? -0.5 : 0.018
    const rails = r.boxes.filter((b) => b.profile === 'poolRail')
    const sockets = models('poolSocket')
    const treads = models('poolTread')
    expect(rails).toHaveLength(2)
    expect(sockets.filter((b) => b.mesh.rotation.x)).toHaveLength(2)
    for (const { mesh, bounds } of sockets) {
      const upright = !!mesh.rotation.x
      const rail = rails.find((b) => Math.abs(b.x - mesh.position.x) < 0.001)!
      if (upright) {
        expect(bounds.min.y).toBeCloseTo(deck - 0.001, 4)
        expect(bounds.max.z).toBeLessThan(w.z - 4.8)
        expect(mesh.position.z).toBeCloseTo(rail.z - 0.26, 4)
      } else {
        expect(bounds.min.z).toBeCloseTo(w.z - 4.802, 4)
        expect(bounds.max.y).toBeLessThan(deck)
        expect(bounds.min.y).toBeGreaterThan(-w.depth)
        expect(rail.x).toBeCloseTo(mesh.position.x, 4)
      }
    }
    expect(treads.length).toBeGreaterThan(6)
    for (const { mesh, bounds } of treads) {
      for (const rail of rails) {
        expect(Math.abs(mesh.position.x - rail.x)).toBeCloseTo(0.32, 4)
        expect(mesh.position.z).toBeCloseTo(rail.z + 0.26, 4)
        expect(bounds.min.x).toBeLessThan(rail.x)
        expect(bounds.max.x).toBeGreaterThan(rail.x)
      }
    }
    const lights = models('poolLight')
    expect(lights).toHaveLength(4)
    for (const { mesh, bounds } of lights) {
      const p = mesh.position
      const lens = r.boxes.find((b) => b.power === 1.54 && Math.hypot(b.x - p.x, b.z - p.z) < 0.2)!
      expect(p.y).toBeCloseTo(lens.y, 4)
      expect(p.z).toBeCloseTo(lens.z, 4)
      expect(Math.abs(p.x - w.x)).toBeCloseTo(4.8, 4)
      expect(bounds.min.x).toBeLessThan(lens.x - lens.w / 2)
      expect(bounds.max.x).toBeGreaterThan(lens.x + lens.w / 2)
    }
    const grates = models('poolGrate')
    expect(grates).toHaveLength(shallowDrain(w) ? 2 : 1)
    for (const { mesh, bounds } of grates)
      expect(bounds.min.y).toBeCloseTo(mesh.scale.x === 1 ? -w.depth : deck, 4)
  }
})

it('keeps every lost object on clear tiles over 100 seeds in both basin types', () => {
  for (let seed = 0; seed < 100; seed++) {
    for (const l of [1, 5] as const) {
      const w = site(seed, l, 0)
      const r = room(seed, Math.floor(w.x / 12), Math.floor(w.z / 12), l)
      const lost = r.boxes.filter(
        (b) => b.profile === 'bathBottle' || b.profile === 'poolKeys' || b.profile === 'soapCase',
      )
      expect(lost).toHaveLength(8)
      for (const [i, b] of lost.entries()) {
        expect(b.y - b.h / 2).toBeCloseTo(-w.depth, 5)
        expect(b.x + 0.14).toBeLessThan(w.x - 2.415)
        if (!w.pool)
          expect(Math.abs(b.x - w.x + 2.8) > 0.57 || Math.abs(b.z - w.z + 1) > 1).toBe(true)
        for (const p of lost.slice(0, i))
          expect(Math.hypot(b.x - p.x, b.z - p.z)).toBeGreaterThan(0.289)
      }
    }
  }
})

it('puts the underwater developer views in open water outside tunnel and ladder geometry', () => {
  for (let seed = 0; seed < 40; seed++) {
    const water = new Waters(seed, 1, 0)
    for (const key of [
      'poolLight',
      'poolTread',
      'poolGrate',
      'poolKeys',
      'diveHood',
      'diveFrame',
      'airBell',
      'bathBottle',
      'soapCase',
    ] as const) {
      const p = locateExhibit(seed, key)!
      if (p.diveY === undefined) throw Error(key)
      const c = water.sample(p.x, p.z, p.diveY, 0.24)
      expect(c.deep).toBe(true)
      expect(p.diveY).toBeGreaterThan(c.floor + 0.26)
      expect(p.diveY).toBeLessThan(c.top)
      expect(clearWater(c.w!, p.x, p.diveY, p.z)).toBe(true)
      expect(Math.hypot(c.dx, c.dz)).toBe(0)
    }
  }
})

it('fits the swim passage between the bed and canopy and keeps both swim paths clear', () => {
  for (const floor of [-2, -1, 0, 1, 2]) {
    const w = site(2417, 1, floor, true)
    const r = room(2417, Math.floor(w.x / 12), Math.floor(w.z / 12), 1, floor)
    const parts = fixtures(r)
    const frames = parts('diveFrame'),
      lamps = parts('guideLamp')
    const [bell] = parts('airBell'),
      [hood] = parts('diveHood')
    const bed = -w.depth
    expect(frames).toHaveLength(4)
    expect(lamps).toHaveLength(10)
    expect(hood.bounds.min.y).toBeCloseTo(bed + 2.12, 4)
    expect(hood.bounds.max.y).toBeCloseTo(bed + 2.37, 4)
    for (const frame of frames) {
      expect(frame.bounds.min.y).toBeCloseTo(bed, 4)
      expect(frame.bounds.max.y).toBeCloseTo(hood.bounds.min.y, 4)
    }
    expect(bell.bounds.max.y).toBeCloseTo(hood.bounds.min.y, 4)
    expect(bell.bounds.min.y).toBeCloseTo(bed + 1.44, 4)
    for (const lamp of lamps) {
      expect(lamp.bounds.min.y).toBeCloseTo(bed, 4)
      const { x, z } = lamp.mesh.position
      expect(r.boxes.some((b) => b.power === 2.48 && Math.hypot(b.x - x, b.z - z) < 0.0001)).toBe(
        true,
      )
    }
    const meshes = [hood, bell, ...frames, ...lamps].map((p) => p.mesh)
    for (const dx of [-0.5, 0, 0.5]) {
      const swim = new Raycaster(
        new Vector3(w.x + dx, bed + 1, w.z + 3.2),
        new Vector3(0, 0, -1),
        0,
        6.4,
      )
      expect(swim.intersectObjects(meshes)).toHaveLength(0)
      const rise = new Raycaster(new Vector3(w.x + dx, bed + 0.4, w.z), new Vector3(0, 1, 0))
      expect(rise.intersectObjects(meshes)[0].point.y).toBeCloseTo(bed + 2.12, 4)
    }
  }
})
