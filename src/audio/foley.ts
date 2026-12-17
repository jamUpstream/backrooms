import { M, type Box } from '../gen/types'
export type Patch = Pick<Box, 'x' | 'z' | 'w' | 'd' | 'a' | 'm' | 'y'>
export function footSurfaces(boxes: Box[]): Patch[] {
  return boxes
    .filter(
      (b, i) =>
        !i ||
        (!b.round &&
          !b.pitch &&
          b.y + b.h / 2 < 0.22 &&
          b.y + b.h / 2 > -2.49 &&
          b.w > 0.08 &&
          b.d > 0.08 &&
          (b.stairSide || b.h < 0.24)),
    )
    .map(({ x, z, w, d, a, m, y, h }) => ({ x, z, w, d, a, m, y: y + h * 0.5 }))
}
export function contact(
  patches: Patch[],
  x: number,
  z: number,
  ground: number,
  immersion: number,
  duct: boolean,
) {
  if (duct) return M.Metal
  if (immersion > 0.04) return M.Water
  let m = patches[0]?.m ?? M.Concrete,
    high = -Infinity
  for (const b of patches) {
    if (b.y < high || Math.abs(b.y - ground) > 0.185 || b.m === M.Water) continue
    const c = Math.cos(b.a),
      s = Math.sin(b.a),
      dx = x - b.x,
      dz = z - b.z
    if (Math.abs(dx * c - dz * s) <= b.w / 2 && Math.abs(dx * s + dz * c) <= b.d / 2) {
      high = b.y
      m = b.m
    }
  }
  return m === M.Water ? M.Tile : m
}
// Centre frequency, decay, gain, resonance, delay from heel strike.
type Layer = [number, number, number, number, number]
export function footfall(m: M, rng: () => number, force: number, pace = 1): Layer[] {
  const pitch = 0.895 + 0.2 * rng()
  const roll = (0.065 + 0.055 * rng()) / pace
  const out: Layer[] = []
  const add = (f: number, d: number, g: number, q: number, t = 0) =>
    out.push([f * pitch * (0.97 + 0.06 * rng()), d * (0.93 + 0.14 * rng()), g * force, q, t])
  if (m === M.Water) {
    add(284, 0.43, 0.43, 0.68)
    add(681, 0.53, 0.26, 0.71, 0.046)
    add(1810, 0.38, 0.139, 0.79, 0.082)
    add(3750, 0.28, 0.057, 0.7, 0.131)
    return out
  }
  add(106, 0.205, 0.47 * Math.min(1, pace), 0.96)
  add(184, 0.139, 0.29, 1.45, roll)
  switch (m) {
    case M.Carpet:
    case M.Fabric:
    case M.Brocade:
      add(398, 0.29, 0.175, 0.62, 0.01)
      add(1345, 0.36, 0.062, 0.7, roll)
      if (rng() < 0.42) add(605, 0.23, 0.094, 1.46, roll + 0.073)
      break
    case M.Rust:
    case M.Metal:
      add(508, 0.46, 0.225, 9)
      add(1411, 0.43, 0.162, 13, 0.016)
      add(3175, 0.132, 0.114, 3.8, roll)
      break
    case M.Tile:
    case M.Glazing:
    case M.Ice:
      add(1420, 0.104, 0.161, 1.26)
      add(3327, 0.12, 0.106, 2.6, roll)
      if (rng() < 0.31) add(1950, 0.179, 0.064, 14, roll + 0.041)
      break
    case M.Wood:
      add(277, 0.335, 0.326, 4.7)
      add(859, 0.19, 0.119, 2.1, roll)
      add(648, 0.43, 0.065, 9, roll + 0.038)
      break
    case M.Asphalt:
      add(735, 0.18, 0.117, 0.66)
      for (let i = 0; i < 6; i++) add(1600 + rng() * 2290, 0.076, 0.064, 0.86, rng() * 0.158)
      break
    case M.Paper:
    case M.Weather:
      add(1210, 0.352, 0.139, 0.86)
      add(3400, 0.33, 0.059, 1, roll)
      break
    default:
      add(578, 0.145, 0.183, 1)
      add(2230, 0.152, 0.118, 1.15, roll)
      add(3200, 0.207, 0.036, 0.83, roll + 0.047)
  }
  return out
}

export { Breath } from './breath'
