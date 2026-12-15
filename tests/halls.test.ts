import { expect, it } from 'vitest'
import { hallAt, findHall, borders, fixture, entrance } from '../src/gen/halls/layout'
import { sublevels } from '../src/gen/sublevels'
import { room } from '../src/gen/room'
import type { Level, Rect } from '../src/gen/types'
import { passageAt } from '../src/gen/routes'
import { patch } from '../src/levels/motion/layout'
import { resolve, move, RADIUS } from '../src/player/player'
import { shelter } from '../src/ai/refuge'

it('owns entire deterministic footprints, protects spawn and rolls one in eight districts', () => {
  let n = 0
  for (let seed = 0; seed < 100; seed++) {
    const a = findHall(seed)
    expect(findHall(seed)).toEqual(a)
    expect(a.w >= 5 && a.w <= 17 && a.d >= 5 && a.d <= 17 && a.h >= 3 && a.h <= 6).toBe(true)
    for (let i = a.x; i < a.x + a.w; i++)
      for (let j = a.z; j < a.z + a.d; j++) {
        if (hallAt(seed, i, j)?.id !== a.id || Math.abs(i * 12) < 66 || passageAt(seed, i, j, 0))
          throw Error('Ownership ' + seed)
      }
    for (let v = 2; v < 32; v++)
      for (let u = 1; u <= 4; u++) {
        let hit = false
        for (let i = 7 + u * 18; !hit && i < 24 + u * 18; i++)
          for (let j = v * 18 - 8; j < v * 18 + 9; j++)
            if (hallAt(seed, i, j)) {
              hit = true
              break
            }
        if (hit) n++
      }
  }
  expect(n / 12000).toBeGreaterThan(0.11)
  expect(n / 12000).toBeLessThan(0.14)
})
// A flood inside each tile plus the same clear lane on each shared edge
// proves connectivity of their union. Reuse local shape tests across seeds.
const seen = new Set<string>()
function lanes(solids: Rect[], i: number, j: number) {
  const local = solids.map((b) => ({ ...b, x: b.x - 12 * i, z: b.z - 12 * j }))
  const mask = local.map((b) => [b.x, b.z, b.w, b.d].map((v) => v.toFixed(2)).join('/')).join(' ')
  if (seen.has(mask)) return
  seen.add(mask)
  const width = 40,
    grid = new Uint8Array(width ** 2)
  for (let n = 0; n < grid.length; n++) {
    const p = { x: 0.15 + 0.3 * (n % width), z: 0.15 + 0.3 * Math.floor(n / width) }
    if (local.some((b) => resolve({ ...p }, b))) grid[n] = 1
  }
  const queue = [123]
  grid[123] = 2
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    for (const q of [p - 40, p + 40, p % 40 ? p - 1 : -1, p % 40 === 39 ? -1 : p + 1])
      if (grid[q] === 0) {
        grid[q] = 2
        queue.push(q)
      }
  }
  if (grid.includes(0)) throw Error('Pocket ' + mask)
}
it('connects every tile, threshold and shelter on 11 levels, all named floors and the soundstage over 100 seeds', () => {
  for (let seed = 0; seed < 100; seed++) {
    const a = findHall(seed),
      spots: { x: number; z: number }[] = []
    const cells = [] as { i: number; j: number }[]
    for (let i = a.x; i < a.x + a.w; i++)
      for (let j = a.z; j < a.z + a.d; j++) {
        cells.push({ i, j })
        if (fixture(a, i, j).shelter) spots.push({ x: i * 12 + 9.1, z: j * 12 + 8.8 })
      }
    for (const { i, j } of cells)
      for (const x of [12 * i, 12 * i + 12])
        for (const z of [12 * j, 12 * j + 12]) {
          if (!spots.some((s) => Math.hypot(x - s.x, z - s.z) < 31)) throw Error('No cover ' + seed)
        }
    for (const { level: l, storey } of [
      ...Array.from({ length: 12 }, (_, level) => ({ level, storey: 0 })),
      ...sublevels,
    ]) {
      let exits = 0
      for (const { i, j } of cells) {
        const cell = l === 11 ? undefined : room(seed, i, j, l as Level, storey)
        const pieces = cell ? [] : patch(seed, Math.floor(i / 2), Math.floor(j / 2))
        if (
          cell
            ? !cell.hall || cell.cuts.length
            : !pieces.some((b) => b.kind === 'stage' && b.x === 12 * i + 6 && b.z === 12 * j + 6)
        )
          throw Error('Missing floor')
        const solids =
          cell?.solids ??
          pieces.filter(
            (b) =>
              b.kind !== 'stage' &&
              Math.abs(b.x - i * 12 - 6) <= 6 &&
              Math.abs(b.z - j * 12 - 6) <= 6,
          )
        lanes(solids, i, j)
        if (fixture(a, i, j).shelter && !shelter({ x: 12 * i + 9.87, z: 12 * j + 8.8 }, solids, 1))
          throw Error('Missing shelter')
        const sides = borders(a, i, j)
        for (let k = 0; k < 4; k++) {
          const wall = sides.find((b) => b.side === k)
          if (wall && !wall.gap) continue
          const dx = [0, 1, 0, -1][k],
            dz = [-1, 0, 1, 0][k]
          const x = i * 12 + 6 + dx * 6,
            z = j * 12 + 6 + dz * 6
          if (solids.some((b) => resolve({ x, z }, b)))
            throw Error('Blocked edge ' + [seed, i, j, l, k])
          if (!wall) continue
          exits++
          const u = i + dx,
            v = j + dz
          const outer =
            l === 11
              ? patch(seed, Math.floor(u / 2), Math.floor(v / 2)).filter((b) => b.kind !== 'stage')
              : room(seed, u, v, l as Level, storey).solids
          for (const t of [0, 0.3, 0.6, 0.86])
            if (outer.some((b) => resolve({ x: x + t * dx, z: z + t * dz }, b)))
              throw Error(
                'Blocked outside ' +
                  [seed, i, j, l, k, t] +
                  JSON.stringify(outer.filter((b) => resolve({ x: x + t * dx, z: z + t * dz }, b))),
              )
        }
      }
      if (exits < 4) throw Error('Too few exits')
    }
  }
}, 60000)
it('stops movement against a perimeter and structural pillar', () => {
  const a = findHall(2417)
  const solids = room(2417, a.x, a.z, 3).solids
  const p = { x: a.x * 12 + 2.6, z: a.z * 12 + 4.5 }
  for (let i = 0; i < 70; i++) move(p, 0, -0.07, solids, () => true)
  expect(p.z - a.z * 12).toBeGreaterThan(3 + RADIUS - 0.01)
  p.x = a.x * 12 + 6
  for (let i = 0; i < 100; i++) move(p, 0, -0.07, solids, () => true)
  expect(p.z - a.z * 12).toBeGreaterThan(RADIUS)
  const pos = entrance(a)
  expect(
    room(2417, Math.floor(pos.x / 12), Math.floor(pos.z / 12)).solids.some((b) =>
      resolve({ ...pos }, b),
    ),
  ).toBe(false)
})
