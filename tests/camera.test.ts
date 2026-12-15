import { it, expect } from 'vitest'
import { Player } from '../src/player/player'
import { room } from '../src/gen/room'
import { wing, wings, junction, pit } from '../src/gen/routes'
import { meshRoom, stride } from '../src/render/geometry'
import { resolve } from '../src/player/player'

it('turns by the same total angle at different frame rates, including zero delay', () => {
  for (const count of [1, 6, 30, 60]) {
    const p = new Player()
    p.mouseLook(250, 100)
    for (let i = 0; i < count; i++) p.advanceLook(60 / count, 60)
    expect(p.yaw).toBeCloseTo(-0.5 * (1 - Math.exp(-1)), 8)
    p.advanceLook(1, 0)
    expect(p.yaw).toBeCloseTo(-0.5, 8)
    expect(p.pitch).toBeCloseTo(-0.272, 8)
  }
})
it('clamps intended pitch, permits immediate reversal and drops residual input when paused', () => {
  const p = new Player()
  p.mouseLook(100, -5000)
  p.advanceLook(60, 60)
  p.mouseLook(0, 600)
  p.advanceLook(10, 0)
  expect(p.pitch).toBeCloseTo(0.34)
  const before = p.yaw
  p.mouseLook(200, 0)
  p.releaseInput()
  p.advanceLook(100, 60)
  expect(p.yaw).toBe(before)
})
it('changes body motion linearly without changing speed, stamina or lean', () => {
  const players = [0, 0.5, 1].map((n) => {
    const p = new Player()
    p.keys.add('KeyW')
    for (let i = 0; i < 54; i++) p.update(1 / 60, [], () => true, n)
    return p
  })
  const [still, half, full] = players
  expect(still.z).toBe(full.z)
  expect(still.stamina).toBe(full.stamina)
  expect(still.roll).toBe(0)
  expect(half.eye).toBeCloseTo((full.eye + still.eye) / 2, 8)
  expect(half.roll).toBeCloseTo(full.roll * 0.5, 8)
})
it('places all nine distinct wings in the default district and keeps shafts guarded', () => {
  const found = new Set()
  for (const [x, z] of [
    [-1, 0],
    [1, 0],
    [0, 1],
    [0, -3],
    [1, -5],
    [0, -2],
    [1, -1],
    [0, -4],
    [-1, -1],
  ]) {
    const area = wing(2417, x, z)
    found.add(area)
    const r = room(2417, x, z)
    expect(r).toEqual(room(2417, x, z))
    expect(r.boxes.every((b) => b.h >= 0 && b.d > 0 && b.w > 0)).toBe(true)
    if (area === 'shafts') {
      expect(r.cuts).toHaveLength(4)
      for (const c of r.cuts)
        for (const dx of [-0.5, 0, 0.5])
          for (const dz of [-0.5, 0, 0.5]) {
            expect(r.solids.some((b) => resolve({ x: c.x + dx * c.w, z: c.z + dz * c.d }, b))).toBe(
              true,
            )
          }
    }
  }
  expect(found).toEqual(new Set(wings))
})
it('never replaces a stair pit or transition bay with a decorative wing', () => {
  for (let s = 0; s < 100; s++)
    for (let z = -18; z <= 18; z++)
      for (let x = -6; x <= 6; x++) {
        if (pit(s, x, z) || junction(s, x, z)) expect(wing(s, x, z)).toBe('classic')
      }
})
it('matches both arch edges to its curved soffit', () => {
  const r = room(2417, -1, 0)
  const arch = r.boxes.find((b) => b.arch && b.d === 1.5)!
  const isolated = { ...r, boxes: [arch], solids: [], lamps: [] }
  const { vertices } = meshRoom(isolated, [isolated])
  const points = new Set<string>()
  let samples = 0
  const key = (i: number) => Array.from(vertices.slice(i, i + 3)).join()
  for (let i = 0; i < vertices.length; i += stride) if (vertices[i + 4] === 0) points.add(key(i))
  for (let i = 0; i < vertices.length; i += stride) {
    if (vertices[i + 4] < 0 && Math.abs(Math.abs(vertices[i] - arch.x) - arch.w / 2) < 0.0001) {
      samples++
      expect(points.has(key(i))).toBe(true)
    }
  }
  expect(samples).toBeGreaterThan(20)
})
