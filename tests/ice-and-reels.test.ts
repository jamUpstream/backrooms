import { expect, it } from 'vitest'
import { Ascent } from '../src/levels/motion/ascent'
import { town } from '../src/levels/motion/layout'
import { room } from '../src/gen/room'
import { M } from '../src/gen/types'
import { fractures } from '../src/materials/fractures'
import { frozenShape } from '../src/render/ice'
import { meshRoom, shapeTag } from '../src/render/geometry'

it('keeps the reel silent until the reveal, guides both flanks and peaks by the door', () => {
  const sides = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const a = new Ascent(seed),
      door = town(seed).door
    sides.add(a.site.side)
    const foot = { ...a.point(0), yaw: 0 }
    const studio = { x: door.x, z: door.z + a.site.offset - 1, yaw: Math.PI }
    expect(a.reel(foot, door)).toBeUndefined()
    a.reveal = 5
    expect(a.reel({ x: 0, z: 2, yaw: 0 }, door)).toBeUndefined()
    expect(a.reel({ ...foot, z: foot.z + 48 }, door)).toBeUndefined()
    const near = a.reel({ ...foot, x: 0 }, door)!
    expect(Math.sign(near.pan)).toBe(a.site.side)
    expect(a.reel({ ...foot, x: 0, yaw: Math.PI }, door)!.pan).toBeCloseTo(-near.pan)
    expect(a.reel(foot, door)!.gain).toBeGreaterThan(near.gain)
    a.update(foot, foot, 0)
    expect(a.mounted).toBe(true)
    const start = a.reel(foot, door)!.gain
    const gate = a.reel({ ...a.point(94), yaw: 0 }, door)!.gain
    expect(gate).toBeGreaterThan(start)
    expect(a.reel(studio, door)!.gain).toBe(1)
    expect(gate).toBeLessThan(1)
  }
  expect(sides.size).toBe(2)
})

it('generates a stable fracture field and distinct ice geometry with a clear centre aisle', () => {
  const field = fractures(27, 128)
  expect(field).toEqual(fractures(27, 128))
  expect(field).not.toEqual(fractures(29, 128))
  for (let seed = 0; seed < 100; seed++) {
    // Parent halls and transition rooms are interleaved with the frozen galleries.
    let r = room(seed, 0, 0, 0, -1)
    for (let z = 1; z < 64 && !r.boxes.some((b) => b.profile === 'icicle'); z++)
      r = room(seed, 0, z, 0, -1)
    expect(r.boxes[0].m).toBe(M.Ice)
    const detail = r.boxes.filter((b) => b.profile === 'icicle' || b.profile === 'bank')
    expect(detail.length).toBeGreaterThan(150)
    expect(detail.every((b) => Math.abs(b.x - 6) - Math.hypot(b.w, b.d) / 2 > 0.6)).toBe(true)
    expect(r.solids.filter((b) => 'profile' in b && b.profile === 'bank')).toHaveLength(14)
  }
  const r = room(2417, 0, 0, 0, -1)
  const batch = meshRoom(r, [r])
  for (const [i, profile] of ['icicle', 'bank'].entries()) {
    const tags = batch.details.filter((v, j) => j % 13 === 7 && Math.floor(v / shapeTag) === 13 + i)
    expect(tags.length).toBe(r.boxes.filter((b) => b.profile === profile).length)
    const g = frozenShape(20 + i)
    for (const key of ['position', 'normal', 'uv'])
      expect(g.getAttribute(key).array.every(Number.isFinite)).toBe(true)
    g.computeBoundingBox()
    expect(g.boundingBox!.min.y).toBeCloseTo(-0.5)
    expect(g.boundingBox!.max.y).toBeCloseTo(0.5)
    g.dispose()
  }
})
