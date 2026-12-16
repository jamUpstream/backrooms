import { builder } from './build'
import { keys } from './dressing'
import { M, type Room } from './types'

const trim = 0x53524c,
  dark = 0x272525,
  steel = 0x999892,
  brass = 0xc69547

export function visitorChair(r: Room, x: number, z: number, side: number, color: number) {
  const { part, tube } = builder(r)
  // The local front is +Z, shared by the piping and both bent runners.
  const a = (-side * Math.PI) / 2
  function shape(
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    c: number,
    m = M.Metal,
  ) {
    return part(x - side * v, y, z + side * u, w, h, d, c, m, false, true, a)
  }
  shape(0, 0.402, 0, 0.486, 0.029, 0.439, trim).profile = 'padded'
  shape(0, 0.454, 0, 0.492, 0.108, 0.446, color, M.Fabric).profile = 'upholstery'
  shape(0, 0.463, 0, 1, 1, 1, 0xbaa683, M.Fabric).profile = 'piping'
  shape(0, 0.723, -0.207, 0.49, 0.361, 0.086, color, M.Fabric).profile = 'chairBack'
  for (const t of [-1, 1]) {
    shape(0.203 * t, 0, 0, 1, 1, 1, steel).profile = 'chairFrame'
    shape(0.203 * t, 0, 0, 1, 1, 1, steel).profile = 'chairSpine'
    for (const v of [-0.227, 0.227])
      tube(x - side * v, 0.023, z + side * t * 0.203, 0.041, 0.046, dark, 'y', M.Plastic)
    tube(x + side * 0.228, 0.667, z + t * 0.203, 0.028, 0.046, trim, 'x')
    tube(x + side * 0.238, 0.73, z + t * 0.203, 0.019, 0.038, steel, 'x')
    tube(x + 0.1 * t, 0.38, z, 0.025, 0.409, trim)
  }
}

export function terminal(r: Room, x: number, z: number, white: number) {
  const { part } = builder(r)
  const put = (y: number, v: number, w: number, h: number, d: number, c = white) =>
    part(x, y, z + v, w, h, d, c, M.Plastic)
  const shell = 0xc0b89f
  put(1.059, 0, 0.448, 0.569, 0.453, shell).profile = 'desktopCRT'
  put(0.79, 0.392, 0.467, 0.031, 0.177, shell).profile = 'padded'
  keys(r, x, 0.811, z + 0.392, 0.448, 0.159, white)
  put(0.779, 0.251, 0.007, 0.009, 0.135, trim)
  put(0.778, 0, 1, 1, 1, 0x8e887a).profile = 'lead'
  part(x + 0.344, 0.799, z + 0.356, 0.074, 0.041, 0.121, white, M.Plastic).profile = 'mouse'
  part(x + 0.344, 0.816, z + 0.329, 0.002, 0.005, 0.042, trim)
}

export function files(r: Room, x: number, z: number, face: number, open: boolean) {
  const { part } = builder(r)
  const finish = 0x898e82
  const front = (
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    c: number,
    m = M.Metal,
  ) => part(x + u * face, y, z + v, w, h, d, c, m)
  // Keep the original cabinet footprint as the navigation obstacle.
  r.solids.push({ x, z, w: 0.72, h: 1.674, d: 0.79, a: 0 })
  const yaw = (face * Math.PI) / 2
  part(x, 0.846, z, 0.79, 1.692, 0.72, finish, M.Metal, false, true, yaw).profile = 'fileCase'
  for (let j = 0; j < 5; j++) {
    const y = 0.251 + 0.313 * j
    const extension = open && j === 2 ? 0.209 : 0
    const u = 0.382 + extension
    if (extension) {
      r.solids.push({ x: x + face * 0.504, z, w: 0.298, d: 0.735, a: 0, h: y + 0.149, prop: true })
      front(0.468, y - 0.136, 0, 0.23, 0.021, 0.722, trim)
      for (const s of [-1, 1]) front(0.463, y - 0.036, s * 0.356, 0.224, 0.22, 0.014, steel)
      for (let k = 0; k < 10; k++) {
        const v = 0.367 + k * 0.021
        front(v, y + 0.014, 0, 0.015, 0.278, 0.669, k % 2 ? 0xb39b6b : 0xd3c39b, M.Fabric)
        front(v, y + 0.156, -0.225 + (k % 4) * 0.15, 0.014, 0.032, 0.127, 0xe6d4a0)
      }
    }
    const drawer = part(x + u * face, y, z, 0.744, 0.305, 0.039, finish, M.Metal, false, true, yaw)
    drawer.profile = 'fileDrawer'
    if (extension) drawer.openFile = true
  }
}

export function bellCart(r: Room, x: number, z: number, side: number, code: number) {
  const { part, tube } = builder(r)
  const a = (side * Math.PI) / 2
  const finish = code & 2 ? 0xa86732 : 0x7d4534
  r.solids.push({ x, z, w: 0.696, d: 1.138, h: 1.81, a: 0, prop: true })
  part(x, 0.905, z, 1.138, 1.81, 0.696, brass, M.Metal, false, true, a).profile = 'bellCart'
  for (const sign of [-1, 1]) {
    const u = x + 0.254 * sign
    part(u, 0, z, 1, 1, 1, brass, M.Metal, false, true, a).profile = 'trolleyBow'
    for (const t of [-1, 1]) {
      tube(u, 0.299, z + t * 0.489, 0.099, 0.039, brass, 'y')
      tube(x + sign * 0.229, 0.089, z + t * 0.419, 0.178, 0.057, dark, 'x').profile = 'porterWheel'
    }
  }
  const height = 0.516
  part(x, 0.3015 + height / 2, z, 0.683, height, 0.317, finish, M.Fabric, false, true, a).profile =
    'suitcase'
}
