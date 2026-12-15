import { loose } from './loose'
import { builder } from './build'
import { M, random, type Room } from './types'

// All dimensions are metres. The bed starts level with the upper mat and
// curves out parallel to the landing. The renderer also uses this curve.
export function slideBed(t: number) {
  const v = Math.min(1, Math.max(0, (t - 0.035) / 0.86))
  return 1 - 0.874 * v * v * (3 - 2 * v)
}
export const slideThickness = 0.079

export function playground(r: Room, code: number) {
  const { part, tube } = builder(r),
    rng = random(code ^ 0x52aae)
  const red = 0xa42c21,
    navy = 0x173f83,
    yellow = 0xe5ae21,
    iron = 0x383633,
    rope = 0x231f18,
    green = 0x1a6a58
  const high = r.h >= 3.34
  const H = Math.min(3.24, r.h - 0.23)
  const deck = Math.min(1.34, H * 0.46)
  const rear = 2.64,
    front = 5.97,
    mid = (front + rear) / 2,
    span = 1.13
  const tubeZ = (rear + mid) / 2,
    tubeY = high ? 2.62 : deck + 0.486
  const slideSide = rng() < 0.5 ? -1 : 1
  const accent = rng() < 0.5 ? navy : green
  const spread = 2.31 + rng() * 0.26
  const run = 2.69 + rng() * 0.39
  const sideX = (side: number) => 6 + side * spread
  const dia = 0.91
  const vinyl = (x: number, y: number, z: number, w: number, h: number, d: number, col: number) => {
    const b = part(x, y, z, w, h, d, col, M.Plastic)
    b.profile = 'padded'
    return b
  }
  function post(x: number, z: number, y: number) {
    tube(x, y / 2, z, 0.133, y, yellow, 'y', M.Plastic)
    part(x, 0.019, z, 0.198, 0.038, 0.198, iron)
    for (const dx of [-0.079, 0.079])
      for (const dz of [-0.079, 0.079]) part(x + dx, 0.04, z + dz, 0.019, 0.01, 0.019, 0x948978)
    tube(x, 0.104, z, 0.148, 0.161, iron, 'y')
    tube(x, y - 0.058, z, 0.147, 0.115, red, 'y', M.Plastic)
  }
  function net(x: number, y: number, z: number, width: number, height: number, turned = false) {
    const b = part(
      x,
      y,
      z,
      width,
      height,
      0.021,
      rope,
      M.Fabric,
      false,
      true,
      turned ? Math.PI / 2 : 0,
    )
    b.profile = 'net'
  }
  // Sink the full-height panels into the deck edge and the top rail.
  const topNet = (x: number, z: number, w: number, turned = false) =>
    net(x, (deck + H - 0.104) / 2, z, w, H - deck - 0.012, turned)
  r.boxes[0].color = 0x53617e
  for (const side of [-1, 1]) {
    const x = sideX(side),
      slide = side === slideSide
    const backing = part(x, r.h / 2, 2.18, 3.03, r.h, 0.17, 0x243356, M.Plastic, true, false)
    for (const [y, col] of [
      [0.132, red],
      [0.264, yellow],
    ])
      part(x, y, backing.z + 0.091, 3.03, 0.116, 0.016, col, M.Plastic)
    r.solids.push({
      x,
      z: mid,
      w: 2 * span + 0.151,
      d: front - rear + 0.15,
      a: 0,
      h: H,
      prop: true,
    })
    vinyl(x, 0.108, mid, 2 * span + 0.018, 0.215, front - rear + 0.07, navy)
    vinyl(x, deck - 0.085, mid, 2 * span + 0.016, 0.17, front - rear + 0.054, red)
    // Horizontal perimeter beams only. No crossbars through the deck or slide mouth.
    for (const s of [-1, 1]) {
      const u = x + span * s
      for (const z of [rear, mid, front]) {
        post(u, z, H)
        for (const y of [0.21, deck - 0.083, H - 0.075])
          tube(u, y, z, 0.153, 0.111, y === deck - 0.083 ? red : iron, 'y', M.Plastic)
      }
      for (const y of [0.21, deck - 0.08, H - 0.072])
        tube(u, y, mid, 0.123, front - rear, yellow, 'z', M.Plastic)
      for (const z of [tubeZ, (mid + front) / 2]) {
        net(u, deck / 2, z, mid - rear, deck - 0.29, true)
        const barrelOpening = high && z === tubeZ && s === -side
        if (!barrelOpening) topNet(u, z, mid - rear, true)
        else {
          for (const f of [-1, 1])
            tube(u, (H + deck) / 2, z + f * 0.515, 0.105, H - deck + 0.03, red, 'y', M.Plastic)
          const start = deck - 0.046,
            end = tubeY - dia * 0.5
          if (end - start > 0.16) net(u, (start + end) * 0.5, z, 1.021, end - start, true)
          for (const f of [-1, 1]) topNet(u, z + f * 0.674, 0.316, true)
          // Solid pads are bolted to the opening frame at its sill.
          vinyl(u, end - 0.055, z, 0.152, 0.11, 1.101, red)
          const pitch = 0.284,
            climb = end + 0.052 - deck
          for (let j = 0; j < 4; j++) {
            const height = (climb * (4 - j)) / 5
            vinyl(
              u + side * (0.082 + (j + 0.5) * pitch),
              deck + height / 2,
              z,
              pitch + 0.014,
              height,
              1.03,
              j % 2 ? accent : yellow,
            )
          }
        }
      }
    }
    for (const z of [rear, front]) {
      for (const y of [0.21, deck - 0.092, H - 0.072])
        tube(x, y, z, 0.124, 2 * span, y === deck - 0.092 ? red : yellow, 'x', M.Plastic)
      net(x, deck / 2, z, 2 * span, deck - 0.28)
      if (z === rear) topNet(x, z, 2 * span)
    }
    const half = 0.648
    for (const s of [-1, 1]) {
      const u = x + s * half
      tube(u, (deck + H) / 2, front, 0.134, H - deck + 0.105, red, 'y', M.Plastic)
      topNet(x + (s * (half + span)) / 2, front, span - half)
      for (const y of [deck, H - 0.066]) tube(u, y, front, 0.147, 0.063, iron, 'y')
    }
    tube(x, H - 0.155, front, 0.155, 2 * half, red, 'x', M.Plastic)
    const length = slide ? run : 2.18 + rng() * 0.32
    const start = front + 0.008
    r.solids.push({
      x,
      z: start + length / 2,
      w: slide ? 1.236 : 1.45,
      d: length,
      a: 0,
      h: slide ? deck + 0.19 : deck + 0.61,
      prop: true,
    })
    if (slide) {
      part(x, deck / 2, start + length / 2, 1.217, deck, length, accent, M.Plastic).profile =
        'slide'
      // Cross saddles meet the underside of the chute with a small overlap.
      for (const t of [0.28, 0.54, 0.82, 0.965]) {
        const y = deck * (slideBed(t) - slideThickness)
        const z = start + t * length
        part(x, y - 0.012, z, 0.86, 0.052, 0.061, iron)
        for (const s of [-1, 1]) {
          tube(x + s * 0.344, y / 2, z, 0.073, y, iron, 'y')
          if (t < 0.82) tube(x + s * 0.344, 0.018, z, 0.155, 0.036, iron, 'y')
        }
      }
      const landing = deck * (slideBed(1) - slideThickness)
      vinyl(x, landing / 2, start + length - 0.239, 1.31, landing, 0.79, red)
    } else {
      const count = Math.ceil(deck / 0.203),
        rise = deck / count,
        depth = length / count
      const shades = [accent, red, yellow]
      for (let j = 0; j < count; j++) {
        const top = deck - j * rise,
          z = start + (j + 0.5) * depth
        // Solid risers with rounded vinyl covers wrap over the preceding nose.
        part(x, (top - 0.064) / 2, z, 1.219, top - 0.064, depth + 0.001, shades[j % 3], M.Plastic)
        vinyl(x, top - 0.051, z, 1.262, 0.102, depth + 0.034, shades[j % 3])
        tube(
          x,
          top - 0.071,
          z + depth * 0.5 + 0.006,
          0.013,
          1.206,
          0x653e26,
          'x',
          M.Plastic,
        ).profile = 'rod'
      }
      const railEnd = 0.775,
        railTop = deck + 0.692
      for (const s of [-1, 1]) {
        const u = x + s * half
        for (const t of [0.5, 1]) {
          const y = railTop + (railEnd - railTop) * t
          post(u, start + t * length, y + 0.052)
        }
        const rail = tube(
          u,
          (railEnd + railTop) / 2,
          start + length / 2,
          0.124,
          Math.hypot(length, railTop - railEnd) + 0.057,
          yellow,
          'z',
          M.Plastic,
        )
        rail.pitch = Math.atan2(railTop - railEnd, length)
        for (let j = 1; j < 12; j++) {
          const t = j / 12
          if (j === 6) continue
          const bottom = deck - Math.floor(t * count) * rise - 0.074
          const top = railTop + (railEnd - railTop) * t
          tube(u, (top + bottom) / 2, start + t * length, 0.033, top - bottom, iron, 'y').profile =
            'rod'
          tube(u - s * 0.051, bottom, start + t * length, 0.048, 0.132, iron, 'x').profile = 'rod'
        }
      }
    }
  }
  // Low rooms get a through-tunnel within the stair tower. In high rooms
  // both towers extend to a crossing above the full-height centre aisle.
  const cx = high ? 6 : sideX(-slideSide)
  const width = high ? 2 * (spread - span) : mid - rear
  const rings = 3
  function section(t: number, diameter: number, len: number, col: number) {
    const along = (t - 0.5) * width
    const x = cx + (high ? along : 0),
      z = tubeZ + (high ? 0 : along)
    tube(x, tubeY, z, diameter, len, col, high ? 'x' : 'z', M.Plastic).profile = 'barrel'
    return { x, z }
  }
  if (!high) {
    // Face the stair landing, backed by the rear net. Seat the sleeve on
    // two bolsters rather than leaving openings out to the floor.
    for (const s of [-1, 1]) vinyl(cx + s * 0.234, deck + 0.061, tubeZ, 0.173, 0.122, width, yellow)
  }
  for (let i = 0; i < rings; i++)
    section((i + 0.5) / rings, dia, width / rings, i === 1 ? yellow : red)
  for (let i = 0; i <= rings; i++) {
    const { x, z } = section(
      i / rings,
      dia + 0.079,
      0.084,
      i === 0 || i === rings ? iron : 0x7a3726,
    )
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        rad = 0.494 * Math.cos(a)
      part(
        x + (high ? 0 : rad),
        tubeY + 0.494 * Math.sin(a),
        z + (high ? rad : 0),
        0.039,
        0.033,
        0.033,
        0x9f9379,
      ).profile = 'bead'
    }
  }

  // Loose play balls where the slide opens onto the clear aisle.
  for (const [i, color] of [red, yellow, green].entries()) {
    const x = 6 + slideSide * (0.83 - 0.47 * i)
    const z = 8.58 + rng() * 1.25
    const diameter = 0.12 + 0.08 * rng()
    const b = part(x, diameter / 2, z, diameter, diameter, diameter, color, M.Plastic)
    b.profile = 'rubberBall'
    loose(r, r.boxes.length - 1, 'ball', x, 0, z, diameter)
  }
}
