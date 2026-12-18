import { loose } from './loose'
import { M, hash, random, type Room } from './types'
import { builder } from './build'

export function keys(r: Room, x: number, y: number, z: number, w: number, d: number, tone: number) {
  const caps = builder(r).part(x, y, z, w, 0.016, d, tone, M.Plastic)
  caps.profile = 'keyBank'
  return caps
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
        face = Math.cos(b.a)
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
      const mx = x + 0.344 * face
      part(
        mx,
        0.805,
        z + 0.215 * face,
        0.074,
        0.041,
        0.121,
        dark,
        M.Plastic,
        false,
        true,
        b.a,
      ).profile = 'mouse'
      part(x, 0.787, z - 0.141 * face, 1, 1, 1, dark, M.Plastic, false, true, b.a).profile = 'lead'
      if (rnd() < 0.53)
        part(x - dx, 0.844, z, 0.16, 0.122, 0.09, 0xebdcb0, M.Plastic, false, true, b.a).profile =
          'chinaMug'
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
    part(sx, 1.13, wall.z + wall.d / 2, 0.086, 0.135, 0.047, 0xe8dbb4, M.Plastic).profile =
      'wallSwitch'
  }
  if (l === 1 && rnd() < 0.29) {
    part(x, 0.7235, 0, 0.575, 1.447, 0.449, steel).profile = 'bathSteps'
    r.solids.push({ x, z: 0.27, w: 0.575, d: 0.353, h: 1.41, a: 0 })
  }
  if (l === 3) {
    // The local top is flush to the ceiling. Retain the guard posts and
    // the original floor clearance on all four garage ceiling heights.
    const rise = h - 1.22
    part(x, h - rise / 2, wall.z + wall.d / 2 + 0.037, 0.244, rise, 0.074, 0x77736e).profile =
      'junctionBox'
    for (const dx of [-0.46, 0.46]) {
      part(x + dx, 0.5, 0.31, 0.224, 1, 0.224, 0xf3af21).profile = 'bollard'
      r.solids.push({ x: x + dx, z: 0.31, w: 0.184, d: 0.184, h: 1, a: 0 })
    }
    if (rnd() < 0.45) {
      const start = r.boxes.length
      const cone = part(x, 0.332, 0.36, 0.376, 0.662, 0.38, 0xe6570f, M.Plastic)
      cone.profile = 'cone'
      loose(r, start, 'cone', x, 0.001, 0.36)
      // Reserve only the rubber foot until the physics body takes over.
      r.solids.push({ x, z: cone.z, w: cone.w, d: cone.d, h: 0.054, a: 0, mobile: cone.mobile })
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
      part(x, 0.2545, 0.37, 0.35, 0.509, 0.4, steel).profile = 'pail'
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
