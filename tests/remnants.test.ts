import { it, expect } from 'vitest'
import { room } from '../src/gen/room'
import { SIZE, type Room } from '../src/gen/types'
import { meshRoom, stride } from '../src/render/geometry'
import { shroud } from '../src/render/shroud'
import { resolve, RADIUS } from '../src/player/player'
import { entrance } from '../src/player/hiding'

it('prints a single creator signature on the front of the starting partition for every seed', () => {
  for (let seed = 0; seed < 100; seed++) {
    const r = room(seed)
    const credits = r.boxes.filter((b) => b.print?.layer === 1)
    expect(credits).toHaveLength(1)
    const wall = credits[0]
    expect(wall.w).toBeGreaterThan(wall.print!.width)
    expect(wall.z).toBeLessThan(7)
    expect(r.solids.includes(wall)).toBe(true)
  }
  const r = room(2417)
  const { inkUV, vertices } = meshRoom(r, [r])
  expect(inkUV!.length).toBe((vertices.length / stride) * 3)
  let printed = 0
  for (let j = 0; j < inkUV!.length; j += 3) {
    if (inkUV![j + 2] === 1) {
      printed++
      expect(vertices[(j / 3) * stride + 5]).toBe(1)
    }
  }
  expect(printed).toBeGreaterThan(20)
})

it('leaves an unobstructed centre aisle in every set and keeps passages intact', () => {
  const scenes = new Map<string, Room>()
  for (const level of [0, 2, 4, 5, 6, 7] as const)
    for (let x = -6; x <= 6; x++)
      for (let z = -6; z <= 6; z++) {
        const r = room(2417, x, z, level)
        if (!r.scene) continue
        expect(r.cuts).toHaveLength(0)
        if (!scenes.has(r.scene)) {
          scenes.set(r.scene, r)
          expect(room(2417, x, z, level)).toEqual(r)
          const batch = meshRoom(r, [r])
          expect(batch.vertices.every(Number.isFinite)).toBe(true)
          expect(batch.details.every(Number.isFinite)).toBe(true)
        }
        for (let k = 0; k <= 45; k++) {
          const p = { x: x * SIZE + 6, z: z * SIZE + 1.5 + k * 0.2 }
          if (r.solids.some((o) => resolve({ ...p }, o, 0.35)))
            throw Error(
              'Blocked aisle in ' +
                r.scene +
                JSON.stringify([x, z, p, r.solids.find((o) => resolve({ ...p }, o, 0.35))]),
            )
        }
      }
  expect([...scenes.keys()].sort()).toEqual([
    'lounge',
    'market',
    'party',
    'plant',
    'play',
    'storage',
    'tunnel',
    'waiting',
  ])
})

it('keeps the two-sided locker doors usable and the grille at eye level open', () => {
  const r = room(2417, -1, -3)
  expect(r.scene).toBe('storage')
  const bank = r.solids.find((o) => o.shelter === 'locker')!
  for (const sign of [-1, 1])
    for (const side of [-1, 1]) {
      const z = bank.z + (side * bank.d) / 4
      const point = { x: bank.x + sign * 1.46, z, yaw: (sign * Math.PI) / 2 }
      expect(entrance(point, r.solids)?.kind).toBe('locker')
      const bars = r.boxes.filter(
        (o) => o.swing && (o.x - bank.x) * sign > 0 && Math.abs(o.z - z) < 0.01 && o.pitch === 0.39,
      )
      expect(bars).toHaveLength(16)
      expect(bars.every((o) => Math.abs(o.y - 1.565) > 0.016)).toBe(true)
    }
})

it('aligns open leaves with their hinge pins and keeps a player-width passage on both axes', () => {
  const orientations = new Set<boolean>()
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++) {
      const r = room(2417, x, z)
      for (const b of r.boxes.filter((o) => o.w === 1.133 && o.h === 2.037)) {
        expect(r.solids.includes(b)).toBe(true)
        const west = Math.abs(b.a) < 1
        orientations.add(west)
        const px = b.x - 0.567 * Math.cos(b.a),
          pz = b.z + 0.567 * Math.sin(b.a)
        expect(
          r.boxes.filter((o) => o.round && Math.hypot(o.x - px, o.z - pz) < 0.001),
        ).toHaveLength(3)
        for (let d = 0; d <= 1.31; d += 0.05) {
          const p = { x: px + (west ? d : 0.59), z: pz + (west ? 0.59 : d) }
          expect(r.solids.some((o) => resolve({ ...p }, o, RADIUS))).toBe(false)
        }
      }
    }
  expect(orientations.size).toBe(2)
})
it('keeps folded cloth normals and indices valid', () => {
  const g = shroud()
  const pos = g.getAttribute('position')
  expect(pos.count).toBeGreaterThan(1000)
  expect(g.getIndex()!.array.every((i) => i < pos.count)).toBe(true)
  expect(g.getAttribute('normal').array.every(Number.isFinite)).toBe(true)
  g.dispose()
})
