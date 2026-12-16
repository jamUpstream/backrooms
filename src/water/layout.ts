import { solvable } from './safety'
import { reserved } from '../gen/halls/layout'
import { floorSeed, openPit, passageAt, pit } from '../gen/routes'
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
export const basinRadius = 4.8
export const basinSteps = { count: 3, width: 3.1, run: 0.38, rise: 0.32 }
export const stepCenter = (index: number) => basinRadius - (index + 0.5) * basinSteps.run

// Thin the original candidates without moving a surviving basin or changing
// its contents. Alternating bays leave a shallow room between parallel pools.
// On dry floors only the highest-priority candidate in a 3x3 area survives.
function spaced(key: number, level: Level, storey: number, i: number, j: number, code: number) {
  if (level === 1) {
    const limit = storey === 0 ? 29 : storey === -1 ? 52 : storey === -2 ? 46 : 38
    return code % 100 < limit && ((i + j) & 1) === (hash(key, 0, 0) & 1)
  }
  const limit = level === 7 || storey ? 4 : 5
  if (code % 100 >= limit) return false
  for (let dx = -1; dx <= 1; dx++)
    for (let dz = -1; dz <= 1; dz++) {
      if ((!dx && !dz) || i + dx === 0) continue
      const other = hash(key, i + dx, j + dz)
      if (other % 100 < limit && other <= code) return false
    }
  return true
}

export function well(
  seed: number,
  level: Level,
  storey: number,
  i: number,
  j: number,
): Well | undefined {
  if (!i || !wetLevels.includes(level)) return
  const n = floorSeed(seed, storey),
    key = n ^ 0xa7e2 ^ level,
    code = hash(key, i, j)
  if (
    !spaced(key, level, storey, i, j, code) ||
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
