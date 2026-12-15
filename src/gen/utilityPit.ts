import { overhead } from './services'
import { builder } from './build'
import { M, type Room, type Landing } from './types'

// All of the collars fit the same fall trigger. Keep the approach at +Z free.
export function utilityPit(
  r: Room,
  hole: { x: number; z: number; landing: Landing; fatal?: boolean },
) {
  const { part, tube, glow } = builder(r),
    { x, z } = hole,
    level = r.level!
  const wet = level === 1,
    outside = level === 10 || (level === 6 && r.storey === 1),
    industrial = [3, 4, 5, 6, 9, 10].includes(level)
  const wall = wet ? M.Tile : level === 6 || level === 8 ? M.Brick : M.Concrete
  const stain = wet ? 0x548186 : level === 8 ? 0x795034 : 0x535452
  const lip = wet ? 0x265e68 : industrial ? 0x625d4e : 0x443328
  const width = 2.84
  r.cuts.push({ x, z, w: width, d: width, ceiling: false })
  r.solids.push({
    x,
    z,
    w: 3.02,
    d: 3.02,
    a: 0,
    h: 0.12,
    guard: true,
    fatal: hole.fatal,
    plunge: hole.fatal ? undefined : hole.landing,
  })
  for (const s of [-1, 1]) {
    const a = x + s * 1.48,
      b = z + s * 1.48
    part(a, -10, z, 0.12, 20, width, stain, wall, false, false)
    part(x, -10, b, width + 0.24, 20, 0.12, stain, wall, false, false)
    part(a, 0.018, z, 0.132, 0.051, width, lip, M.Metal, false, false)
    part(x, 0.018, b, width + 0.25, 0.051, 0.131, lip, M.Metal, false, false)
    for (let j = 0; j < 5; j++) {
      const y = -1.2 - j * 3.55
      part(a, y, z, 0.21, 0.123, width, lip)
      part(x, y, b, width + 0.22, 0.123, 0.21, lip)
    }
    if (industrial) {
      for (let j = -5; j <= 5; j++) {
        const paint = j % 2 ? 0x262623 : 0xcf9529
        part(a, 0.047, z + j * 0.245, 0.129, 0.007, 0.229, paint)
        part(x + j * 0.245, 0.047, b, 0.229, 0.007, 0.129, paint)
      }
      tube(x + s * 1.21, -9, z - 1.27, 0.104, 18, 0x704a30, 'y', M.Rust)
    }
    if (level === 3 || outside)
      part(x + s * 1.94, 0.004, z, 0.104, 0.008, 7.69, 0xd0aa66, M.Concrete)
  }
  part(x, -20, z, width, 0.08, width, 0x080809, M.Concrete, false, false)
  if (level !== 9) {
    if (!outside) glow(x, r.h - 0.09, z - 1, 1.8, 0.058, 0.54, 2.15, wet ? 0xb9faff : 0xffe8c3)
    glow(x, -1.13, z - 1.36, 0.48, 0.057, 0.067, 0.34, wet ? 0x62eaff : 0xff7533)
  }
  // A second structural bay gives an open shaft some context.
  const other = 12 - x
  if (outside) {
    part(other, 6, 6, 3.52, 12, 8.5, 0x765349, M.Brick, true, false)
    for (let y = 1.6; y < 12; y += 3)
      part(
        other + Math.sign(x - other) * 1.77,
        y,
        6,
        0.065,
        1.64,
        8.14,
        0x61727e,
        M.Glazing,
        false,
        false,
      )
  } else {
    for (const dz of [-2.73, 2.73]) {
      part(other, r.h / 2, z + dz, 0.84, r.h, 0.85, wet ? 0xe1f0ef : 0x99917e, wall, true, false)
      if (industrial) part(other, 0.91, z + dz, 0.851, 0.194, 0.861, 0xc6a151)
    }
    if (industrial)
      for (const dx of [-0.39, 0.02, 0.37]) overhead(r, other + dx, r.h - 0.22, 0.193, 0x867565)
  }
}
