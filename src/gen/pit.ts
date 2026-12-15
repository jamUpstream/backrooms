import { M, type Level, type Room } from './types'
import { builder } from './build'
import { STAIRS } from './routes'
export function stairPit(r: Room, level: Level) {
  const { part } = builder(r)
  const brass = 0xe3a547
  const { z: front, count, run, rise, width } = STAIRS
  const sx = 3,
    back = 1.95,
    depth = front - back,
    mid = (front + back) / 2
  const height = count * rise

  r.cuts.push({ x: sx, z: mid, w: width, d: depth, ceiling: false })
  const base = -height
  // Each tread has an exposed riser and a nonslip nose.
  for (let i = 0; i < count; i++) {
    const y = -(i + 1) * rise,
      z = front - (i + 0.5) * run
    part(
      sx,
      y - 0.097,
      z,
      width,
      0.194,
      run + 0.002,
      level === 1 ? 0xc3dfdf : 0xaba99a,
      level === 1 ? M.Tile : M.Concrete,
    )
    part(sx, y + 0.003, z + run / 2 - 0.022, width, 0.009, 0.042, 0x686758)
  }
  part(sx, -rise / 2, front - 0.008, width, rise, 0.016, 0x797667, M.Concrete)
  part(
    sx,
    -height - 0.06,
    back + (depth - count * run) / 2,
    width,
    0.12,
    depth - count * run + 0.01,
    0x77766e,
    M.Concrete,
  )
  const wallTop = 0.11
  for (const side of [-1, 1]) {
    const x = sx + side * (width / 2 + 0.1)
    part(x, (base + wallTop) / 2, mid, 0.2, wallTop - base, depth, 0x979684, M.Concrete, true, false)
    for (let i = 0; i <= 4; i++) part(x, 0.465, front - (depth * i) / 4, 0.045, 0.93, 0.045, brass)
    for (const y of [0.48, 0.94]) part(x, y, mid, 0.057, 0.057, depth + 0.055, brass)
  }
  part(
    sx,
    (wallTop + base) / 2,
    back - 0.1,
    width + 0.4,
    wallTop - base,
    0.2,
    0x777364,
    M.Concrete,
    true,
  )

  for (const y of [0.48, 0.94]) part(sx, y, back, width + 0.2, 0.057, 0.057, brass)
}
