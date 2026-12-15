import type { Room } from '../gen/types'

export const RES = 128
// Stamp the actual footprints, including narrow furniture feet. Work only in
// each caster's padded rectangle. Adjacent rooms own half of a shared seam.
export function contactMask(room: Room, neighbors: Room[]) {
  const mask = new Uint8Array(RES * RES)
  const step = 12 / RES,
    ox = room.x * 12 + step * 0.5,
    oz = room.z * 12 + step * 0.5
  for (const cell of neighbors)
    for (const b of cell.boxes) {
      if (b.mobile !== undefined) continue
      if (!b.h || b.y - b.h * 0.5 > 0.15 || b.y + b.h * 0.5 < 0.045 || b.h < 0.025) continue
      const cos = Math.cos(b.a),
        sin = Math.sin(b.a)
      const w = b.w * 0.5,
        d = b.d * 0.5
      const penumbra = Math.min(0.38, 0.13 + 0.177 * b.h)
      const ex = Math.abs(w * cos) + Math.abs(d * sin) + penumbra,
        ez = Math.abs(w * sin) + Math.abs(d * cos) + penumbra
      const x0 = Math.max(0, Math.ceil((b.x - ex - ox) / step)),
        x1 = Math.min(RES - 1, Math.floor((b.x + ex - ox) / step))
      const z0 = Math.max(0, Math.ceil((b.z - ez - oz) / step)),
        z1 = Math.min(RES - 1, Math.floor((b.z + ez - oz) / step))
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          const x = i * step + ox - b.x,
            z = j * step + oz - b.z
          const dx = Math.max(0, Math.abs(x * cos - z * sin) - w),
            dz = Math.max(0, Math.abs(z * cos + x * sin) - d)
          const weight = Math.max(0, 1 - Math.sqrt(dx * dx + dz * dz) / penumbra)
          const p = i + j * RES
          mask[p] = Math.max(mask[p], Math.round(255 * weight * weight))
        }
    }
  return mask
}
