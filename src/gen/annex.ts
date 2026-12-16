import { housing } from './ceiling'
import { pressureGauge } from './services'
import { bellCart } from './furniture'
import { builder } from './build'
import { M, hash, random, type Room } from './types'

// Larger breaks between the long runs of equipment, cubicles and hotel doors.
export function annex(r: Room, seed: number) {
  const { level, h } = r
  if (!level || level === 2 || level === 7 || (!r.x && !r.z)) return false
  const code = hash(seed ^ (level * 761), r.x, r.z)
  if (code % 10 > 3) return false
  const rng = random(code),
    side = code & 64 ? 1 : -1
  const { part, glow, tube } = builder(r)
  const iron = 0x414645,
    amber = 0xe3ae48,
    bone = 0xe2d9bb
  const x = 6 + side * 2.91,
    opposite = 12 - x
  const light = (x: number, z: number, y: number, power: number, c: number) => {
    housing(r, x, z, Math.min(h, y + 0.092), y - 0.016, 1.23, 0.203)
    glow(x, y, z, 1.23, 0.032, 0.203, power, c)
  }
  if (level === 1) {
    // A tiled bath with deep lintels between glazed piers.
    for (const z of [3.18, 8.82]) {
      for (const x of [2.33, 4.11, 7.89, 9.67]) {
        part(x, h / 2, z, 0.623, h, 0.728, 0xe5f7f3, M.Tile, true, false)
        for (const y of [0.18, h - 0.43]) part(x, y, z, 0.644, 0.158, 0.749, 0x368ca2, M.Tile)
      }
      part(6, h - 0.19, z, 8.61, 0.38, 0.715, 0xdcece7, M.Tile, false, false)
    }
    for (const x of [1.3, 10.7]) {
      part(x, h - 0.077, 6, 0.288, 0.147, 8.7, 0xcdd9d1)
      glow(x, h - 0.17, 6, 0.225, 0.039, 8.49, 2.9, 0xbafaff)
    }
    light(6, 6, h - 0.09, 1.6, 0xd8edff)
  } else if (level === 3) {
    // Charging islands and the painted remains of a closed lane.
    for (const u of [x, opposite]) {
      const z = u === x ? 4.02 : 7.98
      part(u, 0.124, z, 1.47, 0.248, 4.97, 0xa8a797, M.Concrete, true, false)
      part(u, h / 2, z, 0.648, h, 0.655, 0x888786, M.Concrete, false, false)
      part(u, 0.91, z, 0.658, 0.25, 0.67, amber, M.Plastic)
      // Keep the cable above the plinth and face both units into the aisle.
      const inward = Math.sign(6 - u)
      part(
        u + inward * 0.324,
        1.623,
        z,
        0.477,
        0.754,
        0.35,
        bone,
        M.Metal,
        false,
        true,
        (inward * Math.PI) / 2,
      ).profile = 'charger'
      const height = 1.165 - 0.248
      for (const end of [-1, 1])
        part(u, 0.248 + height / 2, z + end * 2, 0.224, height, 0.224, amber).profile = 'bollard'
      for (let j = -3; j <= 3; j++)
        part(
          u + Math.sign(u - 6) * 1.41,
          0.005,
          z + j * 0.62,
          1.23,
          0.009,
          0.095,
          amber,
          M.Concrete,
          false,
          true,
          0.49,
        )
      part(6, h - 0.138, z, 11.84, 0.275, 0.53, 0x9d998b, M.Concrete, false, false)
      light(6, z, h - 0.359, 1.71, 0xf6d38c)
    }
  } else if (level === 4) {
    for (const u of [x, opposite]) {
      if (u === opposite && rng() < 0.5) continue
      r.solids.push({ x: u, z: 6, w: 1.6, d: 8.35, h: 5.47, a: 0 })
      for (const s of [-1, 1]) {
        for (let j = 0; j < 5; j++)
          part(u + s * 0.74, 2.73, 1.9 + j * 2.05, 0.094, 5.46, 0.115, 0x3f6365)
        for (let j = 0; j < 4; j++)
          part(u + s * 0.74, 0.26 + j * 1.52, 6, 0.085, 0.141, 8.28, 0xd26b32)
      }
      for (let i = 0; i < 4; i++) {
        part(u, 0.28 + i * 1.52, 6, 1.48, 0.08, 8.275, iron)
        for (let j = 0; j < 4; j++)
          if (rng() > 0.38) {
            const z = 2.935 + j * 2.05
            part(u, 0.766 + i * 1.52, z, 1.34, 0.896, 1.662, 0xb59369, M.Wood, false, false)
            part(u, 1.22 + i * 1.52, z, 1.36, 0.017, 0.091, bone)
          }
      }
    }
    for (const z of [2.68, 9.32]) {
      part(6, h - 0.21, z, 11.88, 0.416, 0.248, iron)
      for (const v of [-0.52, 0.52]) tube(6 + v, h - 1.26, z, 0.029, 1.74, iron, 'y')
      light(6, z, h - 2.18, 5.6, 0xffd7a4)
    }
  } else if (level === 5 || level === 6) {
    // A maintenance hall with alternating tank and transformer islands.
    for (const [u, z] of [
      [x, 3.2],
      [opposite, 8.6],
    ]) {
      part(u, 0.124, z, 3.24, 0.248, 2.87, 0x76746e, M.Concrete, true, false)
      for (const d of [-0.714, 0.714]) {
        if (level === 5) {
          tube(u + d, 1.204, z, 1.306, 1.91, 0x905742, 'y', M.Rust)
          for (const y of [0.384, 1.3, 2.084]) tube(u + d, y, z, 1.337, 0.085, iron, 'y')
          tube(u + d, (h + 2.1) / 2, z, 0.191, h - 2.1, iron, 'y')
          const reading = ((code >>> (d > 0 ? 12 : 4)) & 255) / 255
          pressureGauge(r, u + d, 1.41, z + 0.643, 0.274, (reading - 0.5) * 3.9)
        } else {
          const base = 0.248,
            lid = base + 1.67
          part(u + d, base + 1.67 / 2, z, 1.33, 1.67, 2.11, 0x586864).profile = 'transformer'
          for (const dz of [-0.54, 0, 0.54]) {
            part(u + d, lid + 0.444 / 2, z + dz, 0.218, 0.444, 0.218, 0x684936).profile = 'bushing'
            const start = lid + 0.431
            tube(u + d, (h + start) / 2, z + dz, 0.06, h - start, iron, 'y')
          }
        }
      }
      for (const s of [-1, 1]) {
        tube(u + s * 1.52, 0.707, z + 1.32, 0.062, 0.97, amber, 'y')
        tube(u, 0.91 + s * 0.267, z + 1.32, 0.047, 3.12, amber, 'x')
      }
      light(6, z, h - 0.092, 1.25, level === 5 ? 0xffc679 : 0xbad3ce)
    }
  } else if (level === 8) {
    // Face the guest aisle. Keep the counter collision inside the overhanging lip.
    const yaw = (-side * Math.PI) / 2
    r.solids.push({ x, z: 6, w: 1.13, h: 1.078, d: 5.88, a: 0 })
    part(x, 0.584, 6, 6.02, 1.168, 1.256, 0x673721, M.Wood, false, true, yaw).profile = 'hotelDesk'
    part(x - side * 0.37, 1.1655 + 0.135 / 2, 6, 0.186, 0.135, 0.186, amber).profile = 'serviceBell'
    bellCart(r, opposite, 5.8 + (code % 7) * 0.076, side, code)
    const u = x + side * 1.47
    part(u, h / 2, 6, 0.218, h, 6.29, 0x5b3321, M.Wood, true, false)
    for (let i = -5; i <= 5; i++)
      for (let j = 0; j < 3; j++) {
        const z = 6 + i * 0.47,
          y = 1.39 + j * 0.34
        part(u - side * 0.127, y, z, 0.061, 0.291, 0.423, 0x986640)
        part(u - side * 0.161, y + 0.093, z, 0.009, 0.062, 0.151, iron)
        part(u - side * 0.167, y + 0.093, z, 0.007, 0.046, 0.136, 0xc9b38c, M.Plastic)
        tube(u - side * 0.185, y + 0.028, z, 0.017, 0.058, amber, 'x')
        if (rng() < 0.74) {
          const ring = tube(u - side * 0.204, y + 0.007, z, 0.06, 0.006, amber, 'x')
          ring.profile = 'rim'
          part(u - side * 0.204, y - 0.062, z, 0.014, 0.092, 0.055, 0x79352a, M.Plastic).profile =
            'padded'
          tube(u - side * 0.204, y - 0.057, z, 0.018, 0.016, amber, 'x')
          part(u - side * 0.204, y - 0.058, z + 0.036, 0.009, 0.101, 0.009, amber)
          part(u - side * 0.204, y - 0.097, z + 0.044, 0.009, 0.023, 0.021, amber)
        }
      }
    for (const row of [1.22, 1.56, 1.9, 2.24])
      part(u - side * 0.151, row, 6, 0.118, 0.03, 5.36, 0x532d1e, M.Wood)
    for (const z of [2.79, 9.21]) {
      part(opposite, h / 2, z, 0.68, h, 0.68, bone, M.Plastic, true, false)
      for (const y of [0.225, h - 0.228])
        part(opposite, y, z, 0.794, 0.415, 0.794, 0x724b2c, M.Wood)
    }
    for (const z of [4.08, 7.92]) {
      tube(6, h - 0.332, z, 0.035, 0.667, amber, 'y')
      tube(6, h - 0.698, z, 0.795, 0.109, amber, 'y')
      glow(6, h - 0.818, z, 0.55, 0.164, 0.55, 2.15, 0xffb85a)
    }
  } else if (level === 9) {
    for (let j = 0; j < 4; j++) {
      const u = j % 2 ? x : opposite
      part(
        u,
        h / 2,
        2.47 + j * 2.29,
        3.7,
        h,
        0.235,
        0x898377,
        M.Concrete,
        true,
        false,
        (rng() - 0.5) * 0.42,
      )
    }
  } else if (level === 10) {
    // A gap in the street wall, with an empty bus shelter.
    part(x, 0.069, 6, 2.63, 0.138, 7.82, 0xaaa59d, M.Concrete)
    part(x, 2.724, 6, 2.385, 0.184, 6.16, iron)
    part(x + side * 1.06, 1.392, 6, 0.148, 2.56, 5.96, 0x637881, M.Glazing, true, false)
    for (const z of [3.21, 4.6, 6, 7.4, 8.79])
      part(x + side * 0.953, 1.38, z, 0.1, 2.6, 0.119, iron)
    part(x, 0.582, 6, 0.62, 0.106, 3.78, iron, M.Metal, true)
    for (const z of [4.59, 7.41]) {
      part(x, 0.331, z, 0.27, 0.479, 0.241, iron)
      glow(x, 2.618, z, 0.29, 0.041, 1.49, 1.38, 0xedefdf)
    }
    for (let j = 0; j < 5; j++)
      part(opposite, 0.476, 2.34 + j * 1.82, 0.623, 0.952, 0.628, 0x848078, M.Concrete, true, false)
    for (let j = 0; j < 3; j++) part(6, 0.008, 1 + j * 4, 0.079, 0.012, 1.74, bone, M.Asphalt)
  }
  return true
}
