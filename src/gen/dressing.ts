import { loose } from './loose'
import { M, hash, random, type Room } from './types'
import { builder } from './build'

export function keys(r: Room, x: number, y: number, z: number, w: number, d: number, tone: number) {
  const { part } = builder(r)
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 16;) {
      const span = j === 4 && i === 3 ? 6 : i === 14 && j % 2 ? 2 : 1
      part(
        x + w * ((i + span * 0.5) / 16 - 0.5),
        y,
        z + ((j - 2) * d) / 5,
        (w * span) / 16 - 0.003,
        0.016,
        d / 5 - 0.004,
        i >= 13 ? tone - 0x101010 : tone,
        M.Plastic,
      ).profile = 'cap'
      i += span
    }
  }
}

// The fitting stream never consumes a layout draw.
export function dress(r: Room, seed: number, reserved: boolean) {
  const { level: l, h } = r,
    { part, tube } = builder(r)
  const rnd = random(hash(seed ^ 0x1984, r.x, r.z))
  const steel = 0xc6c2ae,
    dark = 0x322e29
  if (l === 2) {
    for (const b of r.boxes.slice()) {
      if (b.color !== 0xb8b4a9) continue
      const { x, z } = b,
        face = z % 5.6 < 3.2 ? 1 : -1
      const dx = rnd() < 0.5 ? 0.68 : -0.72
      for (let j = 0; j < 3; j++) {
        part(
          x + dx,
          0.786 + 0.003 * j,
          z,
          0.21,
          0.002,
          0.294,
          0xe2ddc6,
          M.Plastic,
          false,
          true,
          rnd() * 0.35,
        )
      }
      const mx = x + 0.375
      part(mx, 0.798, z + 0.21 * face, 0.075, 0.04, 0.109, dark, M.Plastic).profile = 'padded'
      tube(mx, 0.819, z + 0.19 * face, 0.021, 0.012, 0x666661, 'x')
      for (let j = 0; j < 8; j++)
        tube(
          mx + 0.024 * Math.sin(j * 0.74),
          0.79,
          z + (0.147 - j * 0.06) * face,
          0.004,
          0.067,
          dark,
        ).a = 0.28 * Math.cos(j * 0.74)
      if (rnd() < 0.53) {
        tube(x - dx, 0.843, z, 0.089, 0.124, 0xebdcb0, 'y', M.Plastic).profile = 'vessel'
        tube(x - dx, 0.899, z, 0.079, 0.003, 0x41261b, 'y')
      }
      for (const side of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const p = x + side * 0.96
          part(p, 0.128 + j * 0.236, z + face * 0.33, 0.309, 0.218, 0.014, 0x747572)
          part(p, 0.178 + j * 0.236, z + face * 0.348, 0.106, 0.021, 0.029, dark)
        }
    }
  }
  if (reserved) return
  if ((l === 0 || l === 2 || l === 7) && rnd() < 0.29) {
    const x = 2.1 + Math.floor(rnd() * 10) * 0.6,
      z = 4.5
    if (
      !r.lamps.some((a) => Math.abs(a.x - x) < 1 && Math.abs(a.z - z) < 0.66) &&
      !r.solids.some((b) => Math.abs(b.x - x) < b.w / 2 + 0.4 && Math.abs(b.z - z) < b.d / 2 + 0.4)
    ) {
      part(x, h - 0.012, z, 0.59, 0.019, 0.592, dark)
      part(x, h - 0.059, z, 0.573, 0.018, 0.578, 0xbdb79a, M.Ceiling).pitch = 0.151
      tube(x + 0.275, h - 0.062, z + 0.24, 0.008, 0.125, dark, 'y')
    }
  }
  const wall = r.solids.find((b) => b.z === 0 && b.w > 1.4 && b.x < 4.75)
  if (!wall || r.boxes.some((b) => b.color === 0xaa865b)) return
  const x = wall.x
  if (l === 0 || l === 2 || l === 7 || l === 9) {
    const sx = wall.x + wall.w * 0.5 - 0.19
    part(sx, 1.13, 0.113, 0.086, 0.135, 0.018, 0x897b5e)
    part(sx, 1.13, 0.124, 0.081, 0.13, 0.01, 0xe8dbb4, M.Plastic)
    part(sx, 1.13, 0.138, 0.018, 0.042, 0.026, 0xe1c899, M.Plastic).pitch = 0.24
    for (const s of [-1, 1]) tube(sx, 1.13 + s * 0.049, 0.13, 0.007, 0.004, 0x797368)
  }
  if (l === 1 && rnd() < 0.29) {
    for (const s of [-1, 1]) {
      const a = x + s * 0.263
      tube(a, 0.612, 0.388, 0.046, 1.268, steel, 'y')
      tube(a, 1.386, 0.166, 0.044, 0.133, steel)
      tube(a, 1.386, 0.122, 0.122, 0.032, steel)
      for (let j = 0; j < 8; j++) {
        const angle = ((j + 0.5) * Math.PI) / 16
        tube(
          a,
          1.227 + Math.cos(angle) * 0.159,
          0.229 + Math.sin(angle) * 0.159,
          0.046,
          0.036,
          steel,
        ).pitch = angle
      }
      tube(a, 0.254, 0.229, 0.036, 0.312, steel)
    }
    for (let j = 0; j < 4; j++) {
      part(x, 0.134 + 0.28 * j, 0.39, 0.497, 0.036, 0.119, steel)
      for (const dz of [-0.028, 0, 0.028])
        part(x, 0.155 + 0.28 * j, 0.39 + dz, 0.42, 0.008, 0.012, dark)
    }
    r.solids.push({ x, z: 0.27, w: 0.575, d: 0.353, h: 1.41, a: 0 })
  }
  if (l === 3) {
    for (const dx of [-0.46, 0.46]) {
      tube(x + dx, 0.493, 0.31, 0.147, 0.98, 0xf3af21, 'y')
      tube(x + dx, 0.032, 0.31, 0.224, 0.057, dark, 'y')
      for (const y of [0.62, 0.804]) tube(x + dx, y, 0.31, 0.152, 0.092, 0x343533, 'y')
      tube(x + dx, 0.979, 0.31, 0.147, 0.044, 0xd9921f, 'y').profile = 'dial'
      for (let i = 0; i < 5; i++)
        tube(
          x + dx + 0.092 * Math.sin(i * 1.2566),
          0.064,
          0.31 + 0.092 * Math.cos(i * 1.2566),
          0.021,
          0.013,
          steel,
          'y',
        )
      for (const y of [0.571, 0.853]) tube(x + dx, y, 0.31, 0.153, 0.008, 0xecc672, 'y')
      r.solids.push({ x: x + dx, z: 0.31, w: 0.184, d: 0.184, h: 1, a: 0 })
    }
    if (rnd() < 0.45) {
      const start = r.boxes.length
      part(x, 0.028, 0.36, 0.376, 0.054, 0.38, dark, M.Plastic, true)
      tube(x, 0.357, 0.36, 0.281, 0.61, 0xe6570f, 'y', M.Plastic).profile = 'cone'
      tube(x, 0.37, 0.36, 0.19, 0.109, 0xffedd6, 'y', M.Plastic).profile = 'stripe'
      for (const dx of [-0.153, 0.153])
        for (const dz of [-0.151, 0.151])
          tube(x + dx, 0.056, 0.36 + dz, 0.025, 0.003, 0x171817, 'y')
      tube(x, 0.059, 0.36, 0.294, 0.011, 0xb73810, 'y')
      loose(r, start, 'cone', x, 0.001, 0.36)
    }
  }
  if ((l === 0 || l === 7 || l === 9) && rnd() < 0.076) {
    const start = r.boxes.length
    if (rnd() < 0.52) {
      part(x, 0.171, 0.368, 0.514, 0.342, 0.418, 0xb69563, M.Wood, true)
      for (const side of [-1, 1]) {
        part(x + side * 0.129, 0.342, 0.368, 0.256, 0.005, 0.414, 0xae8b58, M.Wood)
        part(x + side * 0.242, 0.16, 0.579, 0.004, 0.301, 0.002, 0x83643b, M.Wood)
        part(x + side * 0.258, 0.224, 0.368, 0.003, 0.029, 0.099, 0x55422b).profile = 'cap'
      }
      for (let j = 0; j < 16; j++)
        part(x + 0.093 + j * 0.005, 0.16, 0.5825, j % 3 ? 0.002 : 0.004, 0.047, 0.001, 0x433826)
      part(x + 0.139, 0.128, 0.5825, 0.101, 0.003, 0.001, 0x705532)
      part(x, 0.346, 0.368, 0.074, 0.005, 0.419, 0xd3b47c, M.Plastic)
      part(x, 0.279, 0.58, 0.074, 0.136, 0.006, 0xcda874, M.Plastic)
      part(x + 0.139, 0.155, 0.58, 0.129, 0.092, 0.004, 0xe6dabb, M.Plastic)
      loose(r, start, 'carton', x, 0, 0.368)
    } else {
      tube(x, 0.18, 0.37, 0.35, 0.36, 0x716b55, 'y').profile = 'vessel'
      tube(x, 0.242, 0.37, 0.313, 0.004, 0x292923, 'y')
      for (const side of [-1, 1]) tube(x, 0.314, 0.37 + side * 0.169, 0.033, 0.039, steel)
      for (const y of [0.04, 0.055, 0.287, 0.301])
        tube(x, y, 0.37, 0.35 * (0.74 + (0.196 * y) / 0.36) + 0.007, 0.008, 0x5b5443, 'y').profile =
          'rim'
      for (let i = 0; i < 32; i++) {
        const a = ((i + 0.5) * Math.PI) / 32
        tube(
          x,
          0.314 + 0.188 * Math.sin(a),
          0.37 + 0.188 * Math.cos(a),
          i >= 13 && i < 19 ? 0.021 : 0.009,
          0.019,
          i >= 13 && i < 19 ? dark : steel,
        ).pitch = Math.PI / 2 - a
      }
      loose(r, start, 'bucket', x, 0, 0.37)
      r.solids.push({
        mobile: r.boxes[start].mobile,
        x,
        z: 0.37,
        w: 0.329,
        d: 0.329,
        h: 0.36,
        a: 0,
      })
    }
  }
}
