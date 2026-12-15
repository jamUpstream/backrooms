import { hash, M, type Room, type Rect } from './types'
import { builder } from './build'

export const bays = (b: Rect) => Math.max(1, Math.round(b.d / 0.635))
// Local coordinates shared by the moving sheet, fixed knuckles and player.
export function lockerBay(b: Rect, index: number, sign: number) {
  const pitch = b.d / bays(b)
  const center = (index + 0.5) * pitch - b.d / 2
  const width = pitch - 0.042
  return {
    center,
    width,
    hingeX: sign * (b.w / 2 + 0.023),
    hingeZ: center - width / 2 - 0.003,
  }
}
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
    // Each aisle has separate compartments with a shared steel back.
    r.boxes = r.boxes.filter((o) => o !== b)
    const count = bays(b),
      H = b.h!,
      w = b.w,
      pitch = b.d / count
    const id = hash(n, Math.floor(b.x * 100), Math.floor(b.z * 100))
    const vintage = r.scene === 'storage' || (id & 8) !== 0
    const paint = vintage
      ? [0x626e88, 0x69758b, 0x55647e][id % 3]
      : r.level === 1
        ? 0x628d96
        : [0x72847d, 0x788587, 0x948972, 0x74776a][id % 4]
    const iron = 0x333936,
      bright = 0xc6bca5,
      inside = 0x454e4b,
      seam = 0x1d2321
    piece(0, 0.047, 0, w - 0.046, 0.094, b.d - 0.035, iron)
    piece(0, 0.102, 0, w + 0.02, 0.022, b.d, paint)
    piece(0, H - 0.03, 0, w + 0.024, 0.06, b.d, paint)
    piece(0, H - 0.065, 0, w + 0.019, 0.01, b.d, iron)
    piece(0, H / 2, 0, 0.014, H - 0.15, b.d, inside)
    piece(0, H - 0.161, 0, w - 0.025, 0.015, b.d, iron)
    for (let i = 0; i <= count; i++) {
      const z = i * pitch - b.d / 2
      piece(0, H / 2, z, w - 0.016, H - 0.092, 0.019, inside)
      for (const side of [-1, 1]) {
        piece(side * (w / 2 - 0.009), H / 2, z, 0.028, H - 0.106, 0.039, iron)
        piece(side * (w / 2 + 0.007), H / 2, z, 0.008, H - 0.113, 0.028, paint)
      }
    }
    for (let i = 0; i < count; i++) {
      for (const sign of [-1, 1]) {
        const { center, width, hingeX, hingeZ } = lockerBay(b, i, sign)
        const door = (
          x: number,
          y: number,
          z: number,
          depth: number,
          h: number,
          d: number,
          color: number,
        ) => {
          const leaf = piece(sign * (w / 2 + x), y, center + z, depth, h, d, color)
          leaf.swing = {
            dx: c * hingeX + s * hingeZ + b.x - leaf.x,
            dz: -s * hingeX + c * hingeZ + b.z - leaf.z,
          }
          return leaf
        }
        for (const side of [-1, 1]) {
          piece(sign * 0.015, 0.949, center + side * width * 0.34, 0.018, 1.49, 0.023, 0x66746c)
          piece(sign * 0.017, 1.66, center + side * width * 0.36, 0.019, 0.041, 0.057, 0x948974)
        }
        const face = (id + i + sign) % 7 === 0 ? paint - 0x090907 : paint
        const vent = width - 0.154
        door(0.009, 0.766, 0, 0.016, 1.296, width, face)
        door(0.009, (H - 0.075 + 1.716) / 2, 0, 0.016, H - 0.075 - 1.716, width, face)
        for (const end of [-1, 1]) {
          door(0.009, 1.565, end * (width / 2 - 0.0385), 0.016, 0.302, 0.077, face)
          door(-0.009, (H + 0.043) / 2, end * (width / 2 - 0.009), 0.021, H - 0.194, 0.014, iron)
          door(0.018, 0.759, end * (width / 2 - 0.043), 0.004, 1.145, 0.008, inside)
        }
        if (vintage) {
          // Recessed enamel grilles. Leave the slot at eye height open
          // and attach the folded frame and its fasteners to the moving leaf.
          for (const mid of [0.365, 1.565]) {
            if (mid < 1) door(0.019, mid, 0, 0.008, 0.31, vent, seam)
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
                ).sphere = true
            }
            for (let j = 0; j < 8; j++) {
              const lip = door(
                mid > 1 ? 0.006 : 0.03,
                mid + (j - 3.5) * 0.037,
                0,
                vent + 0.002,
                0.012,
                0.03,
                j % 3 ? 0x262732 : 0x3b3d46,
              )
              lip.a += (sign * Math.PI) / 2
              lip.pitch = 0.39
            }
          }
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
        } else {
          // Fold the lips out and down, leaving the gap at eye height clear.
          for (let j = 0; j < 6; j++) {
            const y = 1.415 + j * 0.06
            const lip = door(0.016, y, 0, vent + 0.01, 0.006, 0.035, face)
            lip.a += (sign * Math.PI) / 2
            lip.pitch = 0.56
            door(0.03, y - 0.011, 0, 0.005, 0.008, vent, iron)
          }
          for (let j = 0; j < 5; j++) {
            const y = 0.226 + j * 0.041
            door(0.018, y, 0, 0.004, 0.019, vent * 0.93, seam)
            door(0.023, y + 0.008, 0, 0.012, 0.009, vent * 0.96, face)
          }
        }
        for (const y of [0.258, 0.985, H - 0.217]) {
          const pin = piece(hingeX, y, hingeZ, 0.02, 0.02, 0.103, bright)
          pin.round = true
          pin.pitch = Math.PI / 2
          piece(hingeX - sign * 0.008, y, hingeZ - 0.009, 0.015, 0.093, 0.018, inside)
          door(0.021, y, -width / 2 + 0.018, 0.009, 0.055, 0.043, iron)
        }
        const latch = width / 2 - 0.094
        door(0.02, 1.016, latch, 0.009, 0.237, 0.093, bright)
        door(0.026, 1.036, latch, 0.006, 0.17, 0.077, seam)
        for (const y of [0.971, 1.101]) door(0.047, y, latch, 0.048, 0.015, 0.022, bright)
        const grip = door(0.068, 1.036, latch, 0.021, 0.021, 0.146, bright)
        grip.round = true
        grip.pitch = Math.PI / 2
        const barrel = door(0.032, 0.924, latch, 0.034, 0.034, 0.02, iron)
        barrel.round = true
        barrel.a += Math.PI / 2
        door(0.043, 0.924, latch, 0.003, 0.016, 0.005, seam)
        door(-0.012, 1.016, latch, 0.028, 0.165, 0.059, iron)
        door(-0.019, 1.016, latch + 0.045, 0.012, 0.022, 0.087, bright)
        if (vintage) {
          // Stamped index pocket with a missing paper insert.
          door(0.023, 1.28, 0, 0.012, 0.055, 0.114, inside)
          door(0.029, 1.28, 0, 0.004, 0.041, 0.099, (id + i) % 3 ? 0xccbd97 : iron)
          door(0.032, 1.259, 0, 0.009, 0.008, 0.114, iron)
          continue
        }
        // Number plate reads left-to-right from either aisle.
        door(0.021, 1.302, 0, 0.009, 0.084, 0.162, iron)
        door(0.026, 1.302, 0, 0.004, 0.064, 0.144, 0xeadab6)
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
                1.302 + y * 0.021,
                -sign * (side * 0.021 + x * 0.012),
                0.003,
                x ? 0.021 : 0.005,
                x ? 0.005 : 0.026,
                seam,
              )
          }
          door(0.029, 1.302, side * 0.062, 0.004, 0.006, 0.006, iron)
        }
      }
    }
  }
}
