import type { Box, Rect } from '../gen/types'

export type Overhang = Rect & { bottom: number }

// Project suspended geometry onto the navigation plane. Pitched service runs
// store their length in d, even when suspended vertically.
export function overhangs(boxes: readonly Box[]) {
  const out: Overhang[] = []
  for (const b of boxes) {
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
