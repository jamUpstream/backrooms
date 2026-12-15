import { describe, it, expect } from 'vitest'
import { sublevels, sublevel } from '../src/gen/sublevels'
import { district, floorName, sectionLanding, passageAt } from '../src/gen/routes'
import { room } from '../src/gen/room'
import { SIZE, type Level, type Room, type Rect } from '../src/gen/types'
import { meshRoom, stride } from '../src/render/geometry'
import { RADIUS, Player, move, resolve } from '../src/player/player'
import { World } from '../src/render/world'
const levels: Level[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
describe('coordinate generation', () => {
  it('is repeatable across generation orders, including negative coordinates and all variants', () => {
    for (const level of levels) {
      const coords = [
        [0, 0],
        [-1, 5],
        [1000, -200],
        [-85, -67],
      ]
      const a = coords.map(([x, z]) => room(351, x, z, level))
      const b = coords.reverse().map(([x, z]) => room(351, x, z, level))
      expect(b.reverse()).toEqual(a)
      expect(room(352, 0, 0, level)).not.toEqual(a[0])
    }
  })
  it('keeps the full-width openings inside boundaries and both jambs positive', () => {
    for (let z = -250; z <= 250; z++)
      for (const level of levels) {
        const r = room(2417, 0, z, level)
        if (!r.boxes.every((b) => b.w > 0 && b.d > 0 && b.h >= 0))
          throw Error('Degenerate geometry at ' + z)
      }
  })
  it('produces finite, indexed vertex and instance data', () => {
    for (const level of levels) {
      const r = room(2417, 0, -9, level)
      const { vertices, indices, details } = meshRoom(r, [r])
      expect(vertices.length % stride).toBe(0)
      expect(details.length % 13).toBe(0)
      expect(vertices.every(Number.isFinite) && details.every(Number.isFinite)).toBe(true)
      expect(indices.every((i) => i < vertices.length / stride)).toBe(true)
    }
  })
})
// Rasterize the actual oriented collision hulls at player radius. Seed the
// flood from the spawn point and require all walkable samples to be visited.
function checkFloor(seed: number, level: Level, cx = 0, cz = 0, storey = 0) {
  const scale = 5,
    n = 3 * SIZE * scale,
    grid = new Uint8Array(n * n),
    rooms: Room[] = []
  for (let z = -1; z <= 2; z++)
    for (let x = -1; x <= 2; x++) rooms.push(room(seed, x + cx, z + cz, level, storey))
  for (const r of rooms) {
    const ground = r.boxes[0]
    if (
      ground.w !== SIZE ||
      ground.d !== SIZE ||
      ground.y !== 0 ||
      ground.x !== (r.x + 0.5) * SIZE ||
      ground.z !== (r.z + 0.5) * SIZE
    )
      throw Error('Missing floor')
    for (const raw of r.solids) {
      if (raw.duct) continue // crouching opens this gate
      const b = { ...raw, x: raw.x - cx * SIZE, z: raw.z - cz * SIZE }
      const c = Math.cos(b.a),
        s = Math.sin(b.a)
      const hx = Math.abs((b.w * c) / 2) + Math.abs((b.d * s) / 2) + RADIUS
      const hz = Math.abs((b.w * s) / 2) + Math.abs((b.d * c) / 2) + RADIUS
      const left = Math.max(0, Math.floor((b.x + SIZE - hx) * scale)),
        top = Math.max(0, Math.floor((b.z + SIZE - hz) * scale))
      const right = Math.min(n, (b.x + SIZE + hx) * scale),
        bottom = Math.min(n, (b.z + SIZE + hz) * scale)
      for (let j = top; j < bottom; j++)
        for (let i = left; i < right; i++) {
          const dx = (i + 0.5) / scale - SIZE - b.x,
            dz = (j + 0.5) / scale - SIZE - b.z
          const du = Math.max(0, Math.abs(dx * c - dz * s) - b.w / 2),
            dv = Math.max(0, Math.abs(dx * s + dz * c) - b.d / 2)
          if (du * du + dv * dv < RADIUS ** 2) grid[j * n + i] = 1
        }
    }
  }
  const p = new Player()
  const start = Math.floor((p.x + SIZE) * scale) + Math.floor((p.z + SIZE) * scale) * n
  if (grid[start]) throw Error('Blocked spawn')
  const q = new Uint32Array(n * n)
  let head = 0,
    tail = 0
  function visit(i: number) {
    if (grid[i] === 0) {
      grid[i] = 2
      q[tail++] = i
    }
  }
  visit(start)
  const chunks = new Set<number>()
  while (head < tail) {
    const i = q[head++],
      x = i % n,
      z = Math.floor(i / n)
    chunks.add(Math.floor(x / (SIZE * scale)) + 3 * Math.floor(z / (SIZE * scale)))
    if (x) visit(i - 1)
    if (x + 1 < n) visit(i + 1)
    if (z) visit(i - n)
    if (z + 1 < n) visit(i + n)
  }
  const missed = grid.indexOf(0)
  if (chunks.size !== 9 || missed >= 0)
    throw Error(
      'Disconnected seed ' +
        seed +
        ' level ' +
        level +
        ' at ' +
        [((missed % n) + 0.5) / scale - SIZE, (Math.floor(missed / n) + 0.5) / scale - SIZE],
    )
}
describe('named sublevels', () => {
  it('places direct arrivals outside pits and clear of obstacles for 100 seeds', () => {
    for (const a of sublevels)
      for (let seed = 0; seed < 100; seed++) {
        const p = sectionLanding(seed, a)
        const z = Math.floor(p.z / SIZE)
        const r = room(seed, 0, z, a.level, a.storey)
        if (
          passageAt(seed, 0, z, a.level, a.storey) ||
          r.cuts.length ||
          r.solids.some((b) => resolve({ ...p }, b, 0.34))
        )
          throw Error('Unsafe arrival ' + a.key + ' ' + seed)
      }
  })
  it('gives each destination one address and keeps the ground floors unchanged', () => {
    expect(new Set(sublevels.map((s) => s.level)).size).toBe(11)
    expect(sublevels.filter((s) => s.level === 1)).toHaveLength(4)
    for (const a of sublevels) {
      expect(sublevel(a.level, a.storey)).toBe(a)
      expect(floorName(a.level, a.storey)).toContain(a.name)
      expect(sublevel(a.level, 0)).toBeUndefined()
      const r = room(2417, 0, 0, a.level, a.storey)
      expect(r).toEqual(room(2417, 0, 0, a.level, a.storey))
      expect(r.boxes).not.toEqual(room(2417, 0, 0, a.level).boxes)
      const mesh = meshRoom(r, [r])
      expect(mesh.vertices.every(Number.isFinite) && mesh.details.every(Number.isFinite)).toBe(true)
    }
  })
  for (const a of sublevels)
    it(
      'keeps ' + a.name + ' connected across 100 seeds',
      () => {
        for (let seed = 0; seed < 100; seed++) {
          checkFloor(seed, a.level, 0, 0, a.storey)
          const c = district(seed, 2, -2)
          checkFloor(seed, a.level, c.x, c.z, a.storey)
        }
      },
      30000,
    )
})
describe('reachability', () => {
  for (const level of levels)
    it(
      'connects all walkable samples and all nine chunks in 100 seeds, level ' + level,
      () => {
        for (let seed = 0; seed < 100; seed++) {
          checkFloor(seed, level)
          const c = district(seed, 2, -2)
          checkFloor(seed, level, c.x, c.z)
        }
      },
      30000,
    )
  it('protects every unloaded edge and corner over 100 seeds', () => {
    for (let seed = 0; seed < 100; seed++) {
      const r = room(seed, 0, 0, (seed % 4) as Level)
      for (const [dx, dz] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        const p = { x: 6, z: 6 }
        const cells = new Set(['0,0'])
        const loaded = (x: number, z: number) => World.contains(cells, x, z)
        move(p, dx * 30, dz * 30, [], loaded)
        expect(loaded(p.x, p.z)).toBe(true)
        expect(
          p.x >= RADIUS && p.x <= r.boxes[0].w - RADIUS && p.z >= RADIUS && p.z <= SIZE - RADIUS,
        ).toBe(true)
      }
    }
  })
})
describe('circle collision', () => {
  it('stops long forward moves against thin and angled walls from both sides', () => {
    for (const angle of [0, 0.21, -0.37, Math.PI / 2])
      for (const side of [1, -1]) {
        const b: Rect = { x: 0, z: 0, w: 5, d: 0.075, a: angle }
        const x = Math.sin(angle) * side,
          z = Math.cos(angle) * side,
          p = { x: x * 3, z: z * 3 }
        move(p, -9 * x, -9 * z, [b], () => true)
        expect(p.x * x + p.z * z).toBeCloseTo(b.d / 2 + RADIUS, 5)
      }
  })
  it('slides, but cannot tunnel through a desk, short divider or wall corner', () => {
    const r = room(2417, 0, 0, 2)
    const props = r.solids.filter((b) => (b.h ?? 3) < 2)
    expect(props.length).toBeGreaterThan(0)
    for (const b of props) {
      const p = { x: b.x, z: b.z + 2 }
      move(p, Math.min(0.14, b.w * 0.33), -4, [b], () => true)
      expect(p.z).toBeGreaterThanOrEqual(b.z + b.d / 2 + RADIUS - 0.0001)
    }
    const along = { x: 0, z: 1 }
    move(along, 1.5, -3, [{ x: 0, z: 0, w: 5, d: 0.1, a: 0 }], () => true)
    expect(along.x).toBeCloseTo(1.5)
    expect(along.z).toBeCloseTo(0.05 + RADIUS)
    const p = { x: 1, z: 1 }
    move(
      p,
      -2,
      -2,
      [
        { x: 0, z: 0, w: 4, d: 0.1, a: 0 },
        { x: 0, z: 0, w: 0.1, d: 4, a: 0 },
      ],
      () => true,
    )
    expect(p.x).toBeCloseTo(0.05 + RADIUS)
    expect(p.z).toBeCloseTo(0.05 + RADIUS)
  })
  it('keeps the straight walk clear for the full route', () => {
    for (let z = 0; z >= -96; z--) {
      const r = room(2417, 0, z)
      for (const b of r.solids)
        for (let i = 0; i <= 120; i++) {
          if (resolve({ x: 6, z: z * 12 + i / 10 }, b)) throw Error('Blocked at ' + z)
        }
    }
  })
  it('drains sprint, eases crouch and recharges a flat battery', () => {
    const p = new Player()
    p.keys.add('ShiftLeft')
    p.keys.add('KeyW')
    p.torch = true
    for (let i = 0; i < 440; i++) p.update(1 / 60, [], () => true, true)
    expect(p.exhausted).toBe(true)
    p.keys.clear()
    p.keys.add('KeyC')
    for (let i = 0; i < 5400; i++) p.update(1 / 60, [], () => true, false)
    expect(p.torch).toBe(false)
    expect(p.battery).toBeGreaterThan(0)
    expect(p.eye).toBeCloseTo(1.12)
    expect(p.stamina).toBe(1)
  })
})
