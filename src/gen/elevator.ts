import { builder } from './build'
import { M, type Room, type Rect } from './types'
import type { Link } from './routes'

export const threshold = 2.54
// Runtime collision for the moving leaves, kept separate from the fixed shaft.
export function landingDoor(l: Pick<Link, 'x' | 'z'>): Rect {
  return { x: l.x, z: l.z + threshold, w: 1.92, d: 0.08, a: 0, liftDoor: true }
}
// The paired landings share one shaft footprint. The front piers enclose both
// pockets even at full travel, leaving the perimeter lane of the cell clear.
export function elevator(room: Room, l: Link, material: M, color: number) {
  const { part, tube, glow } = builder(room),
    x = 3,
    z = 6,
    h = room.h
  const alloy = 0x9a998e,
    trim = 0x504f47,
    black = 0x222420,
    brass = 0xc09253
  const H = Math.min(2.27, h - 0.22)
  const masonry = (u: number, v: number, w: number, d: number, bottom = 0) =>
    part(x + u, (h + bottom) / 2, z + v, w, h - bottom, d, color, material, bottom === 0, false)
  const plate = (
    u: number,
    y: number,
    v: number,
    w: number,
    height: number,
    depth: number,
    c: number,
  ) => part(x + u, y, z + v, w, height, depth, c, M.Metal, false, false)
  masonry(0, -0.16, 4.4, 0.4).gate = true
  masonry(0, 1.48, 2.24, 2.88, H + 0.04)
  plate(0, H + 0.018, 1.27, 2.25, 0.068, 2.5, trim)
  plate(0, 0.015, 1.3, 2.26, 0.03, 2.64, black)
  for (let n = -3; n <= 3; n++) plate(n * 0.304, 0.032, 1.32, 0.301, 0.008, 2.48, 0x49473f)
  // All wall modules and rails reference the wall face. The veneer stands 48 mm proud.
  function lining(u: number, v: number, w: number, yaw: number) {
    part(x + u, H / 2, z + v, w, H - 0.08, 0.065, alloy, M.Metal, false, true, yaw).profile =
      'liftLining'
  }
  function rail(u: number, v: number, yaw: number) {
    part(x + u, 0.881, z + v, 1.93, 0.11, 0.131, alloy, M.Metal, false, true, yaw).profile =
      'liftRail'
  }
  for (let j = -1; j <= 1; j++) lining(j * 0.703, 0.04, 0.697, 0)
  rail(0, 0.088, 0)
  for (const s of [-1, 1]) {
    masonry(s * 1.66, 1.25, 1.08, 2.42)
    masonry(s * 1.55, 2.77, 1.3, 0.3)
    masonry(s * 2.16, 2.54, 0.08, 0.22)
    plate(s * 1.55, 0.105, 2.931, 1.3, 0.21, 0.032, trim)
    plate(s * 2.185, 1.14, 2.93, 0.035, 2.28, 0.032, trim)
    // Returns, track reveals and rebated strike faces.
    plate(s * 0.897, H / 2, 2.78, 0.065, H, 0.36, trim)
    plate(s * 0.942, H / 2, 2.934, 0.129, H, 0.047, alloy)
    plate(s * 1.009, H / 2, 2.934, 0.012, H, 0.055, black)
    plate(s * 0.892, H / 2, 2.965, 0.016, H, 0.012, brass)
    for (const y of [0.18, 1.02, 2.04]) tube(x + s * 0.951, y, z + 2.965, 0.018, 0.014, black)
    // Mirror the seal and both skins together. The active pair travels 1 m into the pockets.
    part(
      x + s * 0.47,
      (H + 0.04) / 2,
      z + threshold,
      0.94,
      H - 0.04,
      0.05,
      alloy,
      M.Metal,
      false,
      true,
      s < 0 ? Math.PI : 0,
    ).profile = 'liftLeaf'
    const yaw = (-s * Math.PI) / 2
    for (let j = 0; j < 3; j++) lining(s * 1.12, 0.496 + j * 0.784, 0.776, yaw)
    rail(s * 1.072, 1.28, yaw)
    glow(x + s * 0.496, H - 0.034, z + 1.32, 0.43, 0.028, 1.79, 1.09, 0xffedc5)
    for (const v of [0.48, 1.33, 2.16]) plate(s * 0.496, H - 0.054, v, 0.452, 0.019, 0.028, black)
  }
  plate(0, H - 0.02, 2.79, 1.8, 0.062, 0.406, trim)
  glow(x, H - 0.059, z + 2.791, 1.46, 0.015, 0.076, 0.81, 0xffdfaa)
  plate(0, H + 0.039, 2.94, 2.026, 0.114, 0.048, alloy)
  for (let n = 0; n < 6; n++)
    plate(0, 0.017, 2.61 + n * 0.056, 1.8, 0.034, 0.041, n % 2 ? alloy : trim)
  // Call plate, inset button and destination readout. Use actual floor numbers.
  function panel(u: number, v: number, floor: number) {
    part(x + u, 1.23, z + v, 0.207, 0.54, 0.068, alloy).profile = 'liftPanel'
    const digits = String(floor)
    for (let i = 0; i < digits.length; i++) {
      const code = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][Number(digits[i])]
      for (let j = 0; j < 7; j++)
        if (code & (1 << j)) {
          const hor = j === 0 || j === 3 || j === 6
          const a = u + (i - (digits.length - 1) / 2) * 0.061 + (hor ? 0 : j < 3 ? 0.021 : -0.021)
          const y =
            1.34 +
            (j === 0 ? 0.045 : j === 3 ? -0.045 : j === 6 ? 0 : j === 1 || j === 5 ? 0.022 : -0.022)
          // A readout emits as a single practical light. Individual segments
          // stay luminous without brightening the whole car on higher digits.
          part(
            x + a,
            y,
            z + v + 0.054,
            hor ? 0.036 : 0.007,
            hor ? 0.007 : 0.035,
            0.006,
            0xff9238,
            M.Diffuser,
            false,
            false,
          ).power = 1.46
        }
    }
    glow(x + u, 1.118, z + v + 0.07, 0.024, 0.008, 0.004, 0.42, 0xffb548)
  }
  panel(1.258, 2.92, l.level)
  panel(0.805, 0.088, l.to)
}
