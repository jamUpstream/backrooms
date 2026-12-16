import { housing } from './ceiling'
import { builder } from './build'
import { M, hash, random, SIZE, SPAWN, type Room } from './types'
import { featureSide, landing, shaftOpening, type Wing } from './routes'

// Coordinates are local metres. Keep a clear perimeter and centre path so
// the same boundary contract works with a changed floor or ceiling profile.
export function yellow(r: Room, style: Exclude<Wing, 'classic'>, seed: number) {
  const { part, tube, glow } = builder(r),
    { h } = r
  const rnd = random(hash(seed ^ 0x6b3e, r.x, r.z))
  const cream = 0xede0ac,
    paint = 0xf1de97,
    gold = 0xa48647,
    brown = 0x553b24,
    ink = 0x27241c
  const wall = (
    x: number,
    z: number,
    w: number,
    d: number,
    height = h,
    color = paint,
    m = M.Paper,
  ) => {
    part(x, height / 2, z, w, height, d, color, m, true, false)
    part(x, 0.065, z, w + 0.032, 0.13, d + 0.032, cream, M.Plastic)
    part(x, 0.139, z, w + 0.038, 0.014, d + 0.038, 0xbca979)
    if (height < h - 0.03) part(x, height + 0.021, z, w + 0.067, 0.042, d + 0.067, cream, M.Plastic)
  }
  const downlight = (x: number, y: number, z: number, s: number, power: number) => {
    housing(r, x, z, Math.min(h, y + 0.125), y - 0.01, s, 0.235)
    glow(x, y, z, s, 0.02, 0.235, power, 0xffebbc)
  }
  if (style === 'arcade') {
    // Open scalloped sales counter with a continuous lower wall.
    const x = featureSide(seed, r.x, r.z, style) < 0 ? 3.56 : 8.44
    wall(x, 6, 0.25, 8.94, 1.03, 0xe9d8af, M.Plastic)
    for (let i = 0; i <= 5; i++) {
      const z = 1.65 + i * 1.74
      part(x, (h + 1.05) / 2, z, 0.249, h - 1.05, 0.24, cream, M.Plastic, false, false)
      part(x, 1.75, z, 0.29, 0.145, 0.29, 0xcfba86)
      if (i === 5) break
      const b = part(
        x,
        (h + 1.81) / 2,
        z + 0.87,
        0.248,
        h - 1.81,
        1.5,
        cream,
        M.Plastic,
        false,
        false,
      )
      b.arch = 0.59
      part(x, 1.084, z + 0.87, 0.35, 0.026, 1.492, 0xbc9a66, M.Wood)
    }
    for (const side of [-1, 1]) part(x + side * 0.147, 2.57, 6, 0.054, 0.104, 8.94, 0xd7c393)
    for (const z of [2.1, 5.1, 8.1]) downlight(x < 6 ? 1.88 : 10.12, h - 0.125, z, 1.07, 0.52)
  }
  if (style === 'atrium') {
    // Two upper rings with tiled soffits and recessed bays beyond a parapet.
    for (let side = 0; side < 4; side++) {
      const across = side < 2,
        sign = side % 2 ? 1 : -1
      function rail(
        u: number,
        y: number,
        v: number,
        w: number,
        dy: number,
        d: number,
        c: number,
        m = M.Plastic,
        baked = false,
      ) {
        const a = 6 + sign * (6 - v)
        return part(
          across ? u : a,
          y,
          across ? a : u,
          across ? w : d,
          dy,
          across ? d : w,
          c,
          m,
          false,
          !baked,
        )
      }
      for (const y of [3.09, 6.18]) {
        rail(6, y, 0.87, across ? 11.98 : 8.64, 0.21, 1.69, 0xbba366, M.Ceiling, true)
        rail(6, y + 0.47, 1.64, across ? 8.88 : 8.51, 0.81, 0.178, paint, M.Paper, true)
        rail(6, y + 0.906, 1.64, across ? 8.96 : 8.53, 0.068, 0.24, cream)
        rail(6, y - 0.035, 1.731, across ? 8.78 : 8.5, 0.176, 0.038, 0x916735)
        for (let j = 0; j < 4; j++) {
          const u = 2.73 + j * 2.18
          rail(
            u,
            y + 1.55,
            0.27,
            2.16,
            2.91,
            0.155,
            j % 2 === 0 ? 0xa88a4e : 0xd0ae60,
            M.Paper,
            true,
          )
          if (j % 3 === 0) {
            rail(u, y + 1.156, 0.42, 0.96, 2.097, 0.178, 0x392818, M.Wood, true)
            rail(u + 0.336, y + 1.1, 0.535, 0.084, 0.156, 0.06, gold)
            rail(u, y + 2.225, 0.49, 1.046, 0.071, 0.077, 0x754926)
          }
          if (j === 1 || j === 3) {
            const v = 6 + sign * 4.89
            const soffit = y > 5 ? h : y + 3.09 - 0.105
            rail(u, soffit - 0.056, 1.11, 1.14, 0.109, 0.248, ink)
            glow(
              across ? u : v,
              soffit - 0.119,
              across ? v : u,
              across ? 1.05 : 0.17,
              0.022,
              across ? 0.17 : 1.05,
              1.16,
              0xffeca1,
            )
          }
        }
      }
      for (let i = 1; i < 4; i++)
        rail(1.64 + i * 2.18, 6.22, 1.61, 0.196, 6.26, 0.21, cream, M.Plastic, true)
    }
    for (const x of [1.64, 10.36])
      for (const z of [1.64, 10.36]) wall(x, z, 0.466, 0.466, h, cream, M.Plastic)
    for (const x of [3.2, 8.8]) for (const z of [1.19, 10.81]) downlight(x, 2.942, z, 0.96, 1.52)
  }
  if (style === 'shafts' || style === 'pitfield') {
    const field = style === 'pitfield'
    const opening = shaftOpening(seed, r.x, r.z, r.storey)
    const centers = field ? [2.15, 4.68, 7.32, 9.85] : [3.13, 8.87]
    const width = field ? 1.69 : 2.84
    const roll = hash(seed ^ 0x591, r.x, r.z)
    // Preserve the north-south aisle and perimeter. Every fourth well
    // in the field is a passage, in a different column on each row.
    for (const [i, x] of centers.entries())
      for (const [j, z] of centers.entries()) {
        const cz = field ? z : j ? 8.88 : 3.12
        const to = field
          ? (i + 3 * j + roll) % 4 === 0
            ? landing(seed, r.x, r.z, hash(roll, i, j), 0, r.storey ?? 0)
            : undefined
          : opening?.x === x && opening.z === cz
            ? opening.landing
            : undefined
        const fatal = field
          ? !to
          : !!opening &&
            opening.x !== x &&
            opening.z !== cz &&
            Math.hypot(r.x * SIZE + x - SPAWN.x, r.z * SIZE + cz - SPAWN.z) > 52
        const depth = to || fatal ? 20 : 6.8
        r.cuts.push({ x, z: cz, w: width, d: width, ceiling: false })
        r.solids.push({
          x,
          z: cz,
          w: width + 0.18,
          d: width + 0.18,
          h: 0.22,
          a: 0,
          guard: true,
          plunge: to,
          fatal,
        })
        for (const side of [-1, 1]) {
          const delta = side * (width / 2 + 0.045)
          const collar = (
            y: number,
            w: number,
            h: number,
            paint: number,
            m = M.Wood,
            detail = true,
          ) => {
            part(x + delta, y, cz, w, h, width, paint, m, false, detail)
            part(x, y, cz + delta, width + 0.18, h, w, paint, m, false, detail)
          }
          collar(-depth / 2, 0.09, depth, field ? 0xc5a26b : 0xb08d48, M.Paper, false)
          if (!to && !fatal) collar(0.074, 0.097, 0.148, 0x887043)
          else {
            collar(0.002, 0.089, 0.008, 0x664322)
            collar(-0.047, 0.12, 0.091, 0x987342, M.Concrete)
            collar(-0.165, 0.15, 0.044, 0xb09b76, M.Concrete)
            collar(-0.74, 0.19, 0.102, 0x927044, M.Concrete)
          }
          for (const y of field
            ? [-1.6, -5.2]
            : to || fatal
              ? [-1.87, -4.29, -7.81, -11.42, -15.03]
              : [-1.87, -4.29])
            collar(y, 0.17, 0.18, 0x563916)
        }
        part(x, -depth, cz, width, 0.1, width, 0x090908, M.Concrete, false, false)
      }
    if (field)
      for (const x of [3.4, 8.6]) {
        part(x, h - 0.138, 6, 0.33, 0.27, 11.9, 0xc4aa5c, M.Paper, false, false)
        for (const z of [3.42, 8.58]) glow(x, h - 0.298, z, 0.54, 0.055, 1.2, 1.8, 0xfff4c4)
      }
  }
  if (style === 'colonnade') {
    const step = 2.51 + 0.24 * rnd()
    for (const x of [1.87, 4.26, 7.74, 10.13]) {
      const w = 0.41 + 0.23 * rnd()
      for (let i = 0; i < 4; i++) {
        const z = 6 + (i - 1.5) * step
        wall(x, z, w, w, h, 0xf5dc79)
        part(x, h - 0.128, z, w + 0.124, 0.242, w + 0.124, cream, M.Plastic)
        part(x, 0.92, z, w + 0.043, 0.047, w + 0.043, cream)
      }
    }
  }
  if (style === 'showroom') {
    for (const [x, z, w, d] of [
      [2.62, 3.4, 2.46, 0.19],
      [4.45, 7.8, 0.22, 4.21],
      [8.91, 5.4, 3.62, 0.19],
      [9.72, 8.92, 0.48, 0.54],
    ]) {
      wall(x, z, w, d, h, 0xffed91)
      part(x, 0.91, z, w + 0.045, 0.06, d + 0.045, cream)
      part(x, 0.961, z, w + 0.038, 0.029, d + 0.038, 0xe4ca82)
    }
    for (const x of [1.62, 10.38])
      part(x, h - 0.187, 6, 1.71, 0.374, 11.8, cream, M.Ceiling, false, false)
  }
  if (style === 'blackout') {
    const red = 0xb74d2e
    for (const x of [4.35, 7.65]) {
      wall(x, 6, 0.23, 8.92, h, red, M.Brocade)
      part(x, 1.03, 6, 0.27, 0.111, 8.93, brown, M.Wood)
      part(x, 1.106, 6, 0.28, 0.027, 8.94, gold)
    }
    for (const x of [4.59, 7.41]) {
      const z = x < 6 ? 3.46 : 8.54
      const side = x < 6 ? 1 : -1
      const wallX = x - side * 0.125
      part(
        wallX + side * 0.087,
        1.98,
        z,
        0.264,
        0.402,
        0.174,
        ink,
        M.Metal,
        false,
        true,
        (side * Math.PI) / 2,
      ).profile = 'bulkheadLamp'
      glow(wallX + side * 0.112, 1.98, z, 0.081, 0.32, 0.216, 0.93, 0xff3d14, 4.3).power = 1.46
      // The lens sits under the cage. Keep the original room light probe.
      r.lamps[r.lamps.length - 1].x = x + side * 0.137
    }
    // The adjacent ceiling tiles at 2.1, 9.3 or 10.5 can hold fluorescent panels.
    for (const z of [2.7, 9.9]) {
      part(6, h - 0.15, z, 0.639, 0.302, 0.184, ink).profile = 'redLantern'
      glow(6, h - 0.15, z, 0.552, 0.16, 0.148, 0.54, 0xff4513, 2.4).power = 1.22
    }
  }
  if (style === 'shutters') {
    for (const x of [2.22, 9.78]) {
      const side = x < 6 ? 1 : -1
      wall(x, 6, 0.31, 8.86, h, 0xcdba7a)
      for (const z of [3.22, 6, 8.78]) {
        const a = x + side * 0.19
        part(a, 1.23, z, 0.088, 2.46, 2.35, 0x5c5b4c)
        for (let j = 0; j < 30; j++)
          part(a + side * 0.055, 0.054 + j * 0.08, z, 0.086, 0.068, 2.336, 0x9f9880)
        for (const v of [-1, 1])
          part(a + side * 0.084, 1.24, z + v * 1.194, 0.147, 2.48, 0.121, brown)
        part(a, 2.53, z, 0.35, 0.28, 2.54, cream)
        part(a + side * 0.14, 0.22, z, 0.027, 0.09, 0.343, ink)
        tube(a + side * 0.155, 0.206, z, 0.045, 0.242, gold)
      }
    }
  }
  if (style === 'manila') {
    // A deserted records annex. Keep the reference aisle through the middle.
    const x = featureSide(seed, r.x, r.z, style) < 0 ? 3.25 : 8.75
    rnd() // Keep the original sequence for the notice board and papers.
    r.boxes[0].color = 0x9b7450
    wall(x, 2.2, 3.86, 0.223, h, 0xe5bd82, M.Plastic)
    part(x, 1.523, 2.328, 2.551, 1.25, 0.069, brown, M.Wood)
    part(x, 1.523, 2.367, 2.43, 1.126, 0.018, 0x775130, M.Fabric)
    for (let i = 0; i < 8; i++) {
      const u = x - 1 + i * 0.285,
        y = 1.32 + 0.419 * rnd()
      part(u, y, 2.38, 0.208, 0.297, 0.005, cream, M.Plastic)
      tube(u, y + 0.13, 2.389, 0.016, 0.015, 0x7d2621)
      for (let j = 0; j < 5; j++)
        part(u, y + 0.09 - j * 0.021, 2.384, 0.096 + 0.061 * rnd(), 0.005, 0.002, 0x7e725c)
    }
    r.solids.push({ x, z: 6, w: 2.37, d: 3.67, a: 0, h: 0.96 })
    part(x, 0.758, 6, 1.43, 0.074, 3.63, 0x86522c, M.Wood, false, false)
    for (const s of [-1, 1]) {
      part(x, 0.352, 6 + s * 1.37, 1.13, 0.704, 0.102, brown, M.Wood)
      for (const z of [4.77, 6, 7.23]) {
        const a = x + s * 0.91
        part(a, 0.451, z, 0.49, 0.07, 0.46, brown, M.Wood)
        part(a + s * 0.222, 0.745, z, 0.06, 0.49, 0.455, 0x73492b, M.Wood)
        for (const dx of [-0.2, 0.2])
          for (const dz of [-0.19, 0.19]) tube(a + dx, 0.21, z + dz, 0.031, 0.42, ink, 'y')
        for (let j = 0; j < 4; j++)
          part(
            x + s * 0.369,
            0.798 + j * 0.004,
            z,
            0.298,
            0.003,
            0.214,
            j % 2 ? cream : 0xc59e65,
            M.Plastic,
            false,
            true,
            0.13 * rnd(),
          )
      }
    }
    downlight(x, h - 0.081, 6, 1.14, 1.23)
  }
}
