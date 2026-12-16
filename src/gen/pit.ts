import { M, type Level, type Room } from './types'
import { builder } from './build'
import { stairwork } from './stairwork'
import { STAIRS } from './routes'
export function stairPit(r: Room, level: Level) {
  const { part } = builder(r)
  const stairs = stairwork(r)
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
    stairs.step(sx, y, z, width, -1, level === 1 ? 0xc3dfdf : 0xaba99a)
  }
  stairs.threshold(sx, front, width, -1, rise)
  stairs.landing(sx, -height, back + (depth - count * run) / 2, width, depth - count * run)
  const wallTop = 0.11
  for (const side of [-1, 1]) {
    const x = sx + side * (width / 2 + 0.1)
    part(
      x,
      (base + wallTop) / 2,
      mid,
      0.2,
      wallTop - base,
      depth,
      0x979684,
      M.Concrete,
      true,
      false,
    )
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

  stairs.guard(sx, front, back, wallTop)
  stairs.straight(sx, front, 1, true, true)
  stairs.lamp(sx, base + 1.76, back, 1)
}
