import { switchback } from './switchback'
import { builder } from './build'
import { duct, ladderFace, ladderShift, type Link } from './routes'
import { M, type Room } from './types'
export function passage(r: Room, l: Link, material: M, color: number) {
  const { part, tube, glow } = builder(r),
    { side: s, kind: k } = l,
    h = r.h
  const x = 3,
    z = 6,
    steel = 0x979990,
    brass = 0xe2ab47,
    dark = 0x333839
  const wall = (
    x: number,
    y: number,
    z: number,
    w: number,
    H: number,
    d: number,
    c = color,
    m = material,
  ) => part(x, y, z, w, H, d, c, m, true, false)
  // Cap the far face only from the exterior. Rays inside the throat cross the aperture.
  function back(width: number, y: number, H: number) {
    part(x, y, z - s * 0.055, width, H, 0.106, color, material, false, false)
    r.solids.push({ x, z: z - s * 0.055, w: width, d: 0.106, a: 0, gate: true })
  }
  if (k === 'vent') {
    const cells = duct(l).map((c) => ({ x: c.x - l.x + x, z: c.z - l.z + z }))
    for (const [i, c] of cells.entries()) {
      const { x: a, z: b } = c
      for (const y of [0.058, 1.37]) part(a, y, b, 1.32, 0.106, 1.32, steel, M.Metal, false, false)
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const px = a + dx * 0.66,
          pz = b + dz * 0.66
        const open = cells.some((v) => Math.hypot(a + dx * 1.32 - v.x, b + dz * 1.32 - v.z) < 0.01)
        const exit = (i === 0 && dz === -s) || (i === cells.length - 1 && dz === s)
        if (!open && !exit) {
          wall(px, 0.715, pz, dx ? 0.085 : 1.4, 1.43, dz ? 0.085 : 1.4, 0x929a99, M.Metal)
          for (const y of [0.16, 1.26])
            part(px - dx * 0.053, y, pz, dx ? 0.034 : 1.3, 0.048, dz ? 0.034 : 1.3, dark)
          for (const f of [-0.42, 0, 0.42])
            for (const y of [0.23, 1.17])
              part(
                px - dx * 0.05 + dz * f,
                y,
                pz - dz * 0.05 + dx * f,
                0.024,
                0.024,
                0.024,
                0xcfc8b6,
              )
        } else if (!open || dx + dz > 0) {
          const rim = exit ? 0x41464a : 0x767c7e
          for (const y of [0.138, 1.29])
            part(px, y, pz, dx ? 0.073 : 1.32, 0.044, dz ? 0.073 : 1.32, rim)
          for (const v of [-1, 1])
            part(px + dz * 0.609 * v, 0.716, pz + dx * 0.609 * v, 0.061, 1.21, 0.061, rim)
        }
      }
      // seam clips, raised bands, inspection strip
      for (const j of [-1, 1]) part(a + j * 0.59, 1.437, b, 0.043, 0.034, 1.31, steel)
      if (i === 1) glow(a, 1.29, b, 0.38, 0.014, 0.05, 0.18)
      if (i === cells.length - 1 && cells[i - 1].x !== a) {
        // A shielded work light spills onto the metal floor at the blind elbow.
        const dir = Math.sign(cells[i - 1].x - a)
        const u = a + dir * 0.48
        part(u, 1.266, b, 0.36, 0.097, 0.19, dark)
        glow(u, 1.204, b, 0.291, 0.036, 0.14, 0.48, 0xffdfa4)
        for (const edge of [-1, 1]) {
          part(a + dir * 0.35, 0.254, b + edge * 0.591, 0.5, 0.049, 0.019, 0xba832c)
          part(a + dir * 0.54, 0.254, b + edge * 0.574, 0.064, 0.052, 0.022, steel)
        }
      }
    }
    back(1.34, 0.714, 1.43)
    // A finished wall chase hides the metal trunk. Keep the same interior cells,
    // including elbow turns and the through-plane at the original coordinates.
    const end = cells[cells.length - 1],
      front = end.z + s * 0.73
    const left = Math.min(...cells.map((c) => c.x)) - 0.89,
      right = Math.max(...cells.map((c) => c.x)) + 0.89
    const rear = z - s * 0.29,
      length = Math.abs(front - rear),
      center = (front + rear) / 2
    const coat = l.level === 10 ? M.Concrete : material
    for (const v of [left + 0.083, right - 0.083])
      wall(v, h / 2, center, 0.166, h, length, color, coat)
    wall((left + right) / 2, h / 2, rear, right - left, h, 0.163, color, coat).gate = true
    for (const c of cells) {
      for (let a = left + 0.89; a < right - 0.88; a += 1.32) {
        if (
          !cells.some((p) => Math.abs(p.x - a) < 0.01 && Math.abs(p.z - c.z) < 0.01) &&
          !r.solids.some((b) => Math.abs(b.x - a) < 0.01 && Math.abs(b.z - c.z) < 0.01)
        ) {
          r.solids.push({ x: a, z: c.z, w: 1.24, d: 1.24, a: 0, h })
        }
      }
    }
    const width = 0.92,
      top = 1.055,
      sill = 0.133
    for (const [a, b] of [
      [left, end.x - width / 2],
      [end.x + width / 2, right],
    ]) {
      wall((a + b) / 2, h / 2, front, b - a, h, 0.152, color, coat)
      part((a + b) / 2, 0.052, front + s * 0.085, b - a, 0.104, 0.022, 0x594f3c, M.Plastic)
    }
    for (const [low, high] of [
      [0, sill],
      [top, h],
    ])
      part(end.x, (low + high) / 2, front, width, high - low, 0.152, color, coat, false, false)
    for (const d of [-1, 1]) {
      const a = end.x + d * 0.46
      part(a, 0.594, front, 0.052, 0.956, 0.192, 0x606157)
      part(a, 0.594, front + s * 0.104, 0.043, 0.976, 0.017, steel)
      for (const y of [0.166, 0.596, 1.02]) tube(a, y, front + s * 0.118, 0.014, 0.013, dark)
    }
    for (const y of [sill, top]) {
      part(end.x, y, front, 0.95, 0.048, 0.192, 0x55584f)
      part(end.x, y, front + s * 0.103, 0.958, 0.032, 0.017, steel)
    }
    for (let j = 0; j < 3; j++)
      part(end.x, 1.012 - 0.032 * j, front - 0.02 * s, 0.876, 0.012, 0.067, 0x464942)
    if (l.level === 10)
      part((left + right) / 2, h, center, right - left + 0.08, 0.1, length + 0.36, steel)
    r.solids.push({ x: end.x, z: front, w: width, d: 0.152, h: 0.01, a: 0, duct: true })
    return
  }
  if (k === 'ladder' || k === 'drop') {
    const ladder = k === 'ladder',
      lower = (s === 1) === ladder
    r.cuts.push({ x, z, w: 1.56, d: 1.8, ceiling: lower })

    if (lower && l.level === 10) {
      for (const d of [-1, 1]) {
        part(x + d * 1.14, h - 0.14, z, 0.72, 0.28, 3.2, steel, M.Concrete)
        part(x, h - 0.14, z + d * 1.25, 1.56, 0.28, 0.7, steel, M.Concrete)
        for (const b of [-1, 1])
          wall(x + d * 1.22, h / 2, z + b * 1.3, 0.25, h, 0.25, dark, M.Metal)
      }
    }
    if (ladder) {
      const top = lower ? Math.abs(l.offset) : 1.05
      const face = ladderFace(l)
      const rungSide = lower ? -face : face
      if (lower && l.extension) {
        const mid = (top + h) / 2
        for (const d of [-1, 1]) {
          part(x + d * 0.85, mid, z, 0.14, l.extension, 1.8, color, material, false, false)
          part(x, mid, z + d * 0.97, 1.84, l.extension, 0.14, color, material, false, false)
        }
        for (let q = h + 0.31; q < top; q += 1.46) {
          for (const d of [-1, 1]) part(x + d * 0.746, q, z, 0.064, 0.074, 1.79, steel)
          part(x, q, z - rungSide * 0.857, 1.56, 0.083, 0.075, steel)
        }
        glow(x, mid, z - rungSide * 0.84, 0.48, 0.081, 0.068, 0.86, 0xffd596)
      }
      // Bolted galvanized stringers, grip collars, grooved rungs and mounting feet.
      if (lower) wall(x, h / 2, z + rungSide * 0.99, 1.92, h, 0.18)
      else {
        // Guard the far rim. The hand grips and open approach share the near edge.
        wall(x, 0.11, z - face * 0.99, 1.84, 0.22, 0.18, steel, M.Metal)
        for (const y of [0.48, 0.93]) tube(x, y, z - face * 0.81, 0.056, 1.66, brass, 'x')
      }
      for (const d of [-1, 1]) {
        const a = x + d * 0.366
        const joints =
          lower && ladderShift(l, top / 2) ? [0, 0.92, 2.32, top - 2.32, top - 0.92, top] : [0, top]
        for (let j = 1; j < joints.length; j++) {
          const y0 = joints[j - 1],
            y1 = joints[j]
          const x0 = ladderShift(l, y0),
            x1 = ladderShift(l, y1)
          const rail = tube(
            a + (x0 + x1) / 2,
            (y0 + y1) / 2,
            z + rungSide * 0.62,
            0.076,
            Math.hypot(y1 - y0, x1 - x0) + 0.005,
            brass,
            'x',
          )
          rail.pitch = -Math.atan2(y1 - y0, x1 - x0)
        }
        for (let y = 0.19; lower && y < top; y += 0.85) {
          const mount = a + ladderShift(l, y)
          part(mount, y, z + rungSide * 0.77, 0.07, 0.064, 0.3, dark)
          part(mount, y, z + rungSide * 0.884, 0.17, 0.18, 0.038, steel)
          for (const side of [-1, 1])
            tube(mount + side * 0.057, y, z + rungSide * 0.85, 0.026, 0.036, brass)
          tube(mount, y, z + rungSide * 0.62, 0.091, 0.09, steel, 'y')
        }
        if (!lower) {
          // The hatch has no wall above the rim. Bolt a cantilever shoe to the deck.
          const foot = z + rungSide * 1.035
          part(a, 0.022, foot, 0.194, 0.046, 0.235, steel)
          part(a, 0.071, z + rungSide * 0.84, 0.086, 0.071, 0.476, dark)
          const brace = part(a, 0.159, z + rungSide * 0.796, 0.052, 0.047, 0.398, steel)
          brace.pitch = rungSide * 0.42
          tube(a, 0.17, z + rungSide * 0.62, 0.103, 0.269, brass, 'y')
          for (const dx of [-0.067, 0.067])
            for (const dz of [-0.078, 0.078]) {
              tube(a + dx, 0.048, foot + dz, 0.039, 0.008, dark, 'y')
              tube(a + dx, 0.058, foot + dz, 0.025, 0.016, brass, 'y')
            }
          tube(a, top - 0.207, z + rungSide * 0.62, 0.085, 0.401, dark, 'y')
          for (let j = 0; j < 9; j++)
            tube(a, top - 0.041 - j * 0.043, z + rungSide * 0.62, 0.092, 0.011, steel, 'y')
          tube(a, top, z + rungSide * 0.62, 0.097, 0.04, dark, 'y')
          for (const b of [-0.81, 0.79]) tube(x + d * 0.83, 0.47, z + b, 0.058, 0.94, brass, 'y')
          for (const y of [0.48, 0.93]) tube(x + d * 0.83, y, z, 0.055, 1.65, brass)
        }
      }
      for (let y = 0.24; lower && y < top - 0.05; y += 0.292) {
        const rung = x + ladderShift(l, y)
        tube(rung, y, z + rungSide * 0.611, 0.045, 0.772, steel, 'x')
        for (const d of [-1, 1])
          tube(rung + d * 0.312, y, z + rungSide * 0.611, 0.063, 0.037, dark, 'x')
        for (let j = -6; j <= 6; j++)
          tube(rung + j * 0.039, y, z + rungSide * 0.611, 0.047, 0.004, 0x515654, 'x')
      }
      if (lower) {
        part(x, h - 0.19, z + rungSide * 0.88, 0.59, 0.081, 0.094, dark)
        glow(x, h - 0.19, z + rungSide * 0.82, 0.54, 0.047, 0.052, 0.66)
      }
    }
    for (const d of [-1, 1]) {
      const y = lower ? h - 0.024 : 0.024
      part(x + d * 0.825, y, z, 0.09, 0.048, 1.95, steel)
      part(x, y, z + d * 0.934, 1.56, 0.048, 0.068, steel)
      if (!lower)
        for (let j = -5; j <= 5; j++)
          part(x + d * 0.824, 0.05, z + j * 0.158, 0.078, 0.007, 0.079, j % 2 ? brass : dark)
    }
    if (ladder || !lower)
      r.solids.push({ x, z, w: 1.63, d: 1.86, h: 0.05, a: 0, guard: true, gate: !ladder })
    return
  }
  if (l.returns) return switchback(r, l, material, color)
  if (k === 'stairs') {
    const first = r.boxes.length
    // Cross-level flights share a concrete liner. Rooms on adjacent
    // storeys of one level keep their original wall finish.
    const lining = l.level === l.to ? material : M.Concrete
    const linerColor = l.level === l.to ? color : 0xabaa97
    const exposed = l.storey !== undefined && s === 1
    const top = s === 1 ? (exposed ? 0.12 : h) : h + 2.38,
      base = s === 1 ? -2.38 : 0
    r.cuts.push({ x, z: z + s * 2.38, w: 2.35, d: 4.76, ceiling: s < 0 })
    for (const v of [-1, 1]) {
      wall(x + v * 1.275, (top + base) / 2, z + s * 2.38, 0.2, top - base, 4.76, linerColor, lining)
      if (exposed) {
        const u = x + v * 1.273
        for (let j = 0; j < 5; j++) {
          const q = z + 0.015 + j * 1.18
          tube(u, 0.56, q, 0.051, 0.94, brass, 'y')
          part(u, 0.135, q, 0.143, 0.03, 0.143, dark)
          for (const d of [-1, 1]) tube(u + d * 0.05, 0.152, q, 0.016, 0.016, steel, 'y')
        }
        for (const y of [0.554, 1.02]) tube(u, y, z + 2.38, 0.057, 4.79, brass)
      }
      const rail = part(
        x + v * 1.07,
        0.92 - s * 1.19,
        z + s * 2.38,
        0.061,
        0.061,
        // Keep the angled cylinder caps beyond the portal clipping plane.
        Math.hypot(4.76, 2.38) + 0.075,
        brass,
      )
      rail.pitch = -Math.atan(0.5)
      rail.round = true
      for (let j = 1; j <= 13; j += 3)
        part(
          x + v * 1.123,
          0.92 - s * j * 0.17,
          z + s * (4.76 - j * 0.34),
          0.144,
          0.045,
          0.059,
          steel,
        )
    }
    for (let j = 0; j < 14; j++) {
      const y = -s * (j + 0.5) * 0.17,
        b = z + s * (4.76 - (j + 0.5) * 0.34)
      // Keep the centre riser's face on the visible side of the cut.
      // The lower tread extends underneath so the back plate cannot show.
      const join = j === 13
      part(
        x,
        y - 0.105,
        b + (join && s === 1 ? 0.004 : 0),
        2.35,
        0.21,
        join && s === -1 ? 0.353 : 0.341,
        0xbbbbad,
        M.Concrete,
      )
      part(x, y + 0.003, b + 0.14, 2.35, 0.008, 0.035, dark)
    }
    if (s < 0) {
      part(x, top, z - 2.38, 2.35, 0.14, 4.76, steel)
      part(x, h + 1.19, z - 4.7, 2.35, 2.38, 0.12, color, material)
    }
    back(2.75, (top + base) / 2, top - base)
    if (exposed) {
      for (const y of [0.554, 1.02]) tube(x, y, z, 0.057, 2.55, brass, 'x')
      for (const side of [-1, 1]) {
        for (const j of [4, 10]) {
          const b = z + 4.76 - j * 0.34
          part(x + side * 1.167, 0.33 - j * 0.17, b, 0.03, 0.14, 0.296, dark)
          glow(x + side * 1.145, 0.33 - j * 0.17, b, 0.019, 0.057, 0.237, 0.145, 0xffd792)
        }
      }
    } else {
      const mount = s < 0 ? top - 0.12 : h - 0.08
      part(x, mount + 0.042, z + s * 2.4, 0.73, 0.079, 0.18, dark)
      glow(x, mount, z + s * 2.4, 0.64, 0.046, 0.12, 0.84)
    }
    // Align both halves with the lower landing for texture mapping.
    for (let i = first; i < r.boxes.length; i++) r.boxes[i].stairSide = s === 1 ? 1 : -1
    return
  }
  // Odd doors, unstable wallpaper and the lift share a masonry surround.
  const lift = k === 'lift',
    w = lift ? 2.2 : 1.5,
    H = lift ? 2.44 : 2.18
  for (const d of [-1, 1]) {
    wall(x + d * (w / 2 + 0.44), h / 2, z, 0.88, h, 0.38)
    if (k !== 'wall') {
      part(
        x + d * (w / 2 + 0.035),
        H / 2,
        z + s * (lift ? 0.1 : 0.145),
        0.117,
        H,
        lift ? 0.38 : 0.29,
        lift ? steel : 0x502c21,
        lift ? M.Metal : M.Wood,
      )
      part(x + d * (w / 2 + 0.1), H / 2, z + s * 0.292, 0.024, H, 0.042, brass)
    }
  }
  part(x, (h + H) / 2, z, w, h - H, 0.38, color, material, false, false)
  if (k === 'wall') {
    part(x, H / 2, z - s * 0.012, w, H, 0.019, 0xfff0c4, material, false, false)
    for (let j = 0; j < 13; j++)
      part(
        x + 0.72 - 0.013 * Math.sin(j),
        0.08 + j * 0.166,
        z - s * 0.002,
        0.018,
        0.17,
        0.011,
        0x4d4133,
      )
  } else {
    part(x, H, z + s * (lift ? 0.1 : 0.149), w + 0.244, 0.1, lift ? 0.394 : 0.298, dark)
    if (lift) {
      for (const d of [-1, 1]) {
        // Negative emission tags identify sliding panels to the metal vertex shader.
        const leaf = part(
          x + d * 1.55,
          1.184,
          z + 2.536,
          1.103,
          2.37,
          0.065,
          0x96998e,
          M.Metal,
          false,
          false,
        )
        leaf.power = -3 - d
        const seal = part(
          x + d * 1.013,
          1.18,
          z + 2.49,
          0.034,
          2.36,
          0.073,
          0x353532,
          M.Metal,
          false,
          false,
        )
        seal.power = leaf.power
        wall(x + d * 1.147, 1.22, z + 1.33, 0.094, 2.44, 2.63, steel, M.Metal)
        for (const y of [0.16, 0.87, 2.21])
          part(x + d * 1.065, y, z + 1.33, 0.074, 0.086, 2.61, dark)
        part(x + d * 1.12, 1.24, z + 2.68, 0.28, 2.48, 0.14, dark)
      }
      part(x, 0.018, z + 1.385, 2.2, 0.035, 2.57, dark, M.Plastic)
      part(x, 2.41, z + 1.35, 2.43, 0.11, 2.65, dark)
      glow(x, 2.33, z + 1.37, 1.54, 0.048, 1.58, 1.5)
      part(x, 1.2, z + 0.133, 0.016, 2.4, 0.021, dark)
      for (const d of [-1, 1]) {
        part(x + d * 0.55, H / 2, z, 0.1099 * 10, H, 0.24, 0xa9aaa4)
        part(x + d * 0.54, 0.23, z + s * 0.124, 1.064, 0.036, 0.012, dark)
      }
      part(x + 0.89, 1.16, z + s * 0.208, 0.19, 0.42, 0.04, dark)
      for (const y of [1.09, 1.23]) tube(x + 0.89, y, z + s * 0.233, 0.083, 0.03, brass)
      glow(x, 2.56, z + s * 0.205, 0.34, 0.067, 0.026, 0.91, brass)
    } else {
      // The portal displays both levels. Only the positive half owns the
      // open slab. Its hinge sits just clear of the casing on that side.
      if (s === 1) {
        const a = x - 0.673,
          b = z + 1.008
        wall(a, 1.064, b, 0.056, 2.1, 1.408, 0x623723, M.Wood)
        for (const face of [-1, 1]) {
          for (const y of [0.504, 1.586]) {
            part(a + face * 0.031, y, b, 0.009, 0.784, 1.112, 0x72432b, M.Wood)
            for (const edge of [-1, 1]) {
              part(a + face * 0.035, y + edge * 0.403, b, 0.017, 0.025, 1.159, 0x8c5434, M.Wood)
              part(a + face * 0.035, y, b + edge * 0.568, 0.017, 0.799, 0.024, 0x854929, M.Wood)
            }
          }
          const knob = b + 0.599
          part(a + face * 0.036, 1.016, knob, 0.014, 0.203, 0.075, 0x886439)
          tube(a + face * 0.052, 1.03, knob, 0.068, 0.018, brass, 'x')
          tube(a + face * 0.076, 1.03, knob, 0.026, 0.052, 0x896739, 'x')
          part(a + face * 0.109, 1.03, knob, 0.063, 0.061, 0.063, brass).sphere = true
          tube(a + face * 0.046, 0.96, knob, 0.015, 0.009, dark, 'x')
          for (const y of [0.935, 1.097]) tube(a + face * 0.045, y, knob, 0.007, 0.006, brass, 'x')
        }
        for (const y of [0.231, 1.083, 1.907]) {
          part(a - 0.031, y, z + 0.336, 0.009, 0.117, 0.114, 0x947244)
          tube(a - 0.031, y, z + 0.299, 0.025, 0.133, brass, 'y')
        }
      }
      // Equal hinge clearance on approach prevents a sideways collision
      // correction when walking through from the unhinged side.
      r.solids.push({ x: x - 0.675, z: z + s * 0.16, w: 0.086, d: 0.34, a: 0, h: 2.12 })
      part(x, 2.4, z + s * 0.199, 0.415, 0.139, 0.054, 0x4d4431)
      glow(x, 2.4, z + s * 0.245, 0.33, 0.08, 0.087, 0.95, 0xf6c281)
    }
  }
  back(w + 1, H / 2, H)
}
