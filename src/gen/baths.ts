import { overhead } from './services'
import { bathPlan } from './routes'
import { builder } from './build'
import { M, hash, random, type Room } from './types'
import { WATER_DEPTH } from './pool'
import type { Sublevel } from './sublevels'

// Freestanding structures leave the perimeter, axis and reserved shafts open.
export function baths(r: Room, seed: number, key: Sublevel['key']) {
  const { part, tube, glow } = builder(r)
  const rng = random(hash(seed ^ 0x8cb7, r.x, r.z)),
    h = r.h
  const plan = bathPlan(seed, r.x, r.z)
  const white = 0xe3f2ee,
    cobalt = 0x214467,
    brass = 0xae8857
  const tile = (
    x: number,
    y: number,
    z: number,
    w: number,
    height: number,
    d: number,
    c = white,
    solid = false,
  ) => part(x, y, z, w, height, d, c, M.Tile, solid, false)
  function cap(x: number, y: number, z: number, w: number, height: number, c: number) {
    part(x, y, z, w, height, w, c, M.Tile).profile = 'pierCap'
  }
  function arch(z: number, half: number, w: number, start: number, rise: number, c: number) {
    for (const s of [-1, 1]) {
      const x = 6 + s * half
      tile(x, h / 2, z, w, h, w, c, true)
      for (const y of [0.17, start - 0.09])
        cap(x, y, z, w + 0.049, 0.083, key === 'red' ? 0x631919 : cobalt)
    }
    const lintel = tile(6, (h + start) / 2, z, 2 * half - w, h - start, w - 0.015, c)
    lintel.arch = Math.min(rise, h - start - 0.09)
    part(6, start + lintel.arch / 2, z, lintel.w, lintel.arch, lintel.d, c, M.Tile).profile =
      'archTiles'
  }
  function lightwell(x: number, z: number, w: number, d: number, tone: number, power: number) {
    // Preserve daylight in the room while limiting bloom across the mullions.
    glow(x, h - 0.085, z, w, 0.064, d, power, tone).power = Math.min(power, 1.28)
    part(x, h - 0.18, z, w, 0.36, d, 0x658385, M.Tile).profile = 'roofGlass'
  }
  // Alternate open courts with the narrow galleries and long lanes.
  if (plan === 1) {
    const red = key === 'red',
      deep = key === 'deep'
    const tone = red ? 0xff7666 : deep ? 0x8dbea9 : key === 'arcade' ? 0x74bbff : 0xffdebc
    const c = red ? 0x975750 : deep ? 0x608080 : white
    for (const s of [-1, 1]) {
      const x = 6 + s * (3.6 + rng() * 0.5)
      const z = 6 + s * (rng() * 1.85)
      tile(x, h / 2, z, 1.53, h, 1.55, c, true)
      for (const y of [0.12, h - 0.18]) cap(x, y, z, 1.66, 0.19, red ? 0x471314 : cobalt)
      glow(x - s * 0.821, 1.39, z, 0.09, 1.45, 0.16, 1.27, tone)
    }
    lightwell(6, 6, 2.42, 2.42, tone, deep ? 1.24 : 3.3)
    return
  }
  if (plan === 2) {
    const c = key === 'red' ? 0x9d554a : key === 'deep' ? 0x688e8e : white
    const tone = key === 'red' ? 0xff4f42 : key === 'sun' ? 0xffdcc1 : 0x87c7ff
    const s = rng() < 0.5 ? 1 : -1
    for (let j = 0; j < 3; j++) {
      const x = 6 + (j === 1 ? -s : s) * (1.87 + rng() * 0.43)
      const z = 2.45 + j * 3.51
      tile(x, h / 2, z, 0.85, h, 0.84, c, true)
      cap(x, 0.31, z, 0.869, 0.13, key === 'red' ? 0x892328 : cobalt)
      glow(12 - x, h - 0.059, z, 1.15, 0.07, 0.79, key === 'deep' ? 0.58 : 1.84, tone)
    }
    return
  }
  if (key === 'sun') {
    const side = rng() < 0.5 ? 1 : -1
    lightwell(6 + side * 1.7, 6, 3.5, 8.5, 0xffeed8, 4.4)
    arch(2.6 + rng(), 2.55 + rng() * 0.65, 0.84, 2.25, 2.1, 0xffefe6)
    const x = 6 - side * 3.4
    // A tiered bleacher against a short return wall.
    const z = 7 + rng()
    for (let i = 0; i < 4; i++) {
      const a = 1.1 + i * 0.46
      tile(x - side * (i - 1.5) * 0.49, a / 2 - WATER_DEPTH, z, 0.49, a, 2.9, 0xffdfcc, true)
      tile(x - side * (i - 1.5) * 0.49, a - WATER_DEPTH + 0.005, z, 0.48, 0.01, 2.86, 0xfff8e8)
    }
    for (const dx of [-1.23, 1.23]) tile(6 + side * 3 + dx, h / 2, 8.3, 0.58, h, 0.62, white, true)
  } else if (key === 'arcade') {
    const half = 1.78 + rng() * 0.86
    const n = rng() < 0.5 ? 2 : 3
    for (let j = 0; j < n; j++) {
      const z = 2.2 + (7.6 * j) / (n - 1)
      arch(z, half, 0.65, 2.45, 1.68, 0xb6d6e9)
      for (const s of [-1, 1]) {
        const x = 6 + s * half
        for (const y of [0.05, 2.28]) cap(x, y, z, 0.76, 0.14, 0x4d79a1)
        tile(x, 1.29, z, 0.69, 0.055, 0.69, 0x2773a3)
        if (j === 0) {
          const u = 6 + s * 3.83
          for (const end of [-1, 1])
            tube(u, (h + 2.66) / 2, 5.8 + end * 0.88, 0.037, h - 2.66, 0x485560, 'y')
          part(u, 2.644, 5.8, 0.55, 0.11, 2.37, 0x374755, M.Metal, false, false)
          glow(u, 2.515, 5.8, 0.48, 0.15, 2.3, 1.63, 0x92c6ff)
        }
      }
    }
    lightwell(6, 6, 1.3, 6.4, 0x8ddcff, 2.8)
  } else if (key === 'deep') {
    const lane = 1.31 + rng() * 0.34
    for (const s of [-1, 1]) {
      const x = 6 + s * lane
      tile(x, -WATER_DEPTH + 0.006, 6, 0.155, 0, 11.96, cobalt)
      tile(x, -WATER_DEPTH + 0.008, 9.55, 1.04, 0, 0.16, cobalt)
      const z = 3.2 + rng() * 1.6
      // Abandoned diving blocks with a grab bar above the water.
      const px = 6 + s * 2.59
      tile(px, 0.32 - WATER_DEPTH / 2, z, 0.62, 0.64 + WATER_DEPTH, 0.63, 0x9aabb0, true)
      tile(px, 0.7, z, 0.91, 0.12, 0.91, cobalt)
      tube(px, 0.46, z + 0.48, 0.052, 0.64, 0xa7a397, 'x')
      for (const dx of [-0.3, 0.3]) tube(px + dx, 0.46, z + 0.39, 0.045, 0.21, 0xb6b1a5)
      const wx = 6 + s * 3.78
      tile(wx, h / 2, 6, 0.61, h, 5.5 + rng() * 2, 0x718788, true)
      for (let k = 0; k < 3; k++)
        overhead(
          r,
          wx - s * (0.48 + k * 0.221),
          h - 0.18,
          0.182 - k * 0.038,
          k ? 0x805137 : 0x6c3321,
          M.Rust,
        )
      glow(wx - s * 0.36, 0.43, 6, 0.086, 0.18, 1.45, 0.72, 0x9cffd8)
    }
    glow(6, h - 0.068, 4.52, 1.27, 0.055, 0.31, 1.43, 0xe1fcf4, rng() * 3)
  } else {
    const z = 4 + rng() * 3
    arch(z, 1.52 + rng() * 0.51, 0.83, 2.06, 1.15, 0x9c7472)
    for (const s of [-1, 1]) {
      const x = 6 + s * 3.65
      tile(x, h / 2, 6, 1.05, h, 3.12, 0xb0867d, true)
      for (const dz of [-2.3, 2.3]) {
        const a = x - s * 0.3
        tube(a, h - 0.59, 6 + dz, 0.039, 1.14, brass, 'y')
        glow(a, h - 1.2, 6 + dz, 0.28, 0.42, 0.28, 1.45, 0xff9891)
        for (const y of [h - 0.99, h - 1.41]) part(a, y, 6 + dz, 0.37, 0.07, 0.37, brass)
      }
      tile(6 + s * 1.05, -WATER_DEPTH + 0.004, 2.54, 0.55, 0, 1.31, 0x461011)
    }
    glow(6, h - 0.043, 8.97, 1.82, 0.03, 0.11, 1.1, 0xff9a90)
  }
}
