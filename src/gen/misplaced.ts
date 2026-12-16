import { loose } from './loose'
import { M, SIZE, hash, random, type Room } from './types'
import { poolDepth, WATER_DEPTH } from './pool'
import { builder } from './build'

export const objects = [
  'ball',
  'television',
  'case',
  'telephone',
  'chair',
  'clock',
  'boots',
  'birdhouse',
] as const
type Oddity = (typeof objects)[number]

export function oddityRoll(seed: number, level: number, x: number, z: number) {
  return hash(seed ^ ((level + 1) * 0x41ac), x, z)
}

// Isolated, recognisable objects rather than loot. A clear margin lets the player
// inspect a prop from any side, even in a corridor with a turned partition.
export function misplaced(r: Room, seed: number, root = seed) {
  const { part, tube } = builder(r)
  const n = oddityRoll(seed, r.level ?? 0, r.x, r.z)
  const featured = seed === 2417 && r.x === 0 && r.z === 0 && r.level === 7
  if (!featured && (n % 100 >= 19 || (!r.x && !r.z))) return
  const rng = random(n)
  const type: Oddity = featured ? 'ball' : objects[(n >>> 9) % objects.length]
  const small = type === 'ball' || type === 'boots'
  const radius = small ? 0.19 : 0.41
  const dry = r.level === 10 ? 0.019 : r.level === 5 ? 0.012 : 0.002
  const clear = (x: number, z: number) =>
    r.solids.every((b) => {
      const c = Math.cos(b.a),
        s = Math.sin(b.a)
      const dx = Math.abs((x - b.x) * c - (z - b.z) * s) - b.w * 0.5
      const dz = Math.abs((x - b.x) * s + (z - b.z) * c) - b.d * 0.5
      return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) > radius + 0.72
    })
  for (let i = 0; i < 14; i++) {
    const x = featured
      ? 5.48
      : r.x === 0
        ? 6 + (rng() < 0.5 ? 1 : -1) * (0.56 + radius + rng() * 1.8)
        : 6 + (rng() - 0.5) * (i < 6 ? 1.7 : 7.6)
    const z = featured ? 7.16 : 2.25 + rng() * 7.5
    if (!clear(x, z)) continue
    let base = dry
    if (r.level === 1) {
      const depth = poolDepth(root, x + r.x * SIZE, z + r.z * SIZE, r.storey)
      if (depth !== 0 && depth !== WATER_DEPTH) continue
      // Keep the footprint on one flat surface, clear of the submerged risers.
      if (
        [-1, 1].some((i) =>
          [-1, 1].some(
            (j) =>
              poolDepth(
                root,
                x + r.x * SIZE + i * radius,
                z + r.z * SIZE + j * radius,
                r.storey,
              ) !== depth,
          ),
        )
      )
        continue
      base = depth === 0 ? 0.018 : -depth
    }
    const ink = 0x23221f,
      red = 0xac3021,
      brass = 0xb48241
    const box = (
      dx: number,
      y: number,
      dz: number,
      w: number,
      h: number,
      d: number,
      c: number,
      m = M.Plastic,
      angle = 0,
    ) => part(x + dx, base + y, z + dz, w, h, d, c, m, false, true, angle)
    const post = (dx: number, y: number, dz: number, size: number, h: number, c: number) =>
      tube(x + dx, base + y, z + dz, size, h, c, 'y')
    const axle = (dx: number, y: number, dz: number, size: number, h: number, c: number) =>
      tube(x + dx, base + y, z + dz, size, h, c)
    const orb = (dx: number, y: number, dz: number, size: number, c: number) => {
      const o = box(dx, y, dz, size, size, size, c)
      o.sphere = true
      return o
    }
    let width = 0.39,
      depth = 0.32,
      height = 0.5
    const first = r.boxes.length
    switch (type) {
      case 'ball': {
        const ball = orb(0, 0.146, 0, 0.292, 0xd42b17)
        ball.m = M.Fabric
        ball.profile = 'rubberBall'
        axle(0.024, 0.219, 0.124, 0.013, 0.006, ink)
        width = depth = height = 0.292
        break
      }
      case 'television': {
        box(0, 0.2475, 0, 0.652, 0.495, 0.425, 0x744a2d, M.Wood).profile = 'tubeTV'
        width = 0.656
        depth = 0.51
        height = 0.95
        break
      }
      case 'case': {
        box(0, 0.247, 0, 0.636, 0.494, 0.26, 0x854e30, M.Fabric).profile = 'suitcase'
        width = 0.636
        depth = 0.255
        break
      }
      case 'telephone': {
        box(0, 0.55, 0, 0.354, 1.1, 0.323, 0x655344, M.Wood)
        box(0, 1.115, 0, 0.411, 0.055, 0.373, 0x432e24, M.Wood)
        box(0, 0.037, 0, 0.38, 0.065, 0.352, 0x413020, M.Wood)
        for (const y of [0.17, 0.52, 0.87]) {
          box(0, y, 0.165, 0.32, 0.302, 0.022, 0x846146, M.Wood)
          axle(0, y + 0.06, 0.186, 0.029, 0.026, brass)
        }
        height = 1.342
        break
      }
      case 'chair': {
        for (const s of [-1, 1]) {
          for (const t of [-1, 1])
            post(s * 0.125, t < 0 ? 0.29 : 0.14, t * 0.119, 0.031, t < 0 ? 0.58 : 0.28, red)
          box(0, 0.465 + 0.079 * s, -0.121, 0.282, 0.057, 0.025, red)
        }
        box(0, 0.281, 0, 0.299, 0.039, 0.287, 0xc4301c).profile = 'padded'
        for (const s of [-1, 1]) {
          tube(x, base + 0.113, z + s * 0.119, 0.015, 0.245, red, 'x')
          axle(s * 0.125, 0.128, 0, 0.016, 0.235, red)
          for (const t of [-1, 1]) {
            post(s * 0.125, 0.013, t * 0.119, 0.036, 0.026, ink)
            post(s * 0.125, 0.249, t * 0.119, 0.035, 0.014, brass)
            axle(s * 0.12, 0.465 + t * 0.079, -0.106, 0.01, 0.006, brass).profile = 'dial'
          }
          orb(0.125 * s, 0.577, -0.119, 0.031, red)
        }
        loose(r, first, type, x, base, z)
        orb(0.052, 0.346, 0.043, 0.09, 0xdbaa46)
        loose(r, r.boxes.length - 1, 'ball', x + 0.052, base + 0.301, z + 0.043, 0.09)
        width = depth = 0.302
        height = 0.58
        break
      }
      case 'clock': {
        box(0, 0.925, 0, 0.446, 1.85, 0.31, 0x694124, M.Wood).profile = 'longcase'
        width = depth = 0.446
        height = 1.85
        break
      }
      case 'boots': {
        for (const s of [-1, 1]) {
          const start = r.boxes.length
          const u = s * 0.093
          box(u, 0.1615, 0, 0.14, 0.323, 0.268, 0xd39521).profile = s < 0 ? 'leftBoot' : 'rightBoot'
          loose(r, start, 'boot', x + u, base, z)
        }
        width = 0.334
        depth = 0.288
        height = 0.32
        break
      }
      case 'birdhouse': {
        box(0, 0.857, 0, 0.45, 1.714, 0.51, 0xcba979, M.Wood).profile = 'birdhouse'
        height = 1.72
        width = depth = 0.46
      }
    }
    if (type !== 'boots' && type !== 'chair') loose(r, first, type, x, base, z, width)
    r.solids.push({
      mobile: r.boxes[first].mobile,
      x,
      z,
      w: width,
      d: depth,
      h: height,
      a: 0,
      prop: true,
    })
    return type
  }
}
