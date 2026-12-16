import { builder } from './build'
import { hash, M, type Room } from './types'

// Width, height, projection and installation height. The longest projection
// stays within the player's clearance from the backing wall.
const mounts = {
  fireBottle: [0.284, 0.624, 0.19, 1.17],
  hoseReel: [0.67, 0.79, 0.202, 1.26],
  alarmBox: [0.226, 0.806, 0.122, 1.65],
} as const

type Station = keyof typeof mounts

export function wallStation(
  r: Room,
  key: Station,
  x: number,
  z: number,
  yaw: number,
  code: number,
) {
  const [w, h, d, y] = mounts[key]
  const tone = [0xffe6c8, 0xc3c3b6, 0xd4b6a4, 0xfff5e8][(code >>> 11) & 3]
  builder(r).part(
    x + (Math.sin(yaw) * d) / 2,
    y,
    z + (Math.cos(yaw) * d) / 2,
    w,
    h,
    d,
    tone,
    M.Metal,
    false,
    true,
    yaw,
  ).profile = key
}

export function stationAt(seed: number, level: number, x: number, z: number) {
  const code = hash(seed ^ (level * 8161) ^ 0x751fa, x, z)
  if (code % 100 >= (level === 0 ? 9 : 16)) return
  const key = (['fireBottle', 'alarmBox', 'hoseReel', 'fireBottle'] as const)[(code >>> 8) & 3]
  return { key, code }
}

// Work in room coordinates after furnishings have settled. Only use the two
// boundary walls owned by this cell, leaving the original layout stream alone.
export function emergencyEquipment(r: Room, seed: number) {
  const roll = stationAt(seed, r.level ?? 0, r.x, r.z)
  if (!roll) return
  const { key, code } = roll
  const width = mounts[key][0]
  for (const wall of r.solids) {
    if (('print' in wall && wall.print) || wall.a || (wall.h ?? 0) < 2.18) continue
    const west = wall.x === 0 && wall.w === 0.2
    if (!west && !(wall.z === 0 && wall.d === 0.2)) continue
    const length = west ? wall.d : wall.w
    if (length < 2.9) continue
    const center = west ? wall.z : wall.x
    // Leave space at the corner and for a door swinging at the jamb.
    const t = center + Math.sign(center - 6) * (length / 2 - 1.32)
    const x = west ? 0.1 : t,
      z = west ? t : 0.1
    const blocked = r.boxes.some((b) => {
      if (b === wall || b.y + b.h / 2 < 0.36 || b.y - b.h / 2 > 2.14) return false
      // The painted garage stripe is a thin skin of the same wall.
      if (r.level === 3 && b.x === wall.x && b.z === wall.z && b.color === 0xeeb331) return false
      const sn = Math.abs(Math.sin(b.a)),
        cs = Math.abs(Math.cos(b.a))
      const w = (b.w * cs + b.d * sn) / 2,
        d = (b.d * cs + b.w * sn) / 2
      const pad = b.timber ? 1.2 : 0
      const reach = width / 2 + 0.21
      return (
        Math.abs(b.x - x) < w + pad + (west ? 1.33 : reach) &&
        Math.abs(b.z - z) < d + pad + (west ? reach : 1.33)
      )
    })
    if (blocked) continue
    wallStation(r, key, x, z, west ? Math.PI / 2 : 0, code)
    return
  }
}
