import {
  handTruck,
  floorLamp,
  intercom,
  birthday,
  checkout,
  trolley,
  cooler,
  valve,
} from './fixtures'
import { parcel } from './loose'
import { playground } from './playground'
import { builder } from './build'
import { hash, M, random, type Room } from './types'

// Inward opening leaves stay on the jamb. Every component uses the same
// local frame as the collision slab, including the hardware on the far face.
export function ajar(r: Room, west: boolean, edge: number, code: number) {
  const { part } = builder(r)
  const a = (west ? 0 : -Math.PI / 2) + (west ? -1 : 1) * (0.047 + (code % 8) * 0.012)
  const c = Math.cos(a),
    s = Math.sin(a)
  const x = west ? 0.128 : edge + 0.044,
    z = west ? edge + 0.044 : 0.128
  function piece(
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    color: number,
    m = M.Wood,
    solid = false,
  ) {
    return part(x + c * u + s * v, y, z - s * u + c * v, w, h, d, color, m, solid, !solid, a)
  }
  const wood = r.level === 2 ? 0x89715d : code & 4 ? 0x855235 : 0x9b7950
  const brass = 0xb3985d
  piece(0.567, 1.038, 0, 1.133, 2.037, 0.048, wood, M.Wood, true)
  for (const y of [0.246, 1.038, 1.846]) {
    const pin = piece(0, y, 0, 0.026, 0.026, 0.126, brass, M.Metal)
    pin.round = true
    pin.pitch = Math.PI / 2
  }
  for (const sign of [-1, 1]) {
    for (const [y, h] of [
      [0.505, 0.64],
      [1.47, 0.87],
    ]) {
      piece(0.567, y, 0.025 * sign, 0.854, h, 0.005, 0x563724)
      piece(0.567, y, 0.029 * sign, 0.805, h - 0.05, 0.008, wood)
      for (const side of [-1, 1]) {
        piece(0.567 + side * 0.438, y, 0.033 * sign, 0.029, h + 0.049, 0.018, wood)
        piece(0.567, y + side * (h / 2 + 0.012), 0.033 * sign, 0.85, 0.028, 0.018, wood)
      }
    }
    piece(1.042, 0.94, 0.032 * sign, 0.075, 0.214, 0.014, brass, M.Metal)
    piece(1.042, 0.967, 0.061 * sign, 0.041, 0.041, 0.059, 0x675133, M.Metal).round = true
    piece(1.042, 0.967, 0.103 * sign, 0.069, 0.069, 0.058, brass, M.Metal).sphere = true
    piece(1.042, 0.883, 0.041 * sign, 0.008, 0.025, 0.006, 0x28201a, M.Metal)
  }
  piece(1.135, 0.955, 0, 0.007, 0.154, 0.035, brass, M.Metal)
  piece(1.148, 0.966, 0, 0.023, 0.021, 0.019, brass, M.Metal)
}

export function graffiti(r: Room, seed: number) {
  if ((!r.x && !r.z) || ![0, 2, 3, 4, 5, 6, 7, 8, 9].includes(r.level!)) return
  const n = hash(seed ^ 0xb1e3 ^ (r.level! * 533), r.x, r.z)
  if (n % 100 >= 17 && r.scene !== 'storage') return
  const walls = r.boxes.filter(
    (b) =>
      !b.detail &&
      !b.arch &&
      !b.print &&
      b.h >= 2.24 &&
      b.y - b.h / 2 < 0.05 &&
      Math.min(b.w, b.d) < 0.48 &&
      Math.max(b.w, b.d) > 2 &&
      ![M.Glazing, M.Ice].includes(b.m) &&
      // Avoid the occasional blind door mounted on the north wall.
      !(b.z === 0 && r.boxes.some((o) => o.hinge !== undefined && Math.abs(o.x - b.x) < b.w / 2)),
  )
  if (!walls.length) return
  const wall = walls[(n >>> 9) % walls.length]
  const layer = r.scene === 'storage' ? 6 : 2 + ((n >>> 16) % 7)
  const width = Math.min(
    Math.max(wall.w, wall.d) - 0.2,
    layer === 6 ? 1.36 : 1.68 + (n % 21) * 0.036,
  )
  wall.print = { layer, width, y: 1.38 + ((n >>> 13) % 25) * 0.011 }
}

export function roomSet(n: number, level: Room['level']): Room['scene'] {
  if (n % 100 >= 19) return
  const pick = n >>> 11
  switch (level) {
    case 4:
      return 'tunnel'
    case 0:
      return pick % 7 === 2 ? 'play' : (['party', 'storage', 'lounge', 'market'] as const)[pick % 4]
    case 2:
    case 7:
      return (['market', 'waiting', 'storage', 'lounge'] as const)[pick % 4]
    case 5:
    case 6:
      return 'plant'
  }
}
export const setCode = (seed: number, level: number, x: number, z: number) =>
  hash(seed ^ 0x18ae ^ (level * 75), x, z)

export function remnants(r: Room, seed: number) {
  if ((!r.x && !r.z) || r.storey) return false
  const { x, z, h, level } = r
  const n = setCode(seed, level!, x, z)
  const set = roomSet(n, level)
  if (!set) return false
  r.scene = set
  const { part, tube, glow } = builder(r),
    rng = random(n)
  const iron = 0x343733,
    ivory = 0xe5ddc6
  const wall = (x: number, z: number, w: number, d: number, color: number, m: M) => {
    part(x, h / 2, z, w, h, d, color, m, true, false)
    part(x, 0.066, z, w + 0.021, 0.132, d + 0.021, iron)
  }
  const strip = (x: number, z: number, length: number, tone: number, power: number) => {
    part(x, h - 0.052, z, length + 0.09, 0.104, 0.285, 0x666255)
    glow(x, h - 0.125, z, length, 0.041, 0.236, power, tone, rng() < 0.15 ? rng() * 5 : 0)
    part(x, h - 0.146, z, length, 0.008, 0.021, 0xb1a989)
  }
  const seat = (x: number, z: number, width: number, color: number) => {
    part(x, 0.24, z, width, 0.354, 0.83, 0x48342a, M.Wood, true)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const u = x + s * (width / 2 - 0.113),
          v = z + t * 0.321
        tube(u, 0.043, v, 0.097, 0.086, 0x412f22, 'y', M.Wood)
        tube(u, 0.012, v, 0.103, 0.024, iron, 'y')
      }
    part(x, 0.63, z - 0.307, width, 0.565, 0.24, color, M.Fabric).profile = 'padded'
    for (const side of [-1, 1])
      part(x + side * (width / 2 - 0.091), 0.435, z, 0.192, 0.39, 0.83, color, M.Fabric).profile =
        'padded'
    const count = Math.round((width - 0.35) / 0.595)
    for (let i = 0; i < count; i++) {
      const w = (width - 0.352) / count,
        u = x + w * (i + 0.5 - count / 2)
      part(u, 0.393, z + 0.073, w - 0.005, 0.146, 0.68, color, M.Fabric).profile = 'padded'
      const back = part(u, 0.66, z - 0.154, w - 0.002, 0.481, 0.201, color, M.Fabric)
      back.profile = 'padded'
      back.pitch = -0.107
      for (const side of [-1, 1])
        part(
          u + side * w * 0.245,
          0.705,
          z - 0.055,
          0.025,
          0.025,
          0.021,
          0x40342b,
          M.Fabric,
        ).sphere = true
    }
  }
  if (r.scene === 'tunnel') {
    // The thick vaulted soffit uses the same continuous arc as door reveals.
    r.boxes[0].m = M.Asphalt
    r.boxes[0].color = 0x47433b
    intercom(r, 4.78 + rng() * 2.43)
    const top = 2.19
    part(6, (h + top) / 2, 6, 8, h - top, 7.98, 0xab8f66, M.Concrete, false, false).arch = 3.36
    for (const sign of [-1, 1]) {
      const x = 6 + sign * 4.18
      wall(x, 6, 0.36, 8, 0xc2a57a, M.Concrete)
      part(6 + sign * 3.63, 0.077, 6, 0.74, 0.154, 8, 0x827b70, M.Concrete)
      part(6 + sign * 3.04, 0.006, 6, 0.108, 0.012, 8, ivory, M.Plastic)
      for (const z of [3.2, 6, 8.8]) {
        const u = 6 + sign * 3.66
        part(u, 3.29, z, 0.249, 0.115, 0.565, iron)
        glow(u, 3.215, z, 0.196, 0.042, 0.49, 3.96, 0xffbc64)
        for (const side of [-1, 1]) tube(u, 3.571, z + side * 0.2, 0.024, 0.57, iron, 'y')
      }
    }
    for (const z of [2.69, 4.89, 7.09, 9.29])
      part(6, 0.007, z, 0.105, 0.014, 1.25, ivory, M.Plastic)
    for (const z of [3, 8.97]) {
      part(6, 4.33, z, 5.98, 0.126, 0.161, iron)
      for (const s of [-1, 1]) tube(6 + s * 2.78, 4.675, z, 0.067, 0.702, iron, 'y')
      for (const x of [4.38, 7.62]) {
        part(x, 4.32, z, 0.61, 0.63, 0.207, 0x151210)
        // LED cross runs through the housing with a lit face on each side.
        for (let i = -5; i <= 5; i++)
          for (const j of i ? [-i, i] : [0]) {
            part(
              x + i * 0.041,
              4.32 + j * 0.044,
              z,
              0.04,
              0.042,
              0.218,
              0xff2912,
              M.Diffuser,
              false,
              false,
            ).power = 2.46
          }
      }
    }
    return true
  }
  const lampTone = r.scene === 'waiting' ? 0xb7d8f9 : r.scene === 'plant' ? 0xe4edb8 : 0xffefd0
  for (const x of [3, 9])
    for (const z of [3.7, 8.34])
      strip(
        r.scene === 'plant' ? (x === 3 ? 4.9 : 7.1) : x,
        r.scene === 'play' && z < 5 ? 4.97 : z,
        r.scene === 'market' ? 3.4 : 1.41,
        lampTone,
        (1.72 + rng() * 0.87) *
          (h / 3) ** 1.6 *
          (r.scene === 'party' ? 0.71 : r.scene === 'play' ? 0.51 : 1),
      )
  if (r.scene === 'play') {
    strip(6, 7.1, 1.32, lampTone, 1.18 * (h / 3) ** 1.6)
    playground(r, n)
  } else if (r.scene === 'party') {
    const blue = 0x293466
    for (const x of [3.42, 8.58]) wall(x, 1.94, 3.3, 0.17, blue, M.Plastic)
    for (const x of [1.84, 10.16]) wall(x, 5.336, 0.16, 6.62, blue, M.Plastic)
    r.boxes[0].color = 0xd0c7a8
    r.boxes[0].m = M.Tile
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        if ((i + j) % 2) continue
        part(
          2.37 + 0.66 * i,
          0.003,
          2.368 + 0.66 * j,
          0.658,
          0.006,
          0.658,
          i % 2 ? 0x963138 : 0x484782,
          M.Tile,
        )
      }
    for (const x of [3.64, 8.36]) {
      const z = x < 6 ? 5.31 : 7.82
      part(x, 0.731, z, 2.34, 0.067, 1.05, ivory, M.Plastic, true)
      for (const side of [-1, 1]) {
        for (const j of [-1, 1])
          tube(x + side * 0.92, 0.358, z + j * 0.381, 0.042, 0.716, iron, 'y')
        tube(x + side * 0.92, 0.28, z, 0.024, 0.779, iron)
        for (const j of [-1, 1])
          tube(x + side * 0.92, 0.032, z + j * 0.381, 0.056, 0.051, 0x241e19, 'y')
        for (let j = 0; j < 3; j++) {
          if (rng() < 0.19) continue
          const u = x + (j - 1) * 0.742,
            v = z + side * 0.302
          tube(u, 0.789, v, 0.251, 0.013, ivory, 'y', M.Plastic)
          const rim = tube(u, 0.799, v, 0.252, 0.018, j % 2 ? blue : 0x9d2836, 'y', M.Plastic)
          rim.profile = 'rim'
          tube(
            u + 0.176,
            0.842,
            v - side * 0.075,
            0.081,
            0.12,
            j % 2 ? 0x943128 : 0xccae6b,
            'y',
            M.Plastic,
          ).profile = 'vessel'
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3
            part(
              u + Math.cos(a) * 0.097,
              0.797,
              v + Math.sin(a) * 0.097,
              0.012,
              0.002,
              0.012,
              k % 2 ? blue : 0xab2723,
              M.Plastic,
            ).profile = 'bead'
          }
        }
      }
      part(x, 0.65, z, 2.36, 0.264, 1.063, 0xce9e31, M.Fabric).profile = 'cloth'
      if (x > 6) birthday(r, x, z, rng)
      else
        for (let j = 0; j < 6; j++)
          tube(x, 0.788 + j * 0.009, z, 0.239, 0.012, ivory, 'y', M.Plastic)
      // Tethered balloons, with the knot seated at the end of each thread.
      for (let i = 0; i < 3; i++) {
        const u = x + (x > 6 ? -0.62 : 0.62) - 0.386 + i * 0.386,
          v = z + (i % 2) * 0.14 - 0.07
        const y = Math.min(h - 0.411, 1.64 + rng() * 0.55)
        const len = y - 0.235 - 0.782
        tube(u, 0.782 + len / 2, v, 0.004, len, ivory, 'y')
        tube(u, 0.788, v, 0.055, 0.013, [0xa51c31, 0xd69b1d, 0x304b91][i], 'y', M.Plastic)
        part(u, 0.8, v, 0.024, 0.019, 0.024, ivory, M.Plastic).profile = 'bead'
        part(u, y - 0.235, v, 0.036, 0.036, 0.036, 0x881628, M.Plastic).sphere = true
        part(u, y, v, 0.377, 0.46, 0.377, [0xa51c31, 0xd69b1d, 0x304b91][i], M.Plastic).sphere =
          true
      }
    }
  } else if (r.scene === 'market') {
    r.boxes[0].color = 0xd8ccb4
    r.boxes[0].m = M.Tile
    for (const x of [2.085, 4.431, 7.569, 9.915]) {
      const long = 4.65 + rng() * 2.44
      const end = x === 4.431 ? 7.07 : x === 7.569 ? 8.426 : 6 + jitter() + long / 2
      const length = x === 4.431 || x === 7.569 ? end - 2.43 - jitter() * 0.7 : long,
        z = end - length / 2
      const paint = rng() < 0.5 ? 0xab9e80 : 0xc8bea0
      function jitter() {
        return (rng() - 0.5) * 0.86
      }
      r.solids.push({ x, z, w: 0.96, d: length, a: 0, h: 1.912, prop: true })
      part(x, 0.963, z, 0.089, 1.883, length, paint)
      part(x, 0.112, z, 0.87, 0.22, length, iron)
      for (let j = 0; j < 4; j++) {
        const v = z + length * (j / 3 - 0.5)
        part(x, 0.978, v, 0.118, 1.941, 0.079, 0x7c7968)
        for (let i = 0; i < 18; i++) part(x, 0.343 + i * 0.085, v, 0.122, 0.032, 0.018, iron)
      }
      for (let j = 0; j < 5; j++) {
        const y = 0.235 + j * 0.406
        part(x, y, z, 0.961, 0.038, length, paint)
        for (const side of [-1, 1]) {
          part(x + side * 0.479, y - 0.011, z, 0.023, 0.062, length, 0x706856)
          for (let i = 0; i < 5; i++) {
            if (rng() < 0.59) continue
            part(
              x + side * 0.493,
              y - 0.011,
              z + length * (rng() - 0.5) * 0.935,
              0.005,
              0.039,
              0.089,
              ivory,
            )
          }
        }
      }
    }
    checkout(r, 4.431, 8.263)
    trolley(r, 7.264, 9.338, (rng() - 0.5) * 0.7 - 0.39)
    for (const x of [3.25, 8.75]) {
      // Keep the hanging signs above the shelves even in the low rooms.
      const y = Math.min(h - 0.36, Math.max(2.24, h - 0.76)),
        z = 5.63
      const length = h - y - 0.28
      for (const dx of [-0.42, 0.42]) tube(x + dx, h - length / 2, z, 0.009, length, iron, 'y')
      const flag = part(x, y, z, 1.12, 0.59, 0.021, 0xffdf95, M.Plastic, false, false)
      flag.print = { layer: 9, width: 1.06, y }
      for (const j of [-1, 1]) part(x, y + j * 0.268, z, 1.12, 0.045, 0.027, 0x98271e)
    }
  } else if (r.scene === 'storage') {
    r.solids.push({
      x: 8.64,
      z: 6.08,
      w: 0.84,
      d: 1.29,
      a: 0,
      h: 1.97,
      shelter: 'locker',
      prop: true,
    })
    for (const [x, z, w] of [
      [3.16, 3.45, 1.6],
      [4.39, 5.31, 0.91],
      [3.25, 8.22, 1.018],
      [8.47, 3.12, 1.24],
    ]) {
      const height = 1.09 + rng() * 0.396
      const b = part(
        x,
        height * 0.5,
        z,
        w,
        height,
        0.968,
        0xd8cdb0,
        M.Fabric,
        true,
        true,
        (rng() - 0.5) * 0.568,
      )
      b.profile = 'shroud'
      b.prop = true
    }
    handTruck(r, 8.49 + rng() * 0.56, 8.78, rng() < 0.44 ? 1 : 2)
    wall(3.54, 2, 3.86, 0.18, 0xe1c571, M.Paper)
  } else if (r.scene === 'lounge' || r.scene === 'waiting') {
    const waiting = r.scene === 'waiting'
    if (waiting) cooler(r, 7.14, 5.044)
    else floorLamp(r, 2.012, 3.178, rng() < 0.5 ? 0xdbb370 : 0xcc8d48)
    const cloth = waiting ? 0x496063 : 0x815236
    for (const x of [3.53, 8.47]) {
      wall(x, 2.103, 3.91, 0.147, waiting ? 0xb2b6b6 : 0xd6b583, waiting ? M.Plastic : M.Brocade)
      if (waiting) {
        for (let j = -2; j <= 2; j++) {
          const u = x + j * 0.721
          part(u, 1.625, 2.21, 0.734, 1.49, 0.059, iron)
          part(u, 1.625, 2.246, 0.677, 1.407, 0.025, 0x7d999e, M.Glazing, false, false)
          part(u, 0.891, 2.272, 0.732, 0.069, 0.124, iron)
        }
      }
      if (!waiting && x > 6) {
        const b = part(x, 0.715, 3.31, 1.81, 1.43, 1.05, 0xdacfb2, M.Fabric, true, true, -0.22)
        b.profile = 'shroud'
        b.prop = true
        for (const [u, v, y] of [
          [x - 0.19, 6.32, 0.312],
          [x + 0.39, 6.356, 0.26],
          [x + 0.38, 6.34, 0.74],
        ]) {
          const h = y === 0.312 ? 0.624 : y === 0.26 ? 0.52 : 0.44
          const first = r.boxes.length
          part(u, y, v, 0.55, h, 0.569, 0xa57a48, M.Fabric, y < 0.4).prop = true
          part(u, y + h / 2, v, 0.078, 0.005, 0.57, 0xc4b48b, M.Plastic)
          part(u, y, v + 0.285, 0.078, h, 0.004, 0xc4b48b, M.Plastic)
          parcel(r, first)
        }
        continue
      }
      seat(x, 2.975, 2.421, cloth)
      if (waiting) {
        seat(x, 6.9, x < 6 ? 1.81 : 2.421, cloth)
        if (x < 6) {
          const u = x + 1.264
          tube(u, 0.204, 6.89, 0.084, 0.401, iron, 'y')
          tube(u, 0.036, 6.89, 0.429, 0.065, iron, 'y')
          tube(u, 0.424, 6.89, 0.609, 0.052, 0x895a34, 'y', M.Wood)
          r.solids.push({ x: u, z: 6.89, w: 0.595, d: 0.595, h: 0.447, a: 0 })
          for (let k = 0; k < 4; k++)
            part(
              u + 0.051 * rng(),
              0.453 + 0.005 * k,
              6.89,
              0.175,
              0.005,
              0.238,
              k === 3 ? 0x62928d : ivory,
              M.Plastic,
              false,
              true,
              rng() - 0.5,
            )
        }
      } else {
        const z = 6.347
        part(x, 0.277, z, 1.354, 0.554, 0.632, 0x51321e, M.Wood, true)
        part(x, 0.564, z, 1.407, 0.044, 0.674, 0x996236, M.Wood)
        for (const dx of [-0.312, 0.312]) {
          part(x + dx, 0.295, z + 0.326, 0.597, 0.415, 0.019, 0x704627, M.Wood)
          part(x + dx, 0.39, z + 0.362, 0.145, 0.029, 0.029, 0xc3a665)
          for (const s of [-1, 1]) tube(x + dx + s * 0.054, 0.39, z + 0.346, 0.018, 0.041, 0xc3a665)
        }
        part(x, 1.003, z, 0.995, 0.837, 0.62, 0x302820, M.Plastic, true)
        part(x - 0.072, 1.007, z + 0.295, 0.806, 0.692, 0.081, 0x875737, M.Wood).profile = 'padded'
        part(x - 0.072, 1.007, z + 0.321, 0.764, 0.657, 0.099, 0x182220, M.Plastic).profile = 'crt'
        for (const side of [-1, 1]) {
          const aerial = tube(x + side * 0.084, 1.576, z, 0.008, 0.352, 0xc7bda7)
          aerial.a = (side * Math.PI) / 2
          aerial.pitch = -1.076
        }
        part(x, 1.422, z, 0.218, 0.048, 0.122, iron).profile = 'padded'
        for (const dy of [-0.19, 0.105]) {
          tube(x + 0.391, 1.043 + dy, z + 0.338, 0.123, 0.066, iron).profile = 'dial'
        }
        for (let i = 0; i < 10; i++)
          part(x + 0.39, 1.258 + i * 0.012, z + 0.317, 0.137, 0.005, 0.01, 0x121212)
      }
    }
  } else {
    r.boxes[0].m = M.Tile
    r.boxes[0].color = 0xa7ac89
    for (const x of [2.1, 9.9]) {
      const sign = x < 6 ? 1 : -1
      wall(x, 6, 0.232, 8.12, 0x556642, M.Tile)
      if (sign > 0) valve(r, x + sign * 1.08, 6.05, h, 0.41 + rng() * 0.97)
      // The supply headers turn into the slab at both ends.
      for (let j = 0; j < 3; j++) {
        const u = x + sign * (0.36 + j * 0.36)
        const v = h - 0.186
        tube(u, v, 6, 0.276, 7.7, j === 1 ? 0x774329 : 0x938474, 'z', j === 1 ? M.Rust : M.Metal)
        for (const z of [2.217, 9.783]) {
          tube(u, v / 2, z, 0.27, v, 0x87725b, 'y')
          part(u, v, z, 0.276, 0.276, 0.276, 0x938474).sphere = true
          tube(u, 0.092, z, 0.335, 0.183, iron, 'y')
        }
        for (const z of [2.57, 4.62, 6.72, 9.43]) tube(u, v, z, 0.309, 0.089, iron)
      }
      for (const z of [4, 8]) {
        const u = x + sign * 1.73
        const b = part(u, h / 2, z, 0.551, 0.551, h, 0x887358, M.Rust)
        b.round = true
        b.pitch = Math.PI / 2
        r.solids.push({ x: u, z, w: 0.551, d: 0.551, h, a: 0 })
        for (const y of [0.135, h - 0.135]) tube(u, y, z, 0.637, 0.265, iron, 'y')
      }
      for (const z of [2.217, 9.783])
        r.solids.push({ x: x + sign * 0.69, z, w: 1.104, d: 0.285, h, a: 0 })
    }
  }
  return true
}
