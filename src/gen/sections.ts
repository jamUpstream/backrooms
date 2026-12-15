import { plantBed } from './garden'
import { overhead } from './services'
import { builder } from './build'
import { baths } from './baths'
import { M, random, hash, type Room } from './types'
import type { Sublevel } from './sublevels'

export function sectionRoom(r: Room, seed: number, area: Sublevel) {
  const k = area.key
  if (area.level === 1) return baths(r, seed, k)
  const { part, tube, glow } = builder(r),
    h = r.h
  const rng = random(hash(seed ^ 0xdb9, r.x, r.z))
  const ink = 0x292521,
    copper = 0x96512d,
    cream = 0xf2e3bf
  const block = (x: number, z: number, w: number, height: number, d: number, c: number, m: M) =>
    part(x, height / 2, z, w, height, d, c, m, true, false)
  const lamp = (x: number, z: number, y = h - 0.085, tone = 0xfff8e5, gain = 1.5) => {
    part(x, y + 0.033, z, 1.33, 0.068, 0.39, 0x54514c)
    glow(x, y - 0.011, z, 1.25, 0.031, 0.32, gain, tone)
  }
  if (k === 'mill' || k === 'electro') {
    const mill = k === 'mill'
    let left = 0,
      right = 12,
      front = 0,
      back = 12
    for (const s of [-1, 1]) {
      const x = 6 + s * (3.26 + rng() * 0.64),
        z = 5.4 + rng() * 1.3
      const top = mill ? 9 + rng() * 8 : 11 + rng() * 12
      const d = 5.2 + rng() * 2.55,
        w = 2.4 + rng() * 0.7
      const face = x - (s * w) / 2
      if (s < 0) left = face
      else right = face
      front = Math.max(front, z - d / 2 + 0.83)
      back = Math.min(back, z + d / 2 - 0.83)
      block(x, z, w, top, d, mill ? 0xab5c45 : 0x727776, mill ? M.Brick : M.Concrete)
      for (let y = 1; y < top - 2; y += 3.1) {
        part(face - s * 0.07, y, z, 0.21, 0.17, d + 0.13, mill ? 0xceb492 : 0x484849)
        for (const t of [-1, 0, 1]) {
          const a = z + d * t * 0.309
          part(
            face - s * 0.064,
            y + 1.15,
            a,
            0.13,
            1.85,
            1.35,
            mill ? 0x302b28 : 0x181f2b,
            M.Metal,
            false,
            false,
          )
          for (const v of [-1, 1])
            part(
              face - s * 0.14,
              y + 1.15,
              a + v * 0.306,
              0.03,
              1.57,
              0.55,
              mill ? 0x6f746e : 0x566276,
              M.Glazing,
            )
          part(face - s * 0.148, y + 1.18, a, 0.04, 0.074, 1.28, ink)
          if (!mill && rng() > 0.37)
            glow(face - s * 0.172, y + 1.21, a, 0.03, 0.062, 1.23, 0.42, 0xb2d8ff)
        }
      }
      for (const t of [-1, 1]) {
        const a = z + t * d * 0.486
        part(
          face - s * 0.115,
          top / 2,
          a,
          0.29,
          top,
          0.29,
          mill ? 0xa15845 : 0x454e55,
          mill ? M.Brick : M.Metal,
          false,
          false,
        )
        if (!mill) tube(face - s * 0.32, top / 2, a, 0.18, top, 0x798594, 'y')
      }
      if (mill) {
        const a = z + d / 2 - 0.6
        block(x, a, 1.13, top + 6, 1.13, 0x854b36, M.Brick)
        for (let i = 0; i < 4; i++) part(x, top + 5.8 - i * 1.13, a, 1.21, 0.15, 1.21, ink)
        lamp(face - s * 0.36, z, 3.07, 0xffbd77, 1.38)
        part(face - s * 0.3, 3.21, z, 0.87, 0.16, 2.42, 0x463e32)
      } else {
        for (let j = 0; j < 3; j++) {
          const a = z + 1.45 * (j - 1)
          block(face - s * 0.45, a, 0.89, 1.87, 1.1, 0x333841, M.Metal)
          for (let i = 0; i < 6; i++)
            part(face - s * 0.916, 1.65 - i * 0.13, a, 0.06, 0.06, 0.87, 0x171e21)
          glow(face - s * 0.909, 0.57, a, 0.04, 0.081, 0.58, 0.67, j === 1 ? 0xff492f : 0xbfe2ff)
        }
      }
    }
    if (!mill) {
      // Choose the service bridge inside the overlap of both tower footprints.
      const z = front + rng() * (back - front),
        middle = (left + right) / 2,
        span = right - left
      for (const face of [left, right]) part(face, 5.42, z, 0.42, 1.25, 0.95, 0x363940)
      for (const y of [5, 5.85])
        part(middle, y, z, span + 0.15, 0.25, 0.68, 0x3f474b, M.Metal, false, false)
      const panels = Math.ceil(span / 0.64)
      for (let i = 0; i < panels; i++) {
        const step = span / panels
        part(left + i * step, 5.425, z, 0.073, 0.81, 0.56, 0x4b5156)
        const strut = tube(
          left + (i + 0.5) * step,
          5.425,
          z,
          0.09,
          Math.hypot(step, 0.78),
          0x64696c,
          'x',
        )
        strut.pitch = (i % 2 ? 1 : -1) * Math.atan2(0.78, step)
      }
      part(6, 4.872, z, 1.5, 0.106, 0.49, 0x23292c)
      lamp(6, z, 4.789, 0xcde4ff, 2.1)
    }
    return
  }
  const stagger = 1.75 * (rng() - 0.5)
  for (const s of [-1, 1]) {
    const x = 6 + s * (2.71 + rng() * (k === 'snack' ? 0.54 : 0.85)),
      z = 6 + s * stagger
    const depth = 4.78 + rng() * 2.31 - ((r.x || r.z) && rng() < 0.31 && k !== 'snack' ? 2.17 : 0)
    if (k === 'ice') {
      const w = 0.42 + rng() * 1.12
      block(x, z, w, h, depth, 0xb1d4db, M.Ice)
      const f = x - (s * w) / 2
      // Keep the original layout stream untouched. Secondary drips and
      // fractured pieces draw from their own stream at each frozen wall.
      const ice = random(hash(seed ^ 0x1ce, r.x * 2 + s, r.z))
      const crust = (
        u: number,
        y: number,
        v: number,
        w: number,
        height: number,
        d: number,
        solid = false,
      ) => {
        const b = part(u, y, v, w, height, d, 0xbfeaff, M.Ice, solid)
        b.profile = 'bank'
        return b
      }
      for (let i = 0; i < 19; i++) {
        const a = z + (rng() - 0.5) * depth,
          length = 0.12 + rng() ** 2 * 1.35
        const size = 0.044 + rng() * 0.13
        const edge = f - s * (0.17 + ice() * 0.204)
        const lip = 0.078 + ice() * 0.147
        crust(edge, h - lip * 0.43, a, 0.48 + size, lip, 0.41 + ice() * 0.31).pitch = Math.PI
        for (let j = 0; j < 4; j++) {
          const breadth = j ? size * (0.23 + ice() * 0.56) : size * 1.23
          const l = j ? 0.196 + length * (0.18 + 0.66 * ice()) : length + 0.153
          const b = part(
            edge - s * (ice() - 0.5) * 0.208,
            h - l * 0.5,
            a + (j ? (ice() - 0.5) * 0.375 : 0),
            breadth,
            l,
            breadth,
            0xd2f5ff,
            M.Ice,
            false,
            true,
            ice() * 6.28,
          )
          b.profile = 'icicle'
        }
      }
      for (let i = 0; i < 7; i++) {
        const a = z + ((i - 3) * depth) / 7
        const width = 0.39 + rng() * 0.48,
          height = 0.14 + rng() ** 2 * 0.56
        crust(f - s * 0.17, height * 0.5, a, width, height, depth / 7 + 0.01, true)
        crust(f - s * 0.2, 0.056, a, width * 1.64, 0.159, depth / 5)
        for (let n = 0; n < 5; n++) {
          const tall = n === 0
          const u = tall ? 0.037 : 0.15 + ice() * width * 0.43
          const hh = tall ? height * (1.44 + ice()) : height * (0.32 + ice() * 0.58)
          const piece = crust(
            f - s * u,
            hh * 0.44,
            a + ((ice() - 0.5) * depth) / 7,
            0.14 + ice() * 0.33,
            hh,
            0.23 + ice() * 0.33,
          )
          piece.a = ice() * Math.PI
          piece.pitch = (ice() - 0.5) * 0.49
        }
      }
      lamp(6 + s * 1.2, z + s * 2, h - 0.1, 0xd6f6ff)
    } else if (k === 'park') {
      for (const a of [z - 2.87, z + 2.87]) {
        block(x, a, 0.8, h, 0.77, 0x969b9e, M.Concrete)
        part(x, 1, a, 0.815, 0.41, 0.784, 0x137ec3)
        for (const offset of [-0.26, 0.26]) part(x, 1 + offset, a, 0.819, 0.041, 0.789, cream)
      }
      for (let i = -2; i <= 2; i++)
        part(6 + s * 3.65, 0.006, 6 + i * 2.57, 4.42, 0.012, 0.113, 0xc4e9f3, M.Concrete)
      part(x, h - 0.147, 6, 0.81, 0.293, 11.98, 0x70757a, M.Concrete, false, false)
      overhead(r, x - s * 0.68, h - 0.2, 0.23, 0x2451a3)
      const a = z - s * 1.67
      block(x, a, 0.49, 1.08, 0.53, 0x444c55, M.Metal)
      // Barrier motor, stamped steel access cover, axle and rubber skirt.
      part(x, 0.049, a, 0.538, 0.098, 0.569, 0x22272c)
      part(x, 1.094, a, 0.506, 0.062, 0.544, 0x727d87)
      const face = x - s * 0.25
      part(face, 0.505, a, 0.019, 0.77, 0.431, 0x1a2327)
      part(face - s * 0.009, 0.505, a, 0.021, 0.745, 0.408, 0x768493)
      part(face - s * 0.026, 0.695, a, 0.022, 0.118, 0.267, 0x20242a)
      part(face - s * 0.042, 0.695, a, 0.011, 0.016, 0.18, 0x090b0b)
      tube(face - s * 0.019, 0.56, a + 0.109, 0.047, 0.034, 0xb9b6af, 'x')
      for (let i = 0; i < 6; i++)
        part(face - s * 0.022, 0.225 + i * 0.034, a, 0.021, 0.015, 0.232, 0x30353a)
      for (const t of [-1, 1]) {
        part(x, 1.01, a + t * 0.27, 0.41, 0.08, 0.03, 0xe29538)
        tube(x, 0.83, a + t * 0.273, 0.213, 0.054, 0x222932)
        tube(x, 0.83, a + t * 0.309, 0.172, 0.043, 0x727979)
        tube(x, 0.83, a + t * 0.335, 0.069, 0.034, 0x2e3439)
        for (let i = 0; i < 4; i++)
          tube(
            x + 0.065 * Math.cos(i * 1.571),
            0.83 + 0.065 * Math.sin(i * 1.571),
            a + t * 0.334,
            0.016,
            0.018,
            cream,
          )
      }
      part(x + s * 0.897, 0.754, a, 1.322, 0.043, 0.054, 0x252a2c, M.Plastic)
      part(x + s * 1.555, 0.827, a, 0.057, 0.138, 0.128, 0x222628, M.Plastic)
      part(x + s * 0.79, 0.83, a, 1.54, 0.116, 0.099, cream, M.Metal, true)
      for (let i = 0; i < 4; i++)
        part(x + s * (0.37 + i * 0.34), 0.83, a, 0.155, 0.12, 0.107, 0xb8472e)
      lamp(x - s * 1.44, z, h - 0.12, s > 0 ? 0x75f9ff : 0x96aaff, 1.66)
    } else if (k === 'garden') {
      const a = x - s * 0.51
      block(x, z, 1.48, h, 1.46, 0x8b967b, M.Concrete)
      block(x, z, 1.93, 0.2, depth, 0x535736, M.Concrete)
      part(x, 0.208, z, 1.8, 0.029, depth - 0.12, 0x344320, M.Fabric)
      plantBed(r, x, z, depth, s, rng, hash(seed ^ 0x536, r.x * 2 + s, r.z))
      part(a - s * 1.32, h - 0.04, z, 1.61, 0.085, 5.09, 0x636657)
      glow(a - s * 1.32, h - 0.09, z, 1.54, 0.082, 5, 4, 0xfffbdc)
      part(x - s * 0.766, 1.15, z, 0.145, 0.163, 1.14, 0x333934)
      glow(x - s * 0.861, 1.15, z, 0.083, 0.105, 1.05, 0.78, 0xfafcc7)
    } else if (k === 'window') {
      const a = x - s * 0.21
      block(x, z, 0.4, h, depth, 0xe7ddca, M.Plastic)
      part(a, 1.59, z, 0.08, 1.65, depth - 0.43, 0x0c1013, M.Metal, false, false)
      for (let i = 0; i <= 5; i++)
        part(a - s * 0.073, 1.59, z + (i / 5 - 0.5) * (depth - 0.43), 0.088, 1.72, 0.06, 0x706f63)
      for (const y of [0.74, 2.45]) part(a - s * 0.1, y, z, 0.32, 0.09, depth - 0.18, 0xaaa390)
      const count = 4 + Math.floor(rng() * 19)
      for (let i = 0; i < count; i++) {
        const b = part(a - s * 0.128, 2.38 - i * 0.058, z, 0.044, 0.044, depth - 0.39, 0xa59978)
        b.a = i === count - 1 ? 0.043 : 0
      }
      lamp(6 + s * 1.24, z, h - 0.079, 0xffe4c4, 1.12)
    } else if (k === 'snack') {
      const a = x + s * 0.52
      block(a, z, 1.18, 1.03, depth, 0x39777b, M.Tile)
      part(a, 1.067, z, 1.37, 0.074, depth + 0.12, cream, M.Plastic, false, false)
      tube(a - s * 0.669, 1.066, z, 0.056, depth + 0.14, 0xc9baa2)
      tube(a - s * 0.66, 0.215, z, 0.047, depth, 0xb4a791)
      for (let j = -1; j <= 1; j++) {
        const pz = z + j * 1.55
        tube(a - s * 0.628, 0.215, pz, 0.044, 0.135, 0x887f74, 'x')
        part(a, 1.16, pz, 0.7, 0.11, 0.89, 0x454c4c)
        part(a, 1.218, pz, 0.58, 0.02, 0.77, 0x1a1b1a)
        const seat = x - s * 0.83
        // Bolted diner stools with vinyl piping and tubular back supports.
        tube(seat, 0.27, pz, 0.105, 0.54, 0x858886, 'y')
        r.solids.push({ x: seat, z: pz, w: 0.19, d: 0.19, a: 0, h: 0.54 })
        for (const [y, dia, thick, c] of [
          [0.025, 0.407, 0.05, ink],
          [0.061, 0.35, 0.038, 0x9d9b94],
          [0.135, 0.134, 0.126, 0x54585e],
          [0.507, 0.353, 0.04, ink],
          [0.542, 0.49, 0.045, 0x929597],
          [0.584, 0.502, 0.075, 0x254367],
          [0.619, 0.481, 0.011, 0x8aacca],
        ]) {
          tube(seat, y, pz, dia, thick, c, 'y', y > 0.55 ? M.Fabric : M.Metal)
        }
        part(seat, 0.626, pz, 0.472, 0.086, 0.472, 0x294f77, M.Fabric).sphere = true
        for (const t of [-1, 1]) {
          const side = pz + t * 0.147
          tube(seat - s * 0.204, 0.718, side, 0.027, 0.369, 0xb9b7a9, 'y')
          tube(seat - s * 0.154, 0.541, side, 0.031, 0.136, 0x8f9392, 'x')
          tube(seat - s * 0.253, 0.909, side, 0.028, 0.031, 0xa3a5ac, 'x')
        }
        part(seat - s * 0.216, 0.924, pz, 0.087, 0.228, 0.459, 0x254367, M.Fabric).profile =
          'padded'
        part(seat - s * 0.215, 0.925, pz, 0.09, 0.012, 0.456, 0x91afbf, M.Fabric)
        const cup = a - s * 0.5,
          cz = pz + 0.47
        tube(cup, 1.194, cz, 0.11, 0.18, cream, 'y', M.Plastic).profile = 'vessel'
        tube(cup, 1.267, cz, 0.093, 0.006, 0x34221a, 'y', M.Plastic)
        part(cup, 1.217, cz + 0.017, 0.012, 0.222, 0.012, 0xc59863, M.Wood).pitch = 0.24
      }
      part(
        a,
        h - 0.33,
        z,
        1.32,
        0.66,
        depth + 0.23,
        s > 0 ? 0xd15636 : 0x169a99,
        M.Plastic,
        false,
        false,
      )
      glow(a - s * 0.68, h - 0.437, z, 0.04, 0.09, depth, 1.26, 0xffbf85)
      lamp(x - s * 1.51, z, h - 0.126)
    } else {
      const library = k === 'library',
        records = k === 'records'
      const n = Math.floor(depth / (library ? 1.15 : records ? 0.89 : 0.52))
      const color = library ? 0x683619 : records ? 0x847b63 : s === 1 ? 0x4b635c : 0x887059
      const height = library ? h - 0.13 : records ? 1.66 : 1.94
      const stack = block(x, z, 0.82, height, depth, color, library ? M.Wood : M.Metal)
      if (k === 'locked') stack.shelter = 'locker'
      else
        for (const face of [-1, 1]) {
          const a = x + face * 0.433
          if (library) {
            const rows = 6,
              step = (height - 0.14) / rows
            for (let j = 0; j < rows; j++) {
              const y = 0.09 + j * step
              part(a, y, z, 0.21, 0.055, depth + 0.05, 0x8a512f, M.Wood)
              for (let i = 0; i < n * 6; i++) {
                if (rng() < 0.11) continue
                const d = depth / (n * 6)
                const size = step * (0.53 + rng() * 0.38)
                const b = part(
                  a + face * 0.034,
                  y + 0.03 + size / 2,
                  z - depth / 2 + (i + 0.5) * d,
                  0.13,
                  size,
                  d * 0.92,
                  [0x843125, 0x2a483b, 0x98723c, 0x3d2820, 0x6a532b][Math.floor(rng() * 5)],
                  M.Fabric,
                )
                if (i % 5 === 1)
                  part(b.x + face * 0.07, b.y + size * 0.26, b.z, 0.017, 0.02, d * 0.9, 0xdeba74)
              }
            }
            for (let i = 0; i <= n; i++)
              part(
                a + face * 0.07,
                height / 2,
                z + depth * (i / n - 0.5),
                0.15,
                height,
                0.049,
                0x452817,
                M.Wood,
              )
          } else {
            for (let i = 0; i < n; i++) {
              const d = depth / n,
                pz = z - depth / 2 + (i + 0.5) * d
              const rows = records ? 4 : 1
              for (let j = 0; j < rows; j++) {
                const y = 0.05 + ((j + 0.5) * (height - 0.1)) / rows
                part(a, y, pz, 0.059, (height - 0.1) / rows - 0.02, d - 0.028, color)
                part(a + face * 0.035, y + 0.065, pz, 0.02, 0.071, 0.164, cream)
                part(a + face * 0.06, y - 0.044, pz, 0.047, 0.029, 0.15, ink)
              }
              if (!records)
                for (let j = 0; j < 4; j++)
                  part(a + face * 0.034, 1.69 - 0.048 * j, pz, 0.018, 0.018, 0.267, ink)
            }
          }
        }
      if (!library)
        for (let i = 0; i < 3; i++) {
          const a = z + (rng() - 0.5) * (depth - 0.6)
          part(x, height + 0.179, a, 0.52, 0.358, 0.52, 0xb6986a, M.Wood)
          part(x, height + 0.363, a, 0.542, 0.021, 0.11, 0xd0b681)
        }
      if (library) {
        const a = 6 + s * 1.32
        tube(a, h - 0.345, z, 0.027, 0.68, copper, 'y')
        glow(a, h - 0.802, z, 0.41, 0.25, 0.41, 1.7, 0xffcf7d)
        for (const y of [h - 0.657, h - 0.95]) part(a, y, z, 0.51, 0.057, 0.51, copper)
      } else lamp(6 + s * 1.46, z + s * 1.17, h - 0.1, 0xd9fff2, 1.32)
    }
  }
}
