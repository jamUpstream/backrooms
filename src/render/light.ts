import { type Room, type Rect, type Lamp } from '../gen/types'
export interface Block extends Rect {
  c: number
  s: number
  top: number
}
export function blocks(rooms: Room[]): Block[] {
  return rooms.flatMap((r) =>
    r.solids
      .filter((b) => b.mobile === undefined && !b.gate && !b.duct && !b.guard)
      .map((b) => ({ ...b, c: Math.cos(b.a), s: Math.sin(b.a), top: b.h ?? r.h })),
  )
}
// Parametric segment against an oriented footprint. The lamp is above low dividers.
function clear(x: number, y: number, z: number, l: Lamp, ox: number, oz: number, walls: Block[]) {
  const dx = l.x + ox - x,
    dz = l.z + oz - z
  for (let j = 0; j < walls.length; j++) {
    const b = walls[j]
    if (
      Math.abs(x - b.x) > Math.abs(dx) + (b.w + b.d) * 0.5 ||
      Math.abs(z - b.z) > Math.abs(dz) + (b.w + b.d) * 0.5
    )
      continue
    const u = (x - b.x) * b.c - (z - b.z) * b.s,
      v = (x - b.x) * b.s + (z - b.z) * b.c
    const du = 1 / (dx * b.c - dz * b.s || 0.000001),
      dv = 1 / (dx * b.s + dz * b.c || 0.000001)
    const a = (-b.w * 0.5 - u) * du,
      bx = (b.w * 0.5 - u) * du,
      c = (-b.d * 0.5 - v) * dv,
      d = (b.d * 0.5 - v) * dv
    const t = Math.max(0, Math.min(a, bx), Math.min(c, d))
    if (t < Math.min(1, Math.max(a, bx), Math.max(c, d)) && y + t * (l.y - y) < b.top + 0.03)
      return 0
  }
  return 1
}
export function bake(
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  h: number,
  lamps: Lamp[],
  walls: Block[],
) {
  x += nx * 0.012
  z += nz * 0.012
  y += ny * 0.012
  let ao = 1,
    direct = 0,
    bounce = 0,
    phase = 0,
    pulse = 0,
    lx = 0,
    ly = 0,
    lz = 0
  if (!ny) ao *= 1 - 0.48 * Math.exp(-Math.abs(y) * 8) - 0.48 * Math.exp(Math.min(0, y - h) * 9)
  for (let i = 0; i < walls.length; i++) {
    const b = walls[i],
      dx = x - b.x,
      dz = z - b.z
    if (Math.abs(dx) > (b.w + b.d) * 0.5 + 1 || Math.abs(dz) > (b.w + b.d) * 0.5 + 1) continue
    const u = Math.abs(dx * b.c - dz * b.s) - b.w * 0.5,
      v = Math.abs(dx * b.s + dz * b.c) - b.d * 0.5
    const dist = Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(0, y - b.top))
    if (!ny && dist < 0.018) continue
    ao *= 1 - 0.61 * Math.exp(-dist * 6.8) - 0.14 * Math.exp(-dist * 1.7)
  }
  for (let i = 0; i < lamps.length; i++) {
    const l = lamps[i],
      dx = l.x - x,
      dy = l.y - y,
      dz = l.z - z
    const r2 = dx * dx + dy * dy + dz * dz
    if (r2 >= 49 || !l.power) continue
    const r = Math.sqrt(r2 + 0.18)
    // Downward Lambertian panel. Normalize lux to the working linear range.
    const candela = (l.lumens ?? l.power * 2550) / Math.PI
    const fall = (candela / 812) * (1 - r2 / 49) ** 2
    const light = fall / (1.15 + r2)
    const facing = Math.max(0, (dx * nx + dy * ny + dz * nz) / r)
    const raw = light * facing * (0.2 + (0.8 * Math.max(0, dy + 0.24)) / r)
    const vis =
      (clear(x, y, z, l, -0.39, 0.16, walls) +
        clear(x, y, z, l, 0.39, -0.16, walls) +
        clear(x, y, z, l, 0, 0, walls)) /
      3
    const a = raw * vis
    bounce += (fall * (0.038 + 0.962 * vis)) / (3 + r2)
    direct += a
    if (l.phase && a > pulse) {
      phase = l.phase
      pulse = a
    }
    lx += (dx / r) * a
    ly += (dy / r) * a
    lz += (dz / r) * a
  }
  return [
    ao * (0.029 + bounce * (ny < 0 ? 1.55 : 0.47)),
    ao * direct * 7.8,
    ao * pulse * 7.8,
    phase,
    lx * 7.8,
    ly * 7.8,
    lz * 7.8,
    ao,
  ]
}
