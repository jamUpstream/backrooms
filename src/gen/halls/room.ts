import { loose } from '../loose'
import { sublevel } from '../sublevels'
import { plantBed } from '../garden'
import { builder } from '../build'
import { hash, M, random, type Room } from '../types'
import { borders, fixture, reference, surfaces, finishes, type Hall } from './layout'
export function gallery(r: Room, a: Hall, neighbors: number[]) {
  const { x: i, z: j, level: l = 0 } = r
  r.hall = true
  const h = (r.h = a.h)
  const { part, tube, glow } = builder(r)
  const zone = sublevel(l, r.storey ?? 0)?.key
  const dark = l === 9 && zone !== 'snack'
  const [floor, base, wall, paint, trim, bulb] =
    (zone && finishes[zone]) || surfaces[l] || reference
  const key = hash(a.id ^ l ^ Math.imul(r.storey ?? 0, 6031), i, j),
    rng = random(key)
  const pool = l === 1,
    garage = l === 3,
    office = l === 2 || l === 7
  const concrete = garage || l === 4 || l === 5 || l === 6 || l === 9 || l === 10
  const solid = (x: number, z: number, w: number, d: number, height: number, c = paint, m = wall) =>
    part(x, height / 2, z, w, height, d, c, m, true, false)
  part(6, 0, 6, 12, 0, 12, base, floor, false, false)
  part(
    6,
    h,
    6,
    12,
    0,
    12,
    pool ? 0xd7f7ff : concrete ? 0x887e74 : 0xdad3bf,
    pool ? M.Tile : concrete ? M.Concrete : M.Ceiling,
    false,
    false,
  )
  for (const { side, gap } of borders(a, i, j)) {
    const horizontal = side % 2 === 0
    const height = Math.max(h, neighbors[side])
    const line = (
      t: number,
      y: number,
      inset: number,
      w: number,
      H: number,
      d: number,
      c: number,
      m: M,
      collision = false,
      detail = false,
    ) => {
      const edge = side === 1 || side === 2 ? 12 - inset : inset
      return part(
        horizontal ? t : edge,
        y,
        horizontal ? edge : t,
        horizontal ? w : d,
        H,
        horizontal ? d : w,
        c,
        m,
        collision,
        detail,
      )
    }
    const head = gap > 2 ? 2.64 : 2.11
    if ((key + side) % 4 === 1 && l !== 1 && !dark) {
      // A single wall-mounted cylinder, rolled base, inspection band, gauge
      // and a fixed hose. Stay within the jamb's collision clearance.
      const x = horizontal ? 1.74 : side === 1 ? 11.788 : 0.212
      const z = horizontal ? (side === 2 ? 11.788 : 0.212) : 1.74
      line(1.74, 1.21, 0.104, 0.188, 0.68, 0.061, 0x424343, M.Metal, false, true)
      tube(x, 1.114, z, 0.169, 0.49, 0x982d1d, 'y')
      part(x, 1.359, z, 0.167, 0.114, 0.167, 0x982d1d).sphere = true
      for (const y of [0.88, 1.295]) tube(x, y, z, 0.176, 0.021, 0x383535, 'y')
      tube(x, 1.148, z, 0.171, 0.15, 0xe5d9ae, 'y')
      tube(x, 1.419, z, 0.051, 0.064, 0xb39860, 'y')
      line(1.79, 1.474, 0.212, 0.171, 0.024, 0.047, 0x252927, M.Metal, false, true)
      line(1.74, 1.414, 0.247, 0.065, 0.065, 0.035, 0xf3eacf, M.Metal, false, true)
      line(1.64, 1.211, 0.213, 0.026, 0.448, 0.026, 0x232426, M.Plastic, false, true)
      line(1.681, 1.421, 0.213, 0.095, 0.026, 0.026, 0x232426, M.Plastic, false, true)
      line(1.641, 0.995, 0.219, 0.033, 0.104, 0.034, 0x2a2623, M.Plastic, false, true)
    }
    const span = (12 - gap) / 2
    for (const t of gap ? [span * 0.5, 12 - span * 0.5] : [6]) {
      const len = gap ? span : 12
      line(t, height / 2, 0, len, height, 0.18, paint, wall, true)
      line(t, 0.091, 0.099, len, 0.182, 0.032, trim, M.Plastic, false, true)
      line(t, 0.198, 0.099, len, 0.022, 0.043, trim, M.Metal, false, true)
    }
    if (gap) {
      line(6, (height + head) / 2, 0, gap, height - head, 0.18, paint, wall)
      for (const s of [-1, 1])
        line(6 + (s * gap) / 2, head / 2, 0, 0.086, head, 0.256, trim, M.Metal, false, true)
      line(6, head, 0, gap + 0.09, 0.091, 0.255, trim, M.Metal, false, true)
      // Enamel arrows over the thresholds, legible from across a bay.
      if (h - head > 0.34) {
        line(6, head + 0.195, 0.116, 0.63, 0.219, 0.048, trim, M.Metal, false, true)
        line(6, head + 0.196, 0.145, 0.34, 0.027, 0.014, 0xeeddb0, M.Plastic, false, true)
        for (let n = -2; n <= 2; n++)
          line(
            6 + 0.18 - 0.033 * Math.abs(n),
            head + 0.196 + 0.026 * n,
            0.145,
            0.052,
            0.028,
            0.014,
            0xeeddb0,
            M.Plastic,
            false,
            true,
          )
      }
    } else if ((office || l === 10 || pool || key % 5 === 0) && !dark) {
      const span = office ? 4 : 3
      line(6, 1.82, 0.11, span * 1.18 + 0.2, 1.63, 0.094, trim, M.Metal, false, true)
      line(6, 1, 0.17, span * 1.18 + 0.29, 0.081, 0.23, paint, M.Plastic, false, true)
      for (let n = 0; n < span; n++) {
        const pane = line(
          6 + (n - (span - 1) / 2) * 1.18,
          1.82,
          0.166,
          1.12,
          1.48,
          0.038,
          bulb,
          M.Diffuser,
        )
        pane.power = 5.8
      }
      r.lamps.push({
        x: horizontal ? 6 : side === 1 ? 11.46 : 0.54,
        z: horizontal ? (side === 2 ? 11.46 : 0.54) : 6,
        y: 1.84,
        power: 2.14,
        phase: 0,
      })
    } else if (l === 8 || key % 3 === 0) {
      line(6, 1.13, 0.12, 1.15, 2.26, 0.11, trim, M.Wood)
      line(6, 1.08, 0.18, 0.96, 2.16, 0.04, 0x75432a, M.Wood)
      line(6.35, 1.02, 0.22, 0.14, 0.049, 0.12, 0xdeac49, M.Metal, false, true)
      line(6, 1.77, 0.212, 0.21, 0.102, 0.026, 0xb79a60, M.Metal, false, true)
    }
  }
  const { shelter, column, partition } = fixture(a, i, j)
  if (
    (l === 9 && key % 4 === 1) ||
    (office && (i - a.x) % 2 === 1 && (j - a.z) % 2 === 1) ||
    column ||
    garage ||
    pool ||
    (!l && key % 3 === 0)
  ) {
    const w = garage ? 0.84 : pool ? 1.08 : 0.61
    solid(2.6, 2.6, w, w, h)
    part(2.6, 0.139, 2.6, w + 0.04, 0.278, w + 0.04, trim)
    part(2.6, h - 0.13, 2.6, w + 0.18, 0.26, w + 0.18, paint, wall)
    if (garage || l === 9) part(2.6, 1.24, 2.6, w + 0.012, 0.32, w + 0.012, trim)
  }
  if (partition) solid(7.6, 3.2, 5, 0.23, 1.09)
  if (shelter) {
    const x = 9.1,
      z = 8.8
    const cabinet = solid(x, z, 0.78, 1.28, 2.01, pool ? 0x488698 : 0x63645b, M.Metal)
    cabinet.shelter = 'locker'
  }
  if (garage || office || l === 10) {
    const width = garage ? 0.107 : 0.038
    for (let n = 0; n < 4; n++) {
      part(
        7,
        0.002,
        1.4 + n * 2.92,
        5.1,
        0.004,
        width,
        garage ? 0xeac577 : office ? 0x605e53 : 0xd1d3ce,
        M.Concrete,
      )
      if (office) part(4.46, 0.002, 2.6 + n * 2.92, 0.038, 0.004, 2.39, 0x655843, M.Concrete)
    }
  }
  if (office && key % 7 === 1) {
    solid(3, 8, 1.35, 0.74, 0.693, 0x654b34, M.Wood)
    part(3, 1, 8, 0.628, 0.526, 0.567, 0xc1bb9d, M.Plastic)
    part(3, 1, 8.286, 0.54, 0.41, 0.067, 0x191d1f, M.Glazing).profile = 'crt'
    part(3, 0.723, 8.31, 0.56, 0.057, 0.185, 0xc0b99d)
    for (const s of [-1, 1])
      for (let k = 0; k < 7; k++)
        part(3 + s * 0.316, 1.09, 8.11 - k * 0.043, 0.008, 0.138, 0.018, 0x51493a)
    part(3, 0.729, 8, 0.38, 0.078, 0.31, 0x756951)
    for (let k = 0; k < 4; k++) part(3, 0.757, 8.23 + k * 0.04, 0.535, 0.016, 0.032, 0x81745d)
  }
  if (l === 6 && key % 3 === 0) {
    solid(3, 8, 1.22, 0.65, 2.27, 0x41524c, M.Metal)
    for (let n = 0; n < 2; n++) {
      part(2.7 + n * 0.6, 1.13, 8.33, 0.57, 2.19, 0.046, 0x63746b)
      for (let k = 0; k < 8; k++)
        part(2.7 + n * 0.6, 0.42 + k * 0.045, 8.36, 0.39, 0.022, 0.02, 0x262724)
      glow(2.7 + n * 0.6, 1.78, 8.37, 0.086, 0.052, 0.015, 0.21, 0x61ed7a)
    }
  }
  if (l === 5 || l === 4 || l === 6) {
    for (const x of [3.3, 3.72, 4.12]) {
      tube(x, h - 0.36, 6, 0.285, 12, l === 5 ? 0xb86038 : 0x706b59, 'z', M.Rust)
      for (const z of [3, 9]) {
        tube(x, h - 0.36, z, 0.332, 0.139, 0x473f39)
        tube(x, h - 0.18, z, 0.045, 0.36, 0x474845, 'y')
      }
    }
  }
  if (l === 8) {
    part(6, 0.003, 6, 2.91, 0.006, 12, 0x71252b, M.Brocade)
    for (const x of [4.5, 7.5]) part(x, 0.005, 6, 0.084, 0.01, 12, 0xc19a46, M.Fabric)
  }
  if (zone === 'garden' && key % 6 === 0) {
    solid(3.5, 7.7, 1.48, 1.46, h, 0x8b967b, M.Concrete)
    solid(3.5, 7.7, 1.93, 3.8, 0.2, 0x535736, M.Concrete)
    part(3.5, 0.208, 7.7, 1.8, 0.029, 3.68, 0x344320, M.Fabric)
    plantBed(r, 3.5, 7.7, 3.8, -1, rng, key)
  }
  if ((zone === 'library' || zone === 'records') && key % 4 === 0) {
    solid(3.45, 8, 2.44, 0.42, 2.23, 0x4a3724, M.Wood)
    for (let n = 0; n < 5; n++) {
      part(3.45, 0.15 + n * 0.4, 8, 2.55, 0.04, 0.63, 0x805636, M.Wood)
      for (let i = 0; i < 15; i++)
        if (rng() > 0.23)
          part(
            2.43 + i * 0.145,
            0.33 + n * 0.4,
            8.24,
            0.135,
            0.29 + rng() * 0.05,
            0.122,
            [0x6a3832, 0x807655, 0x35443e, 0x493728][Math.floor(rng() * 4)],
            M.Fabric,
          )
    }
  }
  if (l === 4 && key % 6 === 2)
    for (let k = 0; k < 3; k++) {
      const x = 3 + k * 0.71
      const start = r.boxes.length
      solid(x, 9, 0.682, 0.76, 0.76, 0xb18a56, M.Wood)
      part(x, 0.763, 9, 0.084, 0.01, 0.744, 0xdaba82, M.Fabric)
      loose(r, start, 'carton', x, 0, 9, 2)
    }
  if (concrete) part(6, h - 0.091, 1.1, 12, 0.18, 0.3, 0x706d63, M.Concrete, false, false)
  for (const x of [2.1, 8.1])
    for (const z of [3.96, 9.96]) {
      const dead = rng() < [0.2, 0.064, 0.52][a.light] || dark
      const wide = l === 0 || office || pool
      const y = h - (concrete ? 0.36 : 0.08)
      const w = wide ? 1.51 : 1.26,
        d = wide ? 0.63 : 0.276
      part(x, y + 0.046, z, w + 0.079, 0.102, d + 0.078, 0x545453)
      for (const side of [-1, 1]) {
        part(x + side * (w * 0.5 + 0.013), y - 0.009, z, 0.036, 0.084, d + 0.069, 0x898979)
        part(x, y - 0.009, z + side * (d * 0.5 + 0.012), w, 0.067, 0.038, 0x998d76)
      }
      if (concrete)
        for (const s of [-0.52, 0.52]) tube(x + s, h - 0.143, z, 0.026, 0.287, 0x3a3b39, 'y')
      if (!dead || (!dark && x === 8.1 && z === 3.96))
        glow(
          x,
          y - 0.021,
          z,
          w,
          0.034,
          d,
          Math.min(5.1, (h - 1.18) * 1.19) * (a.light === 1 ? 1.09 : 1),
          bulb,
          rng() < 0.08 ? rng() * 8 : 0,
        )
      else part(x, y - 0.018, z, w, 0.023, d, 0x958f7c, M.Plastic)
    }
  if (!concrete && !pool) {
    part(5.1, h - 0.039, 6.6, 0.63, 0.065, 0.63, 0x45433a)
    for (let n = 0; n < 8; n++) part(5.1, h - 0.079, 6.34 + n * 0.074, 0.6, 0.018, 0.041, 0xbcb599)
  }
  return r
}
