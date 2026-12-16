import { builder } from './build'
import type { Room } from './types'

// The opening sizes refer to the live lens, measured to its lower face.
// The folded lip slightly overlaps the lens so no light escapes around the edge.
export function housing(
  r: Room,
  x: number,
  z: number,
  mount: number,
  lens: number,
  width: number,
  depth: number,
  twin = false,
) {
  const profile = twin ? 'twinLight' : depth / width > 0.34 ? 'ceilingPanel' : 'stripLight'
  const w = twin ? 1.25 : 1.2
  const d = twin ? 0.383 : profile === 'ceilingPanel' ? 0.6 : 0.21
  const body = builder(r).part(
    x,
    (mount + lens) / 2,
    z,
    (width * w) / (w - 0.06),
    mount - lens,
    (depth * d) / (d - 0.06),
    0xd4ceba,
  )
  body.profile = profile
}

// Prefer the original tile, then try adjacent tile centres in a fixed order.
// Walkable ducts and floor openings keep their own surrounds.
export function grille(r: Room, supply: boolean) {
  const x0 = supply ? 5.7 : 5.1
  const z0 = supply ? 1.5 : 6.9
  for (const [i, j] of [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ]) {
    const x = x0 + 0.6 * i
    const z = z0 + 0.6 * j
    if (
      r.cuts.some(
        (c) => c.ceiling && Math.abs(x - c.x) < c.w / 2 + 0.3 && Math.abs(z - c.z) < c.d / 2 + 0.3,
      )
    )
      continue
    // Keep a full grid bar between the diffuser and the bright lens.
    if (r.lamps.some((l) => Math.abs(x - l.x) < 1.02 && Math.abs(z - l.z) < 0.73)) continue
    if (
      r.boxes.some((b) => {
        if (b.y + b.h / 2 < r.h - 0.06 || (!b.h && b.y === r.h)) return false
        const dx = Math.abs(x - b.x),
          dz = Math.abs(z - b.z)
        const sin = Math.abs(Math.sin(b.a)),
          cos = Math.abs(Math.cos(b.a))
        return dx < 0.3 + (cos * b.w + sin * b.d) / 2 && dz < 0.3 + (cos * b.d + sin * b.w) / 2
      })
    )
      continue
    builder(r).part(x, r.h - 0.025, z, 0.58, 0.05, 0.58, 0xbcb599).profile = supply
      ? 'supplyVent'
      : 'returnVent'
    return
  }
}
