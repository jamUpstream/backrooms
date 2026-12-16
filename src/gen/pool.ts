import { well } from '../water/layout'
import { reserved } from './halls/layout'
import { floorSeed, passageAt, pit } from './routes'
import { M, SIZE, hash, type Room } from './types'
import { builder } from './build'

// Keep the waterline and doorway sills at the shared portal datum. The pool
// bottom is half a metre below it. Each shelf has three submerged approaches.
export const WATER_DEPTH = 0.5
const run = 0.24
export function shelf(seed: number, i: number, j: number, storey: number) {
  if (reserved(seed, i, j)) return
  const pattern = floorSeed(seed, storey)
  const link = passageAt(seed, i, j, 1, storey)
  if (link || pit(pattern, i, j)) {
    const reach = link?.kind === 'stairs' ? 4.96 : link?.kind === 'vent' ? 4.27 : link ? 2.08 : 4.2
    return { x: 3, z: 6, w: link?.kind === 'vent' || link?.returns ? 4.52 : 3.1, d: reach * 2 }
  }
  // A quiet raised ledge interrupts some of the longer flooded corridors.
  if ((!i && !j) || (hash(pattern ^ 0xd45, i, j) % 5 === 0 && !well(seed, 1, storey, i, j)))
    return { x: 9.37, z: 5.8, w: 3.38, d: 5.68 }
}
export function poolDepth(seed: number, x: number, z: number, storey = 0) {
  const i = Math.floor(x / SIZE),
    j = Math.floor(z / SIZE)
  const b = shelf(seed, i, j, storey)
  if (!b) return WATER_DEPTH
  const edge = Math.max(
    Math.abs(x - i * SIZE - b.x) - b.w / 2,
    Math.abs(z - j * SIZE - b.z) - b.d / 2,
  )
  // The feet follow a short ramp through the risers, avoiding camera jolts.
  return WATER_DEPTH * Math.min(1, Math.max(0, edge / (run * 3)))
}
export function basin(r: Room, seed: number) {
  const { part } = builder(r)
  // Continue structural tile down the submerged section, including piers.
  for (const b of r.boxes) {
    if (b.m !== M.Tile || b.h < 1.5 || Math.abs(b.y - b.h / 2) > 0.001 || b.stairSide) continue
    b.h += WATER_DEPTH
    b.y -= WATER_DEPTH / 2
  }
  part(6, -WATER_DEPTH, 6, SIZE, 0, SIZE, 0xd6ede5, M.Tile, false, false)
  const b = shelf(seed, r.x, r.z, r.storey ?? 0)
  if (!b) return
  if (b.x > 6) {
    // Only hang a divider when the entire swept arc is free of piers and furniture.
    const x = b.x - b.w / 2,
      length = b.d - 0.64,
      z = b.z - length / 2
    const clear = r.solids.every((o) => {
      const c = Math.abs(Math.cos(o.a)),
        s = Math.abs(Math.sin(o.a))
      return (
        Math.abs(o.x - (x - 0.51)) > 0.65 + (c * o.w + s * o.d) / 2 ||
        Math.abs(o.z - b.z) > length / 2 + 0.19 + (s * o.w + c * o.d) / 2
      )
    })
    if (clear) {
      const { tube } = builder(r)
      for (const end of [z, z + length]) {
        tube(x + 0.064, 0.033, end, 0.139, 0.032, 0x858a84, 'y')
        tube(x + 0.064, 0.056, end, 0.053, 0.054, 0x54595e, 'y')
        tube(x + 0.015, 0.071, end, 0.032, 0.12, 0x797a72, 'x')
        part(x - 0.048, 0.07, end, 0.076, 0.076, 0.018, 0xbbb9a9).profile = 'rim'
      }
      r.mooring = {
        x: r.x * SIZE + x - 0.074,
        z: r.z * SIZE + z,
        length,
        bow: 0.68 + (0.1 * (hash(seed, r.x, r.z) % 101)) / 100,
        storey: r.storey ?? 0,
      }
    }
  }
  for (let n = 0; n < 3; n++) {
    const y = 0.018 - (n * (WATER_DEPTH + 0.018)) / 3,
      w = b.w + 2 * n * run,
      d = b.d + 2 * n * run
    part(b.x, y, b.z, w, 0, d, 0xe0f0eb, M.Tile, false, false)
    for (const s of [-1, 1]) {
      part(b.x + s * (w / 2 - 0.01), y - 0.091, b.z, 0.02, 0.18, d, 0xb7dbd8, M.Tile, false, false)
      part(
        b.x,
        y - 0.091,
        b.z + s * (d / 2 - 0.01),
        w - 0.04,
        0.18,
        0.02,
        0xb7dbd8,
        M.Tile,
        false,
        false,
      )
      if (!n) {
        part(
          b.x + s * (w / 2 - 0.073),
          y + 0.002,
          b.z,
          0.083,
          0,
          d - 0.06,
          0x2a797f,
          M.Tile,
          false,
          false,
        )
        part(
          b.x,
          y + 0.002,
          b.z + s * (d / 2 - 0.073),
          w - 0.23,
          0,
          0.083,
          0x2a797f,
          M.Tile,
          false,
          false,
        )
      }
    }
  }
}
