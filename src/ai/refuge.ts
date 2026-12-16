import { well } from '../water/volumes'
import { twoRows } from '../props/lockers/placement'
import { room } from '../gen/room'
import { hash, random, SIZE, type Rect } from '../gen/types'
import { Navigation, distance, type Space, type Point } from './navigation'

// A local route to the room perimeter connects to the generator's open ring.
// Use the flashlight when the entire storey has no live bulbs.
export function refuge(
  space: Pick<Space, 'level' | 'seed' | 'storey'>,
  origin: Point,
  enemies: Point[],
  count: number,
  minDistance = 41,
) {
  const { seed, level, storey } = space
  const rng = random(hash(seed ^ count, Math.floor(origin.x), Math.floor(origin.z)))
  const dark = level === 9 && storey !== 1
  for (let i = 0; ; i++) {
    const a = i * 2.399963 + rng() * 0.49,
      d = minDistance + 15 + rng() * 24 + Math.floor(i / 12) * 5
    const x = Math.floor((origin.x + d * Math.cos(a)) / SIZE),
      z = Math.floor((origin.z + d * Math.sin(a)) / SIZE)
    if (well(seed, level, storey, x, z)) continue
    const cell = room(seed, x, z, level, storey)
    if (cell.cuts.length || cell.solids.some((b) => b.gate || b.duct || b.guard)) continue
    const nav = new Navigation({ seed, level, storey, tiles: new Map([[x + ',' + z, cell]]) })
    nav.sync()
    for (let j = 0; j < 26; j++) {
      const q = { x: x * SIZE + 1.48 + 9 * rng(), z: z * SIZE + 1.48 + 9 * rng() }
      if (
        enemies.some((e) => distance(q, e) < 41) ||
        distance(q, origin) < minDistance ||
        !nav.clear(q, q, 0.86)
      )
        continue
      if (!dark && nav.light(q) < 0.043) continue
      if (level === 1 && nav.ground(q) !== 0) continue
      for (const end of [
        { x: x * SIZE + 6, z: z * SIZE + 11.32 },
        { x: x * SIZE + 6, z: z * SIZE + 0.68 },
      ]) {
        if (!nav.clear(end, end, 0.29)) continue
        const route = nav.route(q, end, 0.255)
        if (route.length && distance(route[route.length - 1], end) < 0.41)
          return { ...q, exit: end, dark }
      }
    }
  }
}

export function shelter(p: Point, solids: Rect[], ambient: number) {
  let along = false,
    across = false
  for (const b of solids) {
    if (b.guard || b.gate || b.duct) continue
    const c = Math.cos(b.a),
      s = Math.sin(b.a)
    const x = (p.x - b.x) * c - (p.z - b.z) * s,
      z = (p.x - b.x) * s + (p.z - b.z) * c
    const u = Math.abs(x) - b.w / 2,
      v = Math.abs(z) - b.d / 2
    if (
      b.shelter === 'desk' &&
      (!b.deskFront || Math.sign(z) === b.deskFront) &&
      Math.abs(x) < b.w / 2 - (b.deskFront ? 0.51 : 0.36) &&
      v > 0.12 &&
      v < 0.63
    ) {
      const depth = Math.sign(z) * (b.d / 2 - 0.27)
      return { kind: b.shelter, x: b.x + c * x + s * depth, z: b.z - s * x + c * depth }
    }
    if (b.shelter === 'locker' && (x > 0 || twoRows(b)) && u > 0.14 && u < 0.65 && v < -0.26)
      return { kind: b.shelter, x: p.x, z: p.z }
    if ((b.h ?? 3) > 1.21) {
      if (u < 0.78 && v < 0) along = true
      if (v < 0.78 && u < 0) across = true
    }
  }
  if (along && across && ambient < 0.13) return { kind: 'corner' as const, x: p.x, z: p.z }
}
