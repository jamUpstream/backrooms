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
  const { part, tube } = builder(r)
  const put = (y: number, v: number, w: number, h: number, d: number, c = white) =>
    part(x, y, z + v, w, h, d, c, M.Plastic)
  const shell = 0xc0b89f
  // Desktop case, faceplate, floppy slot, power switch and vents.
  put(0.792, -0.035, 0.408, 0.035, 0.41, trim)
  put(0.856, -0.035, 0.448, 0.107, 0.453, shell).profile = 'padded'
  put(0.857, 0.192, 0.438, 0.102, 0.019)
  part(x + 0.067, 0.87, z + 0.202, 0.153, 0.036, 0.01, 0xa59f8d)
  part(x + 0.067, 0.874, z + 0.208, 0.138, 0.007, 0.006, dark)
  part(x + 0.123, 0.851, z + 0.21, 0.031, 0.012, 0.008, white)
  part(x + 0.182, 0.864, z + 0.206, 0.032, 0.032, 0.017, 0xa39b88)
  for (let i = 0; i < 6; i++)
    part(x - 0.148, 0.823 + i * 0.011, z + 0.203, 0.103, 0.005, 0.004, trim)
  tube(x, 0.92, z - 0.033, 0.296, 0.031, shell, 'y', M.Plastic)
  tube(x, 0.949, z - 0.033, 0.201, 0.044, trim, 'y')
  put(1.148, -0.067, 0.431, 0.382, 0.37, shell).profile = 'monitorShell'
  put(1.148, 0.121, 0.429, 0.377, 0.015, trim).profile = 'monitorFace'
  put(1.148, 0.151, 0.44, 0.39, 0.065).profile = 'monitorFace'
  put(1.168, 0.18, 0.382, 0.302, 0.022, 0x665f51).profile = 'monitorFace'
  put(1.168, 0.188, 0.365, 0.284, 0.042, 0x17201d).profile = 'crt'
  for (const side of [-1, 1])
    for (const base of [1.064, 1.224])
      for (let j = 0; j < 6; j++)
        part(x + side * 0.215, base + 0.009 * j, z + 0.055, 0.005, 0.004, 0.084, trim)
  for (let i = 0; i < 4; i++) tube(x + 0.06 + i * 0.024, 0.983, z + 0.186, 0.014, 0.012, trim)
  part(x + 0.168, 0.984, z + 0.185, 0.029, 0.021, 0.014, shell)
  put(0.79, 0.392, 0.467, 0.031, 0.177, shell).profile = 'padded'
  keys(r, x, 0.811, z + 0.392, 0.448, 0.159, white)
  put(0.779, 0.251, 0.007, 0.009, 0.135, trim)
  put(0.778, 0, 1, 1, 1, 0x8e887a).profile = 'lead'
  part(x + 0.344, 0.799, z + 0.356, 0.074, 0.041, 0.121, white, M.Plastic).profile = 'mouse'
  part(x + 0.344, 0.816, z + 0.329, 0.002, 0.005, 0.042, trim)
}

export function files(r: Room, x: number, z: number, face: number, open: boolean) {
  const { part, tube } = builder(r)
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
  part(x, 0.837, z, 0.72, 1.674, 0.79, 0x525850, M.Metal, true, false)
  front(0, 1.679, 0, 0.744, 0.026, 0.796, finish)
  front(0.36, 0.049, 0, 0.021, 0.098, 0.776, trim)
  for (const s of [-1, 1]) front(0.011, 0.867, s * 0.387, 0.739, 1.609, 0.017, finish)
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
    const drawer = front(u, y, 0, 0.039, 0.305, 0.744, finish)
    if (extension) drawer.openFile = true
    front(u + 0.022, y + 0.054, 0, 0.014, 0.087, 0.201, trim)
    front(u + 0.03, y + 0.054, 0, 0.004, 0.068, 0.177, 0xdfd5b9, M.Plastic)
    front(u + 0.033, y + 0.054, -0.022, 0.003, 0.007, 0.087, 0x92866b)
    tube(x + face * (u + 0.069), y - 0.056, z, 0.022, 0.232, steel)
    for (const t of [-1, 1]) {
      tube(x + face * (u + 0.045), y - 0.056, z + t * 0.105, 0.019, 0.065, steel, 'x')
      tube(x + face * (u + 0.022), y - 0.056, z + t * 0.105, 0.034, 0.014, trim, 'x')
    }
    tube(x + face * (u + 0.021), y - 0.057, z - 0.194, 0.022, 0.016, steel, 'x')
  }
}

export function bellCart(r: Room, x: number, z: number, side: number, code: number) {
  const { part, tube } = builder(r)
  const a = (side * Math.PI) / 2
  const finish = code & 2 ? 0xa86732 : 0x7d4534
  r.solids.push({ x, z, w: 0.696, d: 1.138, h: 1.81, a: 0, prop: true })
  for (const sign of [-1, 1]) {
    const u = x + 0.254 * sign
    part(u, 0, z, 1, 1, 1, brass, M.Metal, false, true, a).profile = 'trolleyBow'

    for (const t of [-1, 1]) {
      const v = z + t * 0.489
      tube(u, 0.299, v, 0.099, 0.039, brass, 'y')
      if (sign === 1) tube(x, 0.968, v, 0.031, 0.517, brass, 'x')
      const wz = z + t * 0.419,
        wx = x + sign * 0.229
      tube(wx, 0.089, wz, 0.178, 0.057, dark, 'x')
      tube(wx, 0.089, wz, 0.117, 0.066, steel, 'x')
      tube(wx, 0.089, wz, 0.041, 0.117, brass, 'x')
      for (const s of [-1, 1]) part(wx + s * 0.042, 0.142, wz, 0.014, 0.135, 0.088, trim)
      tube(wx, 0.207, wz, 0.119, 0.044, steel, 'y')
    }
  }
  part(x, 0.246, z, 0.687, 0.064, 1.134, dark, M.Plastic).profile = 'padded'
  part(x, 0.275, z, 0.66, 0.025, 1.111, brass).profile = 'padded'
  part(x, 0.29, z, 0.64, 0.023, 1.085, 0x6e2027, M.Fabric).profile = 'padded'
  tube(x, 1.716, z, 0.048, 0.558, brass, 'x')
  tube(x, 1.713, z, 0.092, 0.082, brass, 'y')
  part(x, 1.777, z, 0.085, 0.085, 0.085, brass).sphere = true
  tube(x, 1.515, z, 0.026, 0.788, brass)
  tube(x, 1.605, z, 0.023, 0.191, brass, 'y')
  for (const t of [-1, 1]) {
    tube(x, 1.563, z + t * 0.354, 0.016, 0.108, brass, 'y')
    tube(x, 1.607, z + t * 0.354, 0.027, 0.517, brass, 'x')
    part(x, 1.514, z + t * 0.393, 0.046, 0.046, 0.046, brass).profile = 'bead'
  }
  // Case halves, binding straps and an inset folding handle.
  for (const s of [-1, 1]) {
    part(x + s * 0.077, 0.516, z, 0.155, 0.434, 0.683, finish, M.Fabric).profile = 'caseHalf'
    for (const t of [-1, 1]) {
      part(x + 0.156 * s, 0.53, z + 0.31 * t, 0.007, 0.346, 0.011, 0x593824)
      for (const y of [0.363, 0.675]) tube(x + 0.16 * s, y, z + 0.31 * t, 0.016, 0.011, brass, 'x')
    }
  }
  part(x, 0.516, z, 0.015, 0.426, 0.677, 0x402922)
  for (const t of [-1, 1]) {
    const v = z + t * 0.228
    part(x, 0.516, v, 0.317, 0.441, 0.046, 0x4b2e23, M.Fabric).profile = 'strap'
    part(x + side * 0.161, 0.552, v, 0.013, 0.061, 0.062, brass)
    part(x + side * 0.17, 0.552, v, 0.007, 0.04, 0.042, 0x492d21)
    tube(x, 0.753, z + t * 0.081, 0.021, 0.063, trim, 'y')
    part(x, 0.732, z + t * 0.081, 0.058, 0.015, 0.042, brass)
  }
  tube(x, 0.782, z, 0.026, 0.173, 0x392a20)
}
