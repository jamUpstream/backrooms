import { builder } from './build'
import { hash, M, type Room } from './types'

export function cleaningSet(seed: number, level: number, i: number, j: number) {
  const roll = hash(seed ^ 0x512ea ^ (level * 721), i, j) % 100
  if (roll < 3) return 'linenCart'
  if (roll < 6) return 'wringer'
  if (roll < 10) return 'pedalBin'
}

// Park against the inside of a long, unbroken north wall. Keep a metre
// at the jamb and a clear approach in front of the entire group.
export function custodial(r: Room, seed: number) {
  const kind = cleaningSet(seed, r.level ?? 0, r.x, r.z)
  if (!kind || !r.x || !r.z) return
  const single = kind === 'pedalBin'
  const span = single ? 0.52 : 1.86
  for (const b of r.boxes) {
    if (
      b.z !== 0 ||
      b.a ||
      b.d !== 0.2 ||
      b.y - b.h / 2 > 0.02 ||
      b.h < 2.1 ||
      b.w < span + 2.7 ||
      b.print
    )
      continue
    const side = b.x < 6 ? 1 : -1
    const x = b.x - side * (b.w / 2 - 1.38 - span / 2)
    if (
      r.boxes.some((o) => {
        if (o === b || o.y + o.h / 2 < 0.24 || o.y - o.h / 2 > 1.85) return false
        const c = Math.abs(Math.cos(o.a)),
          s = Math.abs(Math.sin(o.a))
        const extra = o.timber ? 1.25 : o.shelter ? 1 : 0
        return (
          Math.abs(o.x - x) < span / 2 + 0.45 + (o.w * c + o.d * s) / 2 + extra &&
          Math.abs(o.z - 0.97) < 0.97 + (o.d * c + o.w * s) / 2 + extra
        )
      })
    )
      continue
    const { part } = builder(r)
    const put = (
      profile: 'linenCart' | 'wringer' | 'pedalBin' | 'wetSign',
      u: number,
      z: number,
      w: number,
      h: number,
      d: number,
      yaw = 0,
    ) => {
      const item = part(u, h / 2, z, w, h, d, 0xe7d4bb, M.Plastic, true, true, yaw)
      item.profile = profile
    }
    if (single) put('pedalBin', x, 0.36, 0.36, 0.524, 0.36)
    else {
      if (kind === 'linenCart') put(kind, x - side * 0.32, 0.43, 0.99, 1, 0.5)
      else put(kind, x - side * 0.27, 0.4, 0.44, 1.232, 0.375)
      put('wetSign', x + side * 0.63, 0.6, 0.3, 0.625, 0.37, -side * 0.25)
    }
    return
  }
}
