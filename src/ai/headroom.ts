import type { Box, Rect } from '../gen/types'

export type Overhang = Rect & { bottom: number }

// Project suspended geometry onto the navigation plane. Pitched service runs
// store their length in d, even when suspended vertically.
export function overhangs(boxes: readonly Box[]) {
  const out: Overhang[] = []
  for (const b of boxes) {
    // Runtime collision follows the entire moving door assembly.
    if (b.timber) continue
    // The route defines walkable elevation, including the raised lower half.
    if (b.profile === 'stairStep' || b.profile === 'stairLanding') continue
    // The chase wall and crawl gate already define these hollow openings.
    if (b.profile === 'ventFrame' || b.profile === 'ductJoint') continue
    // A single frame mesh surrounds empty space. Project the two jambs
    // and head individually, as the original three-part casing did.
    if (b.profile === 'doorFrame') {
      const w = (b.w * 88) / 1330,
        bottom = (b.h * 2065.5) / 2152.5
      for (const side of [-1, 1]) {
        const t = (side * (b.w - w)) / 2
        out.push({
          x: b.x + t * Math.cos(b.a),
          z: b.z - t * Math.sin(b.a),
          a: b.a,
          w,
          d: b.d,
          bottom: 0,
        })
      }
      out.push({ x: b.x, z: b.z, a: b.a, w: b.w, d: b.d, bottom })
      continue
    }
    const c = Math.abs(Math.cos(b.pitch ?? 0)),
      s = Math.abs(Math.sin(b.pitch ?? 0))
    const half = (b.h * c + b.d * s) / 2
    const bottom = b.y - half
    if (b.y + half < 1.6 || bottom > 13 || (b.w < 0.024 && b.d < 0.024)) continue
    if (bottom < 1.6 && !b.detail) continue
    out.push({ x: b.x, z: b.z, a: b.a, w: b.w, d: b.d * c + b.h * s, bottom })
  }
  return out
}
