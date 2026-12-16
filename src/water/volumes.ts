import { solvable } from './safety'
import { reserved } from '../gen/halls/layout'
import { floorSeed, openPit, passageAt, pit } from '../gen/routes'
import { poolDepth } from '../gen/pool'
import { hash, type Level } from '../gen/types'

export type Well = {
  x: number
  z: number
  depth: number
  code: number
  tube: boolean
  pool: boolean
}
export const shallowDrain = (w: Well) => w.pool && !w.tube && !!(w.code & 4)
export const wetLevels: Level[] = [1, 3, 4, 5, 6, 7]
export function well(
  seed: number,
  level: Level,
  storey: number,
  i: number,
  j: number,
): Well | undefined {
  const n = floorSeed(seed, storey),
    code = hash(n ^ 0xa7e2 ^ level, i, j)
  if (
    !wetLevels.includes(level) ||
    !i ||
    code % 100 >= (level === 1 ? (storey ? 52 : 29) : 11) ||
    reserved(seed, i, j) ||
    passageAt(seed, i, j, level, storey) ||
    (level < 4 && pit(n, i, j)) ||
    openPit(seed, i, j, level, storey)
  )
    return
  const pool = level === 1
  const w = {
    x: i * 12 + 6,
    z: j * 12 + 6,
    depth: pool
      ? (storey === -1 ? 8 : 5.4) + ((code >> 8) & 7) * 0.16
      : 2.6 + ((code >> 8) & 7) * 0.14,
    code,
    pool,
    tube: pool && (code & 256) !== 0,
  }
  return solvable(w) ? w : undefined
}
export function site(seed: number, level: Level, storey: number, tube = false) {
  for (let r = 1; r <= 40; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
        const w = well(seed, level, storey, i, j)
        if (w && (!tube || w.tube)) return w
      }
  throw Error('No accessible basin on this floor')
}
export type Flood = {
  level: Level
  storey: number
  x: number
  z: number
  time: number
  peak: number
  rise: number
  rest: number
}
export function rise(f: Flood) {
  const t = f.time - 14
  return (
    Math.max(0, Math.min(1, t / f.rise)) * f.peak -
    Math.min(1, Math.max(0, (t - f.rise - 153) / 76)) * (f.peak - f.rest)
  )
}
export const inside = (w: { x: number; z: number }, x: number, z: number) =>
  Math.max(Math.abs(x - w.x), Math.abs(z - w.z))
export const roof = (w: Well, x: number, z: number, pad = 0) =>
  w.tube && Math.abs(x - w.x) < 1.36 + pad && Math.abs(z - w.z) < 2.9 + pad
export const pocket = (w: Well, x: number, z: number) =>
  w.tube && Math.abs(x - w.x) < 0.87 && Math.abs(z - w.z) < 0.88
export class Waters {
  floods: Flood[] = []
  private cache = new Map<string, Well | undefined>()
  constructor(
    public seed: number,
    public level: Level,
    public storey: number,
  ) {}
  at(x: number, z: number) {
    const i = Math.floor(x / 12),
      j = Math.floor(z / 12),
      k = i + ',' + j
    if (!this.cache.has(k)) {
      if (this.cache.size >= 256) this.cache.clear()
      this.cache.set(k, well(this.seed, this.level, this.storey, i, j))
    }
    return this.cache.get(k)
  }
  sample(x: number, z: number, y = 2, pad = 0) {
    const w = this.at(x, z),
      pool = this.level === 1
    const flood = this.floods.find(
      (f) => f.level === this.level && f.storey === this.storey && inside(f, x, z) < 6,
    )
    const surface = flood ? rise(flood) : 0
    const deep = w && inside(w, x, z) < 4.8 - pad
    let top = surface,
      floor = pool ? -(w?.pool ? 0.5 : poolDepth(this.seed, x, z, this.storey)) : 0,
      ceiling = Infinity
    let dx = 0,
      dz = 0,
      air = false
    if (w && deep) {
      const u = x - w.x,
        v = z - w.z
      floor = -w.depth
      if (Math.abs(u) < 1.55 + pad && v > 3.66 - pad)
        floor = Math.max(floor, (pool ? -0.5 : 0) - 0.32 * Math.ceil((4.8 - v - pad) / 0.38))
      if (roof(w, x, z, pad)) {
        const low = -w.depth + 2.12
        if (y > low + 0.14) floor = low + 0.25
        else {
          ceiling = low
          if (pocket(w, x, z)) {
            top = low - 0.68
            air = true
          }
        }
      }
      if (w.code & 2 && (!w.tube || Math.abs(u) > 1.5)) {
        const d = Math.max(1, Math.hypot(2.8 - u, -v))
        dx = (0.19 * (2.8 - u)) / d
        dz = (-0.19 * v) / d
      }
    }
    return { w, floor, top, ceiling, depth: Math.max(0, top - floor), dx, dz, air, deep: !!deep }
  }
}
export function clearWater(w: Well, x: number, y: number, z: number) {
  const u = x - w.x,
    v = z - w.z
  if (y < 0.66 && Math.abs(u + 3) < 0.56 && v < -4.27 && v > -4.82) return false
  if (
    !w.pool &&
    ((Math.abs(u) > 4.25 && Math.abs(y + 1.24) < 0.37) ||
      (Math.abs(u + 2.8) < 0.64 && Math.abs(v + 1) < 1.08 && y < -w.depth + 0.96))
  )
    return false
  if (!w.tube || y >= -w.depth + 2.44) return true
  if (
    Math.abs(Math.abs(u) - 1.3) < 0.28 &&
    Math.min(Math.abs(Math.abs(v) - 2.74), Math.abs(Math.abs(v) - 1.1)) < 0.32
  )
    return false
  if (
    y > -w.depth + 1.29 &&
    Math.abs(u) < 1.13 &&
    Math.abs(v) < 1.16 &&
    (Math.abs(u) > 0.71 || Math.abs(v) > 0.71)
  )
    return false
  return true
}
