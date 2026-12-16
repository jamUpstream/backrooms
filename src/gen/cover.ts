import { hash, M, type Room } from './types'
import { builder } from './build'

import { bays, lockerBay, twoRows, placeBanks, ventHeight } from '../props/lockers/placement'
export { bays, lockerBay }
const digits = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f]
export function fitCover(r: Room, seed: number, extra = false) {
  const { part, tube } = builder(r)
  const n = hash(seed ^ 0x55439, r.x, r.z)
  // Keep paths, threshold tiles, established set pieces and the central runway clear.
  if (extra && !r.oddity && r.x && r.z && ![1, 10].includes(r.level!) && n % 10 < 3) {
    for (const x of [n & 16 ? 3 : 9, n & 16 ? 9 : 3]) {
      const z = 3 + (n % 601) * 0.01
      if (
        r.solids.some((b) => {
          const c = Math.cos(b.a),
            s = Math.sin(b.a)
          return (
            Math.hypot(
              Math.max(0, Math.abs((x - b.x) * c - (z - b.z) * s) - b.w / 2),
              Math.max(0, Math.abs((x - b.x) * s + (z - b.z) * c) - b.d / 2),
            ) < 1.85
          )
        })
      )
        continue
      if (n & 32) {
        r.solids.push({
          x,
          z,
          w: 0.84,
          d: 1.29,
          a: 0,
          h: 1.97,
          shelter: 'locker',
          prop: true,
        })
      } else {
        r.solids.push({
          x,
          z,
          w: 1.83,
          d: 0.91,
          a: 0,
          h: 0.78,
          shelter: 'desk',
          prop: true,
        })
        part(x, 0.746, z, 1.83, 0.068, 0.91, 0x936640, M.Wood)
        part(x, 0.723, z, 1.84, 0.023, 0.92, 0x473929, M.Plastic)
        for (const dx of [-0.79, 0.79])
          for (const dz of [-0.355, 0.355]) {
            tube(x + dx, 0.36, z + dz, 0.054, 0.71, 0x686663, 'y')
            tube(x + dx, 0.027, z + dz, 0.07, 0.054, 0x242322, 'y')
          }
      }
      break
    }
  }
  placeBanks(r, n, seed)
  modelCover(r, n)
}
export function modelCover(r: Room, n: number) {
  const { part } = builder(r)
  for (const b of r.solids) {
    if (!b.shelter) continue
    const c = Math.cos(b.a),
      s = Math.sin(b.a)
    const piece = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      m = M.Metal,
    ) => part(b.x + c * x + s * z, y, b.z - s * x + c * z, w, h, d, color, m, false, true, b.a)
    if (b.shelter === 'desk') {
      for (const sign of [-1, 1]) {
        piece(0, 0.656, sign * (b.d / 2 - 0.105), b.w - 0.21, 0.067, 0.032, 0x4b4234)
        piece(sign * (b.w / 2 - 0.105), 0.65, 0, 0.032, 0.09, b.d - 0.193, 0x403932)
        for (const side of [-1, 1]) {
          piece(
            side * (b.w / 2 - 0.16),
            0.655,
            sign * (b.d / 2 - 0.082),
            0.018,
            0.018,
            0.017,
            0xa09784,
          ).sphere = true
          piece(
            side * (b.w / 2 - 0.17),
            0.698,
            sign * (b.d / 2 - 0.15),
            0.17,
            0.014,
            0.11,
            0x726b61,
          )
        }
      }
      continue
    }
    const count = bays(b),
      H = b.h!,
      w = b.w,
      pitch = b.d / count
    const id = b.bank?.seed ?? n,
      double = twoRows(b),
      sides = double ? [-1, 1] : [1]
    const paint = [0x6b7275, 0x526481, 0x526c61, 0x90554b, 0x727348][id % 5]
    const rear = double ? 0 : -w / 2 + 0.009
    const iron = 0x333936,
      bright = 0xc6bca5,
      inside = 0x454e4b,
      seam = 0x1d2321
    piece(0, 0.047, 0, w - 0.046, 0.094, b.d - 0.035, iron)
    piece(0, 0.102, 0, w + 0.02, 0.022, b.d, paint)
    piece(0, H - 0.03, 0, w + 0.024, 0.06, b.d, paint)
    piece(0, H - 0.065, 0, w + 0.019, 0.01, b.d, iron)
    piece(rear, H / 2, 0, 0.018, H - 0.11, b.d, double ? inside : paint)
    piece(0, H - 0.12, 0, w - 0.025, 0.015, b.d, iron)
    for (let i = 0; i <= count; i++) {
      const z = i * pitch - b.d / 2
      piece(0, H / 2, z, w - 0.016, H - 0.092, 0.019, inside)
      for (const side of sides) {
        piece(side * (w / 2 - 0.009), H / 2, z, 0.028, H - 0.106, 0.039, iron)
        piece(side * (w / 2 + 0.007), H / 2, z, 0.008, H - 0.113, 0.028, paint)
      }
    }
    for (let i = 0; i < count; i++) {
      for (const sign of sides) {
        const { center, width, hingeX, hingeZ, wear, ajar } = lockerBay(b, i, sign)
        let baked = false
        const door = (
          x: number,
          y: number,
          z: number,
          depth: number,
          h: number,
          d: number,
          color: number,
        ) => {
          const dx = sign * (w / 2 + x) - hingeX,
            dz = center + z - hingeZ
          const leaf = piece(
            hingeX + dx * Math.cos(ajar) + dz * Math.sin(ajar),
            y + (wear % 5) * 0.0007,
            hingeZ + dz * Math.cos(ajar) - dx * Math.sin(ajar),
            depth,
            h,
            d,
            color,
          )
          if (baked) leaf.panel = 'proxy'
          leaf.a += ajar
          leaf.swing = {
            dx: c * hingeX + s * hingeZ + b.x - leaf.x,
            dz: -s * hingeX + c * hingeZ + b.z - leaf.z,
          }
          return leaf
        }
        const back = rear + sign * 0.03
        for (const side of [-1, 1]) {
          const z = center + side * width * 0.31
          piece(back, 1.44, z, 0.023, 0.083, 0.021, iron)
          piece(back + sign * 0.018, 1.408, z, 0.061, 0.012, 0.012, bright)
          piece(back + sign * 0.044, 1.421, z, 0.011, 0.031, 0.011, bright)
        }
        piece(rear + sign * 0.219, 0.129, center, 0.419, 0.012, width, inside)
        piece(rear + sign * 0.42, 0.14, center, 0.013, 0.03, width, iron)
        if (wear % 7 === 1)
          for (let j = 0; j < 4; j++)
            piece(
              rear + sign * 0.21,
              0.139 + j * 0.004,
              center,
              0.242,
              0.004,
              0.18,
              0xc2b691,
              M.Paper,
            ).a += 0.05 * j
        if (wear % 13 === 2) {
          piece(
            back + sign * 0.019,
            0.937,
            center,
            0.072,
            0.902,
            width * 0.66,
            0x34332e,
            M.Fabric,
          ).profile = 'bead'
          for (const side of [-1, 1])
            piece(
              back + sign * 0.038,
              1.064,
              center + side * 0.079,
              0.064,
              0.65,
              0.063,
              0x292a24,
              M.Fabric,
            ).profile = 'bead'
        }
        if (wear % 17 === 3) {
          piece(rear + sign * 0.216, 0.184, center, 0.249, 0.088, 0.103, 0x433124).profile = 'bead'
          piece(rear + sign * 0.216, 0.148, center, 0.248, 0.019, 0.103, 0x242224)
        }
        const face = paint - (wear % 4) * 0x040403
        const vent = width - 0.154
        baked = true
        door(0.009, 0.166, 0, 0.016, 0.097, width, face)
        const bottom = ventHeight - 0.151,
          top = ventHeight + 0.151
        door(0.009, (bottom + 0.516) / 2, 0, 0.016, bottom - 0.516, width, face).panel =
          sign === 1 ? 'lockerRight' : 'lockerLeft'
        for (const end of [-1, 1])
          door(0.009, 0.365, end * (width / 2 - 0.0385), 0.016, 0.302, 0.077, face)
        door(0.009, (H - 0.075 + top) / 2, 0, 0.016, H - 0.075 - top, width, face)
        for (const end of [-1, 1]) {
          door(0.009, ventHeight, end * (width / 2 - 0.0385), 0.016, 0.302, 0.077, face)
          door(-0.009, (H + 0.043) / 2, end * (width / 2 - 0.009), 0.021, H - 0.194, 0.014, iron)
          door(0.018, 0.759, end * (width / 2 - 0.043), 0.004, 1.145, 0.008, inside)
        }
        {
          // Recessed enamel grilles. Leave the slot at eye height open
          // and attach the folded frame and its fasteners to the moving leaf.
          for (const mid of [0.365, ventHeight]) {
            for (const side of [-1, 1]) {
              door(0.026, mid + 0.16 * side, 0, 0.022, 0.02, vent + 0.039, iron)
              door(0.027, mid, side * (vent / 2 + 0.01), 0.021, 0.307, 0.02, iron)
              door(0.037, mid + 0.174 * side, 0, 0.007, 0.008, vent + 0.052, face)
              for (const edge of [-1, 1])
                door(
                  0.039,
                  mid + 0.16 * side,
                  edge * (vent / 2 - 0.013),
                  0.006,
                  0.009,
                  0.009,
                  bright,
                ).profile = 'bead'
            }
            for (let j = 0; j < 8; j++) {
              const lip = door(
                0.009,
                mid + (j - 3.5) * 0.037,
                0,
                vent + 0.002,
                0.009,
                0.028,
                j % 3 ? 0x262732 : 0x3b3d46,
              )
              lip.a += (sign * Math.PI) / 2
              lip.pitch = 0.39
            }
          }
          baked = false
          for (let j = 0; j < 14; j++) {
            const wear = hash(id + i, j, sign)
            const x = ((wear >>> 8) % 100) * 0.009 - 0.45
            door(
              0.018,
              0.133 + ((wear >>> 17) % 60) * 0.001,
              x * width,
              0.003,
              0.002 + (wear % 6) * 0.001,
              0.008 + 0.001 * (wear % 21),
              j % 3 ? 0x593c32 : 0xa4977f,
            )
          }
        }
        if ((wear >>> 5) % 5 === 0) {
          door(0.018, 1.12 + (wear % 9) * 0.013, -0.047, 0.002, 0.035, 0.111, 0xb2a37f).pitch = 0.15
          door(0.019, 1.122 + (wear % 9) * 0.013, -0.027, 0.003, 0.029, 0.015, face)
        }
        if (wear % 3 === 0) {
          for (let j = 0; j < 3; j++)
            door(
              0.018,
              0.734 + j * 0.006,
              -0.045,
              0.002,
              0.002,
              0.073 - j * 0.011,
              0xa6957c,
            ).pitch = -0.38
          door(0.017, 0.673, 0.062, 0.007, 0.073, 0.084, face - 0x121211).profile = 'bead'
        }
        baked = true
        for (const y of [0.258, 0.985, H - 0.217]) {
          const pin = piece(hingeX, y, hingeZ, 0.02, 0.02, 0.103, bright)
          pin.profile = 'rod'
          pin.pitch = Math.PI / 2
          piece(hingeX - sign * 0.008, y, hingeZ - 0.009, 0.015, 0.093, 0.018, inside)
          door(0.021, y, -width / 2 + 0.018, 0.009, 0.055, 0.043, iron)
        }
        const latch = width / 2 - 0.094
        door(0.02, 1.016, latch, 0.009, 0.237, 0.093, bright)
        door(0.026, 1.036, latch, 0.006, 0.17, 0.077, seam)
        for (const y of [0.971, 1.101]) door(0.047, y, latch, 0.048, 0.015, 0.022, bright)
        const grip = door(0.068, 1.036, latch, 0.021, 0.021, 0.146, bright)
        grip.profile = 'rod'
        grip.pitch = Math.PI / 2
        const barrel = door(0.032, 0.924, latch, 0.034, 0.034, 0.02, iron)
        barrel.profile = 'rod'
        barrel.a += Math.PI / 2
        door(0.043, 0.924, latch, 0.003, 0.016, 0.005, seam)
        door(-0.012, 1.016, latch, 0.028, 0.165, 0.059, iron)
        door(-0.019, 1.016, latch + 0.045, 0.012, 0.022, 0.087, bright)
        baked = false
        if (wear % 3 === 1) {
          door(0.047, 0.884, latch, 0.059, 0.022, 0.007, iron)
          door(0.064, 0.884, latch, 0.012, 0.011, 0.009, seam)
        }
        // Number plate reads left-to-right from either aisle.
        const number = 10 + ((id + i + (sign === 1 ? count : 0)) % 90)
        for (const side of [-1, 1]) {
          const mask = digits[side === 1 ? number % 10 : Math.floor(number / 10)]
          for (const [bit, x, y] of [
            [1, 0, 1],
            [2, 1, 0.5],
            [4, 1, -0.5],
            [8, 0, -1],
            [16, -1, -0.5],
            [32, -1, 0.5],
            [64, 0, 0],
          ]) {
            if (mask & bit)
              door(
                0.029,
                ventHeight - 0.263 + y * 0.021,
                -sign * (side * 0.021 + x * 0.012),
                0.003,
                x ? 0.021 : 0.005,
                x ? 0.005 : 0.026,
                seam,
              )
          }
          door(0.029, ventHeight - 0.263, side * 0.062, 0.004, 0.006, 0.006, iron)
        }
      }
    }
  }
}
