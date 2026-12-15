import type { Room } from '../gen/types'
import { bake, type Block } from './light'

// Grid nodes are shared in world coordinates. The neighbor ring keeps the field
// continuous over chunk boundaries. Estimate one diffuse bounce from lit surfaces.
export function probes(room: Room, near: Room[], walls: Block[]) {
  const sources = near.flatMap((r) => r.lamps)
  const x0 = room.x * 12,
    z0 = room.z * 12
  const surfaces = near.flatMap((r) => r.boxes.filter((b) => !b.detail && b.h > 1.4))
  const field = new Float32Array(7 * 7 * 3)
  for (let i = 0; i < 49; i++) {
    const x = x0 + (i % 7) * 2,
      z = z0 + Math.floor(i / 7) * 2
    const lit = bake(x, 0.64, z, 0, 1, 0, room.h, sources, walls)
    let r = 0.52,
      g = 0.5,
      b = 0.46,
      w = 1
    for (const s of surfaces) {
      const dx = x - s.x,
        dz = z - s.z,
        c = Math.cos(s.a),
        sn = Math.sin(s.a)
      const u = Math.max(0, Math.abs(dx * c - dz * sn) - s.w / 2),
        v = Math.max(0, Math.abs(dx * sn + dz * c) - s.d / 2)
      const weight = Math.max(0, 1 - (u * u + v * v) / 16) ** 2
      if (!weight) continue
      w += weight
      r += weight * ((s.color >> 16) / 255) ** 2
      g += weight * (((s.color >> 8) & 255) / 255) ** 2
      b += weight * ((s.color & 255) / 255) ** 2
    }
    const scale = Math.min(0.36, lit[1] * 0.36 + lit[0] * 0.42) / w
    field.set([r * scale, g * scale, b * scale], i * 3)
  }
  return (x: number, z: number, out: number[]) => {
    const u = Math.min(5.9999, Math.max(0, (x - x0) * 0.5)),
      v = Math.min(5.9999, Math.max(0, (z - z0) * 0.5))
    const a = Math.floor(u),
      b = Math.floor(v),
      du = u - a,
      dv = v - b
    for (let i = 0; i < 3; i++) {
      const k = (a + 7 * b) * 3 + i
      out[i] =
        (field[k] * (1 - du) + field[k + 3] * du) * (1 - dv) +
        (field[k + 21] * (1 - du) + field[k + 24] * du) * dv
    }
  }
}
