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
      bone = 0xe6d7ad,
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
        box(0, 0.26, 0, 0.652, 0.469, 0.425, 0x744a2d, M.Wood)
        for (let slot = -8; slot <= 8; slot++)
          box(slot * 0.028, 0.366, -0.214, 0.011, 0.14, 0.005, ink)
        for (const edge of [-1, 1]) {
          box(0.309 * edge, 0.26, -0.214, 0.012, 0.436, 0.011, ink)
          for (const h of [0.073, 0.442]) axle(0.309 * edge, h, -0.221, 0.011, 0.006, brass)
        }
        box(0, 0.258, 0.215, 0.625, 0.433, 0.035, 0x49453c)
        box(-0.051, 0.263, 0.239, 0.469, 0.368, 0.038, ink)
        box(-0.051, 0.263, 0.256, 0.455, 0.355, 0.012, 0xb89b69).profile = 'padded'
        box(-0.051, 0.263, 0.262, 0.442, 0.342, 0.063, 0x243234).profile = 'crt'
        box(0.245, 0.264, 0.239, 0.093, 0.013, 0.009, brass)
        for (const s of [-1, 1]) {
          box(s * 0.321, 0.258, 0, 0.012, 0.434, 0.383, 0x623b26, M.Wood)
          for (const y of [0.05, 0.466]) axle(s * 0.298, y, 0.234, 0.009, 0.005, brass)
        }
        post(0, 0.499, -0.101, 0.068, 0.039, ink)
        for (let j = 0; j < 6; j++) box(0.21 + 0.014 * j, 0.069, 0.246, 0.006, 0.009, 0.007, brass)
        for (const y of [0.31, 0.404]) {
          axle(0.245, y, 0.251, 0.077, 0.047, ink).profile = 'dial'
          for (let i = 0; i < 11; i++) {
            const angle = i * 0.47 - 0.78
            axle(
              0.245 + 0.044 * Math.sin(angle),
              y + 0.044 * Math.cos(angle),
              0.235,
              0.004,
              0.005,
              bone,
            )
          }
          axle(0.245, y, 0.274, 0.063, 0.008, 0xadaca0)
          box(0.245, y, 0.28, 0.006, 0.052, 0.008, ink)
        }
        for (let j = 0; j < 13; j++) box(0.242, 0.078 + 0.014 * j, 0.239, 0.088, 0.007, 0.013, ink)
        for (const s of [-1, 1]) {
          box(s * 0.234, 0.019, 0, 0.082, 0.038, 0.35, ink)
          const rod = post(s * 0.135, 0.722, -0.101, 0.009, 0.524, 0x99988c)
          rod.a = Math.PI / 2
          rod.pitch = Math.PI / 2 + s * 0.53
          orb(s * 0.268, 0.948, -0.101, 0.023, ink)
        }
        width = 0.656
        depth = 0.51
        height = 0.95
        break
      }
      case 'case': {
        box(0, 0.218, 0, 0.623, 0.408, 0.242, 0x854e30, M.Fabric)
        for (const s of [-1, 1]) {
          box(0.195 * s, 0.213, 0, 0.045, 0.423, 0.251, 0x422c21)
          for (const h of [0.297, 0.367]) axle(0.195 * s, h, 0.129, 0.01, 0.01, brass)
          box(0.195 * s, 0.334, 0.138, 0.038, 0.038, 0.006, ink)
          box(0.195 * s, 0.34, 0.144, 0.008, 0.033, 0.008, brass)
          box(0.195 * s, 0.01, 0, 0.052, 0.024, 0.175, ink)
          box(0.195 * s, 0.334, 0.13, 0.051, 0.051, 0.012, brass)
          box(s * 0.116, 0.447, 0, 0.02, 0.07, 0.026, brass)
          for (const d of [-1, 1]) box(0.285 * s, 0.218 + d * 0.18, 0, 0.066, 0.065, 0.25, 0x482c24)
        }
        box(0, 0.472, 0, 0.245, 0.043, 0.043, 0x38251a).profile = 'handset'
        for (const side of [-1, 1]) {
          box(0, 0.22, side * 0.119, 0.615, 0.392, 0.009, 0x6d4126, M.Fabric)
          box(0, 0.22, side * 0.123, 0.583, 0.357, 0.004, 0x885539, M.Fabric)
          box(side * 0.308, 0.215, 0.048, 0.009, 0.36, 0.014, brass)
          box(0, 0.22 + side * 0.196, 0.048, 0.599, 0.011, 0.013, brass)
          for (const u of [-1, 1]) {
            axle(0.284 * side, 0.218 + 0.18 * u, 0.129, 0.012, 0.008, brass).profile = 'dial'
            for (let j = 0; j < 22; j++)
              box(
                0.195 * side + 0.016 * u,
                0.038 + 0.017 * j,
                0.1265,
                0.002,
                0.008,
                0.002,
                0xb68957,
              )
          }
          for (let j = 0; j < 2; j++)
            box(side * 0.109, 0.422, 0.04 + j * 0.012, 0.073, 0.008, 0.01, brass)
        }
        width = 0.636
        depth = 0.255
        break
      }
      case 'telephone': {
        box(0, 0.55, 0, 0.354, 1.1, 0.323, 0x655344, M.Wood)
        box(0, 1.115, 0, 0.411, 0.055, 0.373, 0x432e24, M.Wood)
        box(0, 1.159, 0, 0.246, 0.033, 0.213, ink).profile = 'padded'
        box(0, 1.198, 0, 0.243, 0.098, 0.209, red).profile = 'padded'
        const dial = box(0, 1.244, 0.033, 0.131, 0.13, 0.022, ink)
        dial.round = true
        dial.pitch = -1.05
        for (let j = 0; j < 10; j++) {
          const a = 0.36 + j * 0.55,
            v = 0.048 * Math.cos(a),
            u = 0.048 * Math.sin(a)
          const hole = axle(u, 1.256 + v * 0.5, 0.04 - v * 0.866, 0.021, 0.009, bone)
          hole.pitch = -1.05
          axle(u, 1.261 + v * 0.5, 0.043 - v * 0.866, 0.013, 0.004, 0x322c26).pitch = -1.05
        }
        const receiver = r.boxes.length
        box(0, 1.303, -0.064, 0.29, 0.067, 0.074, 0xb1281c).profile = 'handset'
        for (const s of [-1, 1]) {
          post(s * 0.123, 1.276, -0.064, 0.078, 0.066, red).profile = 'dial'
          post(s * 0.123, 1.251, -0.064, 0.085, 0.021, red)
          post(s * 0.123, 1.24, -0.064, 0.074, 0.005, ink)
        }
        for (let i = receiver; i < r.boxes.length; i++) r.boxes[i].receiver = 'handle'
        for (const s of [-1, 1]) post(s * 0.086, 1.27, -0.064, 0.021, 0.072, red)
        const cord = box(0.148, 1.198, -0.061, 0.029, 0.144, 0.029, ink)
        cord.profile = 'cord'
        cord.receiver = 'cord'
        box(0.131, 1.153, -0.061, 0.042, 0.008, 0.009, ink)
        axle(0, 1.26, 0.043, 0.046, 0.008, brass).pitch = -1.05
        axle(0, 1.264, 0.046, 0.039, 0.006, bone).pitch = -1.05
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
        post(0, 0.032, 0, 0.435, 0.064, ink)
        post(0, 0.712, 0, 0.045, 1.42, brass)
        axle(0, 1.61, 0, 0.488, 0.153, ink)
        axle(0, 1.61, 0.076, 0.448, 0.012, bone)
        axle(0, 1.61, 0.083, 0.49, 0.042, brass).profile = 'rim'
        for (const h of [0.085, 0.117, 1.33, 1.35]) post(0, h, 0, 0.083, 0.022, ink)
        for (let j = 0; j < 60; j++)
          if (j % 5) {
            const a = (j * Math.PI) / 30
            axle(0.178 * Math.sin(a), 1.61 + 0.178 * Math.cos(a), 0.084, 0.005, 0.006, ink)
          }
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6
          box(0.175 * Math.sin(a), 1.61 + 0.175 * Math.cos(a), 0.085, 0.014, 0.015, 0.007, ink)
        }
        box(0, 1.697, 0.09, 0.009, 0.184, 0.005, ink)
        box(0.066, 1.61, 0.096, 0.139, 0.012, 0.006, red)
        axle(0, 1.61, 0.102, 0.024, 0.009, brass).profile = 'dial'
        axle(0, 1.61, 0.081, 0.441, 0.008, 0x51402a).profile = 'rim'
        for (const s of [-1, 1]) axle(0.232 * s, 1.61, 0, 0.014, 0.162, brass)
        for (let j = 0; j < 15; j++) {
          const k = j / 14
          post(0, 0.064 + k * 0.165, 0, 0.051 + 0.101 * (1 - k) ** 3, 0.014, brass)
        }
        const hand = axle(0.042, 1.639, 0.097, 0.005, 0.202, red)
        hand.a = Math.PI / 2
        hand.pitch = -0.61
        for (let j = 0; j < 5; j++)
          box(0, 1.533 - 0.008 * j, 0.086, 0.054 - j * 0.006, 0.003, 0.003, 0x705337)
        width = depth = 0.446
        height = 1.85
        break
      }
      case 'boots': {
        for (const s of [-1, 1]) {
          const start = r.boxes.length
          const u = s * 0.093
          box(u, 0.023, -0.018, 0.134, 0.031, 0.239, ink).profile = 'padded'
          const lip = orb(u, 0.024, 0.085, 0.132, ink)
          lip.d = 0.104
          lip.h = 0.034
          box(u, 0.035, -0.017, 0.136, 0.018, 0.237, 0x553920).profile = 'padded'
          const toe = orb(u, 0.063, 0.039, 0.14, 0xd5961d)
          toe.h = 0.085
          toe.d = 0.198
          const heel = orb(u, 0.071, -0.063, 0.134, 0xc48a22)
          heel.h = 0.096
          heel.d = 0.143
          for (let j = 0; j < 8; j++)
            box(u, 0.009, -0.119 + j * 0.033, 0.117, 0.018, 0.019, ink, M.Plastic, 0.16 * s)
          post(u, 0.19, -0.054, 0.144, 0.266, 0xd39521).profile = 'wellington'
          post(u, 0.176, -0.054, 0.102, 0.008, 0x281e12)
          for (const h of [0.121, 0.137, 0.153]) post(u, h, -0.054, 0.124, 0.009, 0xac7215)
          post(u, 0.31, -0.054, 0.145, 0.008, 0x633e18).profile = 'rim'
          box(u, 0.307, -0.125, 0.032, 0.058, 0.009, 0x763d13).profile = 'padded'
          box(u, 0.262, 0.011, 0.046, 0.027, 0.007, 0xf0c976)
          box(u, 0.262, 0.016, 0.029, 0.005, 0.003, 0x5d3913)
          loose(r, start, 'boot', x + u, base, z)
        }
        width = 0.334
        depth = 0.288
        height = 0.32
        break
      }
      case 'birdhouse': {
        box(0, 0.034, 0, 0.45, 0.068, 0.413, 0x755336, M.Wood)
        box(0, 0.611, 0, 0.068, 1.2, 0.068, 0x95744f, M.Wood)
        box(0, 1.352, 0, 0.324, 0.444, 0.316, bone, M.Wood)
        for (let j = -3; j <= 3; j++)
          box(j * 0.044, 1.347, 0.157, 0.042, 0.416, 0.005, 0xcba979 + (j + 3) * 0x020201, M.Wood)
        box(0, 1.121, 0, 0.367, 0.031, 0.367, 0x814e2a, M.Wood)
        axle(0, 1.39, 0.161, 0.132, 0.014, 0x603b1f).profile = 'rim'
        for (const s of [-1, 1]) {
          for (const h of [1.166, 1.512]) axle(s * 0.128, h, 0.162, 0.009, 0.008, 0x533515)
          for (let i = -3; i <= 3; i++)
            box(
              i * 0.053,
              1.63,
              s * 0.128,
              0.051,
              0.018,
              0.29,
              0x892718 + (i + 3) * 0x060202,
              M.Wood,
            ).pitch = s * 0.529
        }
        tube(x, base + 1.704, z, 0.035, 0.414, 0x692c19, 'x', M.Wood)
        axle(0, 1.39, 0.161, 0.113, 0.006, 0x120f0c)
        axle(0, 1.288, 0.202, 0.025, 0.104, 0x815528)
        for (const s of [-1, 1]) box(0, 1.609, s * 0.116, 0.403, 0.049, 0.29, red).pitch = s * 0.529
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
