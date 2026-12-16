import { builder } from './build'
import { TURN, type Link } from './routes'
import { M, type Room } from './types'

// Each half has a short outer flight, a level turn and a longer inner flight.
// Local u runs away from the shared centre plane on both floors.
export function switchback(r: Room, l: Link, m: M, color: number) {
  const { part, glow, tube } = builder(r)
  const { width: w, run, rise, entry, end, back, x: spacing } = TURN
  const s = l.side,
    x = 3,
    b = x + spacing,
    z = (u: number) => 6 + s * u
  const floor = s === 1 ? -2.38 : 0,
    ceiling = s === 1 ? r.h : r.h + 2.38
  const first = r.boxes.length,
    brass = 0xc69343,
    iron = 0x423e35
  const material = l.level === l.to ? m : M.Concrete
  const dye = l.level === l.to ? color : 0xabaa97
  function wall(px: number, u: number, width: number, d: number) {
    return part(
      px,
      (floor + ceiling) / 2,
      z(u),
      width,
      ceiling - floor,
      d,
      dye,
      material,
      true,
      false,
    )
  }
  for (const [a, u] of [
    [x, 0],
    [b, entry],
  ]) {
    r.cuts.push({ x: a, z: z((back + u) / 2), w, d: back - u, ceiling: s === -1 })
  }
  // Close the gap under the return landing between the two runs.
  r.cuts.push({
    x: x + spacing / 2,
    z: z((back + end) / 2),
    w: spacing - w + 0.002,
    d: back - end,
    ceiling: s === -1,
  })
  wall(x - 0.8, back / 2, 0.2, back)
  wall(b + 0.8, (entry + back) / 2, 0.2, back - entry)
  wall(x + 0.8, end / 2, 0.2, end)
  wall(x + spacing / 2, back + 0.03, 3.4, 0.06)
  wall(x, -0.055, 1.4, 0.106).gate = true
  const landing = -s * 7 * rise
  const railOffset = w / 2 - 0.09
  const diameter = 0.049
  part(
    x + spacing / 2,
    landing - 0.096,
    z((end + back) / 2),
    3,
    0.192,
    back - end + 0.01,
    0xaaa896,
    M.Concrete,
  )
  for (const outer of [true, false]) {
    const a = outer ? b : x,
      n = outer ? 7 : 10,
      sign = outer ? 1 : -1
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * run,
        u = outer ? entry + t : end - t
      const y = -s * rise * (i + 0.5 + (outer ? 0 : 7))
      part(a, y - 0.1, z(u), w, 0.2, run + 0.003, 0xb7b5a8, M.Concrete)
      part(a, y + 0.004, z(u) - sign * 0.139, w - 0.01, 0.008, 0.038, iron)
    }
    for (const side of [-1, 1]) {
      const u = outer ? (entry + end) / 2 : end / 2
      const rail = tube(
        a + side * railOffset,
        0.91 - s * rise * (n / 2 + (outer ? 0 : 7)),
        z(u),
        diameter,
        Math.hypot(run, rise) * n + 0.025,
        brass,
      )
      rail.pitch = sign * Math.atan(rise / run)
      for (let j = 1; j < n; j += 3) {
        const v = outer ? entry + j * run : end - j * run
        part(
          a + side * 0.657,
          0.91 - s * rise * (j + (outer ? 0 : 7)),
          z(v),
          0.097,
          0.048,
          0.055,
          iron,
        )
      }
    }
    if (s === -1) {
      part(
        a,
        ceiling,
        z((back + (outer ? entry : 0)) / 2),
        w,
        0.11,
        back - (outer ? entry : 0),
        dye,
        material,
      )
      if (outer) part(a, r.h + 1.19, z(entry), w, 2.38, 0.08, dye, material)
    }
  }
  if (s === -1) part(x + 0.8, ceiling, z((back + end) / 2), 0.21, 0.11, back - end, dye, material)
  // Both flights meet the same height. Wrap one rail around the divider and
  // carry the other along the side walls and across the back of the landing.
  const mid = x + spacing / 2,
    y = landing + 0.91
  const radius = 0.86 * diameter // centreline radius of the shared quarter bend
  for (const outside of [true, false]) {
    const half = spacing / 2 + (outside ? railOffset : -railOffset)
    const turn = outside ? back - 0.09 : end + 0.09
    const length = turn - radius - end
    tube(mid, y, z(turn), diameter, 2 * (half - radius) + 0.006, brass, 'x')
    for (const side of [-1, 1]) {
      const px = mid + side * half
      tube(px, y, z(end + length / 2), diameter, length + 0.006, brass)
      const elbow = part(
        px - side * radius,
        y,
        z(turn - radius),
        diameter,
        diameter,
        diameter,
        brass,
      )
      elbow.profile = 'bend'
      elbow.a = Math.PI / 4 - Math.atan2(s, side)
      if (outside) tube(px + side * 0.045, y, z((end + back) / 2), 0.04, 0.1, iron, 'x')
    }
  }
  for (const v of [-1, 1])
    tube(x + 0.8 + v * 1.12, landing + 0.91, z(back - 0.045), 0.04, 0.1, iron)
  glow(x + 0.8, landing + 1.92, z(back - 0.05), 1.03, 0.14, 0.082, 1.19, 0xffddb1)
  glow(x - 0.671, -s * 1.84 + 1.37, z(1.17), 0.052, 0.094, 0.39, 0.68, 0xffdeb1)
  for (let i = first; i < r.boxes.length; i++) r.boxes[i].stairSide = s === 1 ? 1 : -1
}
