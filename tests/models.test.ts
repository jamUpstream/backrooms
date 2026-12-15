import { expect, it } from 'vitest'
import { room } from '../src/gen/room'
import { M, SIZE } from '../src/gen/types'
import { passageAt } from '../src/gen/routes'
import { Divider, linkCount } from '../src/player/divider'
import { meshRoom, shapeTag } from '../src/render/geometry'
import { foliage } from '../src/render/foliage'

it('preserves plant profiles through the worker and generates finite curved meshes', () => {
  const garden = room(2417, 0, 0, 4, 1)
  const batch = meshRoom(garden, [garden])
  for (const [i, profile] of (['grass', 'leaf'] as const).entries()) {
    const plants = garden.boxes.filter((b) => b.profile === profile)
    expect(plants.length).toBeGreaterThan(150)
    expect(plants).toEqual(room(2417, 0, 0, 4, 1).boxes.filter((b) => b.profile === profile))
    const tags = batch.details.filter((v, j) => j % 13 === 7 && Math.floor(v / shapeTag) === i + 1)
    expect(tags.length).toBe(plants.length)
    const g = foliage(i === 0)
    expect(g.getAttribute('normal').array.every(Number.isFinite)).toBe(true)
    expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true)
    expect(g.getIndex()!.count).toBeGreaterThan(96)
    g.dispose()
  }
})

it('seats each Electropolis lamp bridge in both facades, including the narrowest overlap', () => {
  for (let seed = 0; seed < 100; seed++) {
    const r = room(seed, 0, 0, 6, 1)
    const bridge = r.boxes.find((b) => b.y === 5 && b.d === 0.68)!
    const towers = r.boxes.filter((b) => b.h > 10 && b.m === M.Concrete)
    expect(towers.length).toBe(2)
    for (const tower of towers) {
      expect(Math.abs(bridge.x - tower.x)).toBeLessThan((bridge.w + tower.w) / 2)
      expect(Math.abs(bridge.z - tower.z) + bridge.d / 2).toBeLessThan(tower.d / 2)
    }
    for (const lamp of r.boxes.filter((b) => b.m === M.Diffuser)) {
      expect(
        r.boxes.some(
          (b) =>
            b !== lamp &&
            b.m !== M.Diffuser &&
            Math.abs(lamp.x - b.x) <= (lamp.w + b.w) / 2 &&
            Math.abs(lamp.y - b.y) <= (lamp.h + b.h) / 2 &&
            Math.abs(lamp.z - b.z) <= (lamp.d + b.d) / 2,
        ),
      ).toBe(true)
    }
  }
})

it('provides a cut roof for Electropolis service rooms', () => {
  let found = 0
  for (let z = -32; z < 32; z++)
    for (let x = -12; x <= 12; x++) {
      if (!passageAt(2417, x, z, 6, 1)) continue
      const r = room(2417, x, z, 6, 1)
      expect(r.boxes.some((b) => b.y === r.h && b.h === 0 && b.w === SIZE && b.d === SIZE)).toBe(
        true,
      )
      found++
    }
  expect(found).toBeGreaterThan(0)
})

it('connects all four pipe diameters to the bank and matching wall penetrations at both ends', () => {
  const r = room(2417, 0, 0, 5)
  const bends = r.boxes.filter((b) => b.profile === 'bend')
  expect(bends.length).toBe(16)
  for (const b of bends) {
    const radius = b.w * 0.86
    const sign = Math.sign(b.x - 6)
    const a = b.a
    const ends = [a, a - Math.PI / 2].map((angle) => ({
      x: b.x + radius * Math.cos(angle),
      z: b.z - radius * Math.sin(angle),
    }))
    for (const e of ends) {
      const isRun = Math.abs(e.z - b.z) < 0.001
      const pipe = r.boxes.find(
        (o) =>
          o.round &&
          o.y === b.y &&
          o.w === b.w &&
          (isRun
            ? Math.abs(o.x - e.x) < 0.001 && Math.abs(Math.abs(o.z - e.z) - o.d / 2) < 0.001
            : Math.abs(o.z - e.z) < 0.001 && Math.abs(o.x - (sign * o.d) / 2 - e.x) < 0.001),
      )
      expect(pipe).toBeDefined()
      if (!isRun)
        expect(
          r.solids.some(
            (w) =>
              w.w === 3.24 &&
              Math.abs(pipe!.x + (sign * pipe!.d) / 2 - w.x) < w.w / 2 &&
              Math.abs(pipe!.z - w.z) < w.d / 2,
          ),
        ).toBe(true)
    }
  }
})

it('holds the moorings fixed, reacts to incoming waves and emits ripples under contact', () => {
  const r = room(2417, 0, 0, 1)
  const a = r.mooring!
  expect(a).toBeDefined()
  expect(meshRoom(r, [r]).mooring).toEqual(a)
  const line = new Divider(a),
    still = new Divider(a)
  const mid = line.nodes[28]
  const feet = { x: mid.rest - 0.1, z: mid.z, immersion: 1 }
  const wake = { x: feet.x, y: feet.z, z: 0, w: 1 }
  let incoming = 0,
    emission = 0
  for (let i = 0; i < 120; i++) {
    line.step(i / 120, 1 / 120, [wake])
    still.step(i / 120, 1 / 120, [])
    incoming = Math.max(incoming, Math.abs(mid.y - still.nodes[28].y))
  }
  expect(incoming).toBeGreaterThan(0.003)
  for (let i = 0; i < 60; i++) {
    const impulse = line.step(1 + i / 60, 1 / 60, [], feet)
    emission = Math.max(emission, impulse?.strength ?? 0)
  }
  expect(mid.x - mid.rest).toBeGreaterThan(0.08)
  expect(emission).toBeGreaterThan(0.12)
  for (let i = 0; i < 100; i++) line.step(2 + i * 0.08, 0.08, [])
  for (const p of line.nodes) {
    expect(p.x).toBeCloseTo(p.rest, 3)
    expect(Math.abs(p.y)).toBeLessThan(0.099)
  }
  for (const i of [0, linkCount]) expect(line.nodes[i]).toEqual(still.nodes[i])
})

it('anchors the Pipe Dreams vapour to a real valve stem, including translated corridors', () => {
  for (let seed = 0; seed < 100; seed++) {
    // Alternate structures may occupy the first sample. Check those for phantom
    // plumes too, then continue until each seed has a real bank to verify.
    let found = false
    for (let i = 0; i < 64 && !found; i++) {
      const r = room(seed, (seed % 7) - 3, (seed % 11) - 5 + i, 5)
      const valves = r.solids.filter((b) => b.steam)
      const stems = r.boxes.filter((b) => b.round && b.w === 0.102 && b.d === 0.47 && b.y === 1.46)
      expect(valves.length).toBe(stems.length ? 1 : 0)
      for (const v of valves) {
        found = true
        expect(stems.some((s) => s.z === v.z && Math.abs(s.x - (v.x + 0.117)) < s.d / 2)).toBe(true)
        expect(v.x - r.x * SIZE).toBeGreaterThan(6)
      }
    }
    expect(found).toBe(true)
  }
  expect(room(2417, 0, 0, 5, -1).solids.some((b) => b.steam)).toBe(false)
})
