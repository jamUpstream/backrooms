import { parcel } from '../gen/loose'
import { builder } from '../gen/build'
import { M, type Room, random } from '../gen/types'
import { basinRadius, basinSteps, stepCenter, shallowDrain, type Well } from './layout'

// All coordinates are local to the twelve metre cell until room() bakes its origin.
export function excavate(r: Room, w: Well) {
  const { part, tube, glow } = builder(r),
    rng = random(w.code),
    base = w.pool ? -0.5 : 0.018,
    bed = -w.depth,
    span = base - bed,
    lining = w.pool ? M.Tile : M.Concrete,
    color = w.pool ? 0x97c6c3 : 0x646653
  const { m: finish, color: paint } = r.boxes[0]
  r.boxes[0].waterDepth = w.depth
  if (!w.pool) r.boxes[0].m = M.Water
  for (const b of r.boxes)
    if (w.pool && b.h > 1.6 && Math.abs(b.y - b.h * 0.5) < 0.01) {
      b.h -= base
      b.y += base / 2
    }
  const tile = (
    x: number,
    y: number,
    z: number,
    a: number,
    h: number,
    b: number,
    col = color,
    m = lining,
  ) => part(x, y, z, a, h, b, col, m, false, false)
  const width = 2 * basinRadius
  // Stop the lining at floor level where the separate coping begins.
  const wallTop = w.pool ? base : 0
  tile(6, bed, 6, width, 0, width)
  for (const side of [-1, 1]) {
    const u = 6 + side * (basinRadius + 0.05)
    tile(u, (wallTop + bed) / 2, 6, 0.1, wallTop - bed, width)
    tile(6, (wallTop + bed) / 2, u, width + 0.2, wallTop - bed, 0.1)
    if (w.pool) {
      tile(6 + 5.4 * side, base, 6, 1.2, 0, 12)
      tile(6, base, 6 + 5.4 * side, width, 0, 1.2)
    } else {
      // Continue the adjoining floor at zero height. Only the narrow coping
      // rises above it. Keep the ladder bolts on that strip.
      tile(6 + 5.4 * side, 0, 6, 1.2, 0, 12, paint, finish)
      tile(6, 0, 6 + 5.4 * side, width, 0, 1.2, paint, finish)
      const edge = 6 + side * (basinRadius + 0.2)
      tile(edge, base / 2, 6, 0.4, base, width + 0.8)
      tile(6, base / 2, edge, width, base, 0.4)
    }
    tile(6 + 2.35 * side, bed + 0.008, 6, 0.13, 0, 9.56, 0x14393d)
    tile(6 + 2.35 * side, bed + 0.01, 2.1, 1.19, 0, 0.105, 0x14393d)
    for (const z of [3, 9]) {
      part(6 + 4.74 * side, base - 0.78, z, 0.124, 0.32, 0.69, 0x1a292b)
      glow(6 + 4.68 * side, base - 0.78, z, 0.032, 0.21, 0.56, 1.54, w.pool ? 0x90fbff : 0xc7a761)
    }
    // The deck can itself be submerged. Return the handrail to a deck socket
    // and attach the stringer to the vertical lining only below the rim.
    const x = 3 + 0.32 * side,
      rim = 6 - basinRadius,
      rail = 1.43,
      radius = 0.26,
      foot = rail - 2 * radius,
      bend = base + 0.6,
      steel = 0x859595
    part(x, bend, rail - radius, radius, radius, radius, steel).profile = 'poolRail'
    for (const z of [foot, rail]) {
      const bottom = z === foot ? base : bed
      tube(x, (bend + bottom) / 2, z, 0.057, bend - bottom, steel, 'y')
      tube(x, bend, z, 0.065, 0.062, 0xb3bdb8, 'y')
    }
    tube(x, base + 0.012, foot, 0.154, 0.026, 0x4f605b, 'y')
    tube(x, base + 0.043, foot, 0.087, 0.06, steel, 'y')
    for (const dx of [-0.058, 0.058]) tube(x + dx, base + 0.028, foot, 0.017, 0.011, 0xb3bdb8, 'y')
    const intervals = Math.ceil((span - 0.5) / 2.2)
    for (let i = 0; i <= intervals; i++) {
      const y = bed + 0.2 + ((span - 0.5) * i) / intervals
      tube(x, y, (rim + rail) / 2, 0.048, rail - rim, steel)
      tube(x, y, rim + 0.014, 0.134, 0.032, 0x4f605b)
      tube(x, y, rail, 0.072, 0.078, 0xc1c7bc, 'y')
    }
    for (const z of [3.4, 8.6]) {
      const y = r.h - 0.17
      part(6 + side * 2.8, y + 0.066, z, 2.13, 0.124, 0.52, 0x384848)
      glow(
        6 + side * 2.8,
        y,
        z,
        1.94,
        0.022,
        0.39,
        r.storey === -1 ? 0.39 : 2.45,
        w.pool ? 0xb4ecff : 0xffdb94,
      )
    }
  }
  for (let y = base - 0.16; y > bed + 0.02; y -= 0.32) {
    tube(3, y, 1.43, 0.036, 0.66, 0x849490, 'x')
    tube(3, y, 1.43, 0.044, 0.45, 0x324541, 'x', M.Plastic)
  }
  for (let k = 0; k < basinSteps.count; k++) {
    const y = wallTop - basinSteps.rise * (k + 1)
    const z = 6 + stepCenter(k)
    tile(6, (y + bed) / 2, z, basinSteps.width, y - bed, basinSteps.run)
    tile(6, y + 0.004, z - 0.15, basinSteps.width, 0, 0.066, 0x244f55)
  }
  if (shallowDrain(w)) {
    part(8.8, -0.49, 0.74, 0.83, 0.02, 0.69, 0x152123)
    for (let m = -4; m <= 4; m++) part(8.8 + m * 0.087, -0.47, 0.74, 0.032, 0.021, 0.68, 0x545b50)
  }
  part(8.8, bed + 0.02, 6, 0.96, 0.04, 0.96, 0x182121)
  for (let k = -5; k <= 5; k++) part(8.8 + k * 0.084, bed + 0.05, 6, 0.041, 0.028, 0.94, 0x56615d)
  for (const side of [-1, 1]) {
    part(8.8 + side * 0.47, bed + 0.054, 6, 0.062, 0.042, 1, 0x69736d)
    part(8.8, bed + 0.054, 6 + side * 0.47, 0.88, 0.042, 0.062, 0x69736d)
    for (const z of [5.56, 6, 6.44])
      tube(8.8 + side * 0.47, bed + 0.08, z, 0.029, 0.015, 0x342d20, 'y', M.Rust)
    part(8.8, bed + 0.041, 6 + side * 0.185, 0.904, 0.028, 0.042, 0x343d36)
  }
  for (let k = 0; k < 8; k++) {
    const x = 2 + rng() * 1.8,
      z = 3 + rng() * 6
    // Lost bottles, barred soap cases and a dropped key ring on the basin floor.
    const a = rng() * 6
    if (k % 3 === 0) {
      const cap = k === 0 ? 0xb34c31 : 0x225052
      tube(x, bed + 0.049, z, 0.096, 0.171, 0x97a796, 'z', M.Plastic).a = a
      tube(x, bed + 0.049, z, 0.098, 0.088, cap, 'z', M.Plastic).a = a
      tube(
        x + 0.104 * Math.sin(a),
        bed + 0.049,
        z + 0.104 * Math.cos(a),
        0.044,
        0.044,
        0xdbd8ac,
        'z',
        M.Plastic,
      ).a = a
      tube(
        x + 0.128 * Math.sin(a),
        bed + 0.049,
        z + 0.128 * Math.cos(a),
        0.051,
        0.023,
        cap,
        'z',
        M.Plastic,
      ).a = a
    } else if (k % 3 === 1) {
      part(x, bed + 0.025, z, 0.105, 0.048, 0.163, 0x54352a, M.Plastic).a = a
      part(x, bed + 0.055, z, 0.108, 0.018, 0.166, 0xb68e4b, M.Plastic).a = a
      for (let m = -2; m <= 2; m++)
        part(
          x + 0.022 * m * Math.sin(a),
          bed + 0.064,
          z + 0.022 * m * Math.cos(a),
          0.08,
          0.002,
          0.009,
          0x473f29,
        ).a = a
    } else {
      tube(x, bed + 0.01, z, 0.058, 0.009, 0xb19054, 'y')
      part(
        x + 0.046 * Math.sin(a),
        bed + 0.01,
        z + 0.046 * Math.cos(a),
        0.017,
        0.009,
        0.086,
        0xa27a41,
      ).a = a
      part(
        x + 0.081 * Math.sin(a),
        bed + 0.01,
        z + 0.081 * Math.cos(a),
        0.032,
        0.009,
        0.013,
        0xa27a41,
      ).a = a
    }
  }
  if (w.pool) {
    const hue = r.storey === -2 ? 0xbb382a : r.storey === 2 ? 0xef9a4a : 0x2f7181
    for (const side of [-1, 1]) {
      for (const d of [0.54, 0.76]) tile(6 + 4.789 * side, -d, 6, 0.024, 0.087, 9.53, hue)
      for (let m = 0; m < 12; m++)
        tile(6 + side * 4.79, -1.4 - m * 0.36, 6, 0.022, 0.033, m % 3 === 0 ? 0.55 : 0.24, hue)
    }
    if (r.storey === 1)
      for (let n = 0; n < 4; n++) {
        part(5.97, r.h - 0.13, 2.4 + 2.36 * n, 2.52, 0.16, 2.24, 0x405053)
        glow(5.97, r.h - 0.224, 2.4 + 2.36 * n, 2.39, 0.044, 2.09, 1.73, 0xfffdda)
      }
  } else {
    const stripe = r.level === 3 ? 0xedaf42 : r.level === 6 ? 0xcc4632 : 0x4c898a
    for (const side of [-1, 1]) {
      tile(6 + 4.79 * side, -0.52, 6, 0.02, 0.28, 9.58, stripe)
      if (r.level === 5 || r.level === 6)
        for (let n = 0; n < 4; n++)
          tube(
            6 + side * (2.6 + 0.36 * n),
            r.h - 0.42,
            6,
            0.19,
            11.99,
            n === 1 ? stripe : 0x634635,
            'z',
            M.Rust,
          )
      if (r.level === 3)
        for (let n = 0; n < 8; n++)
          tile(
            6 + side * (basinRadius + 0.12),
            base + 0.002,
            1.8 + 1.2 * n,
            0.094,
            0,
            0.66,
            0xfed878,
          )
    }
    for (const side of [-1, 1]) {
      tile(6 + 4.789 * side, -0.23, 6, 0.025, 0.14, 9.56, 0x7f492e, M.Rust)
      tube(6 + 4.59 * side, -1.24, 6, 0.22, width + 0.02, 0x7d4325, 'z', M.Rust)
      for (let n = 0; n < 6; n++) {
        const z = 2 + n * 1.6
        tube(6 + 4.59 * side, -1.24, z, 0.27, 0.08, 0x503b2c)
        part(6 + 4.75 * side, -1.24, z, 0.116, 0.11, 0.068, 0x503b2c)
      }
    }
    for (let n = 0; n < 2; n++) {
      const start = r.boxes.length
      part(8 + n * 0.86, 0.28, 3, 0.58, 0.46, 0.5, n ? 0x664225 : 0x9b805c, M.Wood)
      part(8 + n * 0.86, 0.516, 3, 0.084, 0.014, 0.5, 0xbaa073, M.Plastic)
      parcel(r, start, n ? 'crate' : 'carton')
    }
    // Collapsed desk and legs in the silt.
    part(3.2, bed + 0.67, 5, 0.81, 0.07, 1.68, 0x694728, M.Wood)
    for (const x of [2.89, 3.51])
      for (const z of [4.32, 5.68]) tube(x, bed + 0.33, z, 0.053, 0.66, 0x744e39, 'y')
  }
  if (w.tube) {
    const y = bed + 2.12
    tile(6, y + 0.125, 6, 2.72, 0.25, 5.8, 0x405659)
    for (const sign of [-1, 1]) {
      for (const z of [3.26, 4.9, 7.1, 8.74]) {
        tile(6 + 1.3 * sign, bed + 1.06, z, 0.12, 2.12, 0.2, 0x34474a)
      }
      for (let k = 0; k < 5; k++)
        glow(6 + sign, bed + 0.048, 3.56 + k * 1.18, 0.102, 0.05, 0.4, 0.63, 0x4ef6d9)
      tile(6 + 0.935 * sign, y - 0.318, 6, 0.12, 0.636, 2, 0x34474a)
      tile(6, y - 0.318, 6 + 0.94 * sign, 1.78, 0.636, 0.12, 0x34474a)
    }
    tile(6, y - 0.68, 6, 1.77, 0, 1.77, 0x95c7c4, M.Glazing)
    glow(6, y - 0.042, 6, 0.63, 0.038, 0.19, 0.72, 0xffde8a)
    glow(6, bed + 0.95, 1.236, 1.96, 0.14, 0.042, 1.36, 0x73ffda)
  }
}
