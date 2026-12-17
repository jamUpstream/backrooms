import { builder } from './build'
import { M, SIZE, type Box, type Room } from './types'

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

// Ceiling panels span two tiles. Reserve the full rim and the projecting clips
// on earlier fixtures, even when a dead lamp has no illumination probe.
function covers(b: Box, x: number, z: number, halfW: number, halfD: number) {
  const sin = Math.abs(Math.sin(b.a)),
    cos = Math.abs(Math.cos(b.a))
  return (
    Math.abs(x - b.x) < halfW + (cos * b.w + sin * b.d) / 2 &&
    Math.abs(z - b.z) < halfD + (cos * b.d + sin * b.w) / 2
  )
}

export function panelRow(r: Room, x: number, row: number, garage: boolean) {
  const halfD = garage ? 0.11 : 0.3
  const occupied = (z: number) =>
    r.boxes.some(
      (b) =>
        (b.profile === 'ceilingPanel' ||
          b.profile === 'stripLight' ||
          b.profile === 'twinLight' ||
          b.profile === 'supplyVent' ||
          b.profile === 'returnVent' ||
          b.profile === 'redLantern' ||
          (b.m === M.Diffuser && b.y >= r.h - 0.18)) &&
        covers(b, x, z, 0.64, halfD + 0.04),
    )
  if (!occupied(row)) return row
  // Prefer a whole empty tile between the two lights. Keep the original
  // column and never move a panel into a shaft, soffit or partition.
  for (const step of [2, -2, 1, -1]) {
    const z = row + step * 0.6
    if (z < 0.6 || z > SIZE - 0.6 || occupied(z)) continue
    if (
      r.cuts.some(
        (c) => Math.abs(x - c.x) < 0.65 + c.w / 2 && Math.abs(z - c.z) < halfD + 0.03 + c.d / 2,
      )
    )
      continue
    if (
      r.boxes.some(
        (b) => b.h > 0 && b.y + b.h / 2 >= r.h - 0.08 && covers(b, x, z, 0.64, halfD + 0.03),
      )
    )
      continue
    return z
  }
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
        return covers(b, x, z, 0.3, 0.3)
      })
    )
      continue
    builder(r).part(x, r.h - 0.025, z, 0.58, 0.05, 0.58, 0xbcb599).profile = supply
      ? 'supplyVent'
      : 'returnVent'
    return
  }
}
