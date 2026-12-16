import { builder } from './build'
import { parcel } from './loose'
import { M, type Room } from './types'

const ivory = 0xe2d9b9,
  red = 0x98251d,
  rubber = 0x242426,
  steel = 0x969c99,
  blue = 0x264c88

// Each caster turns with the frame. Its origin is the axle, 45.5 mm above the floor.
export function trolley(r: Room, x: number, z: number, a: number) {
  const { part, tube } = builder(r)
  const c = Math.cos(a),
    s = Math.sin(a)
  part(x, 0.4975, z, 0.531, 0.995, 0.689, red, M.Plastic, false, true, a).profile = 'basketCart'
  for (const u of [-0.229, 0.229])
    for (const v of [-0.282, 0.282]) {
      const wheel = tube(x + u * c + v * s, 0.0455, z + v * c - u * s, 0.091, 0.037, rubber, 'x')
      wheel.a += a
      wheel.profile = 'caster'
    }
  r.solids.push({ x, z, w: 0.531, d: 0.689, a, h: 0.99, prop: true })
}

export function checkout(r: Room, x: number, z: number) {
  const { part, tube } = builder(r)
  r.solids.push({ x, z, w: 0.992, d: 2.26, a: 0, h: 0.93, prop: true })
  part(x, 0.081, z, 0.886, 0.162, 2.121, rubber)
  part(x, 0.466, z, 0.932, 0.697, 2.18, 0xb8a989, M.Plastic)
  part(x, 0.807, z, 0.974, 0.154, 2.22, red, M.Metal)
  part(x, 0.888, z, 0.987, 0.043, 2.237, steel)
  part(x, 0.919, z - 0.427, 0.843, 0.02, 1.246, rubber, M.Plastic)
  for (const s of [-1, 1]) {
    const u = x + s * 0.474
    part(u, 0.933, z, 0.044, 0.097, 2.237, steel)
    part(u, 0.979, z, 0.046, 0.016, 2.216, rubber)
    for (const v of [-0.52, 0.52]) {
      part(x + 0.47 * s, 0.425, z + v, 0.014, 0.471, 0.945, 0x827864)
      part(x + 0.479 * s, 0.425, z + v, 0.011, 0.45, 0.921, ivory)
    }
    for (let j = 0; j < 4; j++)
      part(x + s * 0.39, 0.914, z + 0.409 + j * 0.16, 0.09, 0.019, 0.027, 0x625c54)
  }
  // Cash drawer, sloped key bank and a separate customer display on its stem.
  const u = x - 0.136,
    v = z + 0.706
  part(u, 0.981, v, 0.509, 0.144, 0.453, 0xafa589, M.Plastic)
  part(u, 1.035, v + 0.228, 0.481, 0.018, 0.012, rubber)
  part(u, 1.006, v + 0.236, 0.061, 0.022, 0.025, steel)
  part(u, 1.132, v - 0.112, 0.491, 0.212, 0.205, ivory, M.Plastic)
  part(u, 1.136, v - 0.004, 0.323, 0.076, 0.01, rubber)
  part(u - 0.02, 1.095, v + 0.108, 0.414, 0.08, 0.22, 0x47433a).pitch = 0.191
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 5; j++)
      part(
        u - 0.191 + i * 0.038,
        1.159 - j * 0.0075,
        v + 0.031 + j * 0.039,
        0.032,
        0.021,
        0.031,
        i < 6 ? ivory : i === 9 ? red : 0x857567,
        M.Plastic,
      ).pitch = 0.191
  tube(x + 0.273, 1.183, v - 0.14, 0.043, 0.554, steel, 'y')
  part(x + 0.273, 1.477, v - 0.14, 0.36, 0.136, 0.096, 0x45453e, M.Plastic)
  part(x + 0.273, 1.477, v - 0.087, 0.322, 0.092, 0.011, 0x14241e, M.Glazing)
  tube(u, 1.214, v - 0.128, 0.094, 0.163, ivory, 'x', M.Plastic)
  part(u, 1.261, v - 0.048, 0.153, 0.005, 0.158, ivory, M.Plastic)
}

export function cooler(r: Room, x: number, z: number) {
  const { part } = builder(r)
  // Body-centred model, with a side-mounted dispenser and a projecting drip tray.
  part(x, 0.74, z, 0.395, 1.48, 0.402, ivory, M.Plastic).profile = 'waterCooler'
  r.solids.push({ x: x + 0.037, z: z + 0.024, w: 0.521, d: 0.448, h: 1.48, a: 0, prop: true })
}

export function vending(r: Room, x: number, z: number, code: number) {
  const { part, glow, tube } = builder(r)
  // Face away from the back of the second bench, towards the window seats.
  // An aluminium-capped divider sits between the condenser and the bench.
  const back = z + 0.501,
    center = x - 0.19
  part(center, 1.018, back, 2.36, 2.036, 0.066, 0x8e9c98, M.Fabric, true, false)
  for (const edge of [-1, 1]) {
    part(center + edge * 1.173, 1.02, back, 0.037, 2.04, 0.084, 0x545955)
    part(center, 0.073, back + 0.035 * edge, 2.345, 0.146, 0.016, 0x373837)
  }
  part(center, 2.044, back, 2.393, 0.024, 0.087, 0x545955)
  part(center, 0.963, back - 0.037, 2.34, 0.035, 0.012, 0x696e69)
  // A surface outlet with a lead returning behind the cabinet.
  const socket = x - 0.702
  part(socket, 0.418, back - 0.042, 0.104, 0.157, 0.023, ivory, M.Plastic)
  part(socket, 0.397, back - 0.072, 0.051, 0.055, 0.054, rubber, M.Plastic)
  tube(socket, 0.311, back - 0.09, 0.014, 0.17, rubber, 'y')
  tube(socket + 0.141, 0.23, back - 0.09, 0.014, 0.294, rubber, 'x')
  tube(socket + 0.284, 0.23, back - 0.117, 0.014, 0.067, rubber)
  const paint = [0x7d271d, 0x6d3928, 0x86271a][code % 3]
  const body = part(x, 0.94, z, 1, 1.88, 0.84, paint, M.Metal, true, true, Math.PI)
  body.prop = true
  body.profile = 'sodaMachine'
  if (code & 4) glow(x + 0.136, 1.796, z - 0.398, 0.583, 0.007, 0.026, 0.24, 0xffe6b4)
}

export function birthday(r: Room, x: number, z: number, rand: () => number) {
  const { part, tube } = builder(r)
  const y = 0.782
  const cream = 0xedd6a7
  tube(x, y + 0.009, z, 0.366, 0.018, 0x3e3132, 'y')
  tube(x, y + 0.019, z, 0.342, 0.006, 0xb5945c, 'y')
  for (const [height, h, c] of [
    [0.04, 0.036, 0xb98144],
    [0.063, 0.01, cream],
    [0.087, 0.038, 0xc79455],
    [0.115, 0.018, cream],
  ]) {
    part(x, y + height, z, 0.302, h, 0.302, c, M.Plastic).profile = 'cake'
  }
  // Match the missing wedge on each cake layer, leaving crumbs on its tray.
  for (let i = 0; i < 24; i++) {
    const a = -1.01 + i * 0.217
    part(
      x + 0.129 * Math.cos(a),
      y + 0.13,
      z - 0.129 * Math.sin(a),
      0.029,
      0.023,
      0.029,
      cream,
      M.Plastic,
    ).profile = 'bead'
  }
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2,
      d = rand() * 0.115
    const cut = Math.sin(a) < -0.9
    part(
      x + Math.cos(a) * d,
      y + (cut ? 0.024 : 0.126),
      z - Math.sin(a) * d,
      0.008,
      0.004,
      0.004,
      cut ? 0x96632d : [red, blue, 0x366438][i % 3],
      M.Plastic,
      false,
      true,
      a,
    )
  }
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.046
    tube(u, y + 0.164, z, 0.011, 0.082, sign === 1 ? red : blue, 'y', M.Plastic)
    tube(u, y + 0.209, z, 0.002, 0.012, rubber, 'y')
    for (let i = 0; i < 5; i++)
      tube(u, y + 0.136 + i * 0.014, z, 0.0116, 0.004, ivory, 'y', M.Plastic)
  }
}

export function valve(r: Room, x: number, z: number, h: number, turn: number) {
  const { part, tube } = builder(r)
  const y = 1.13
  // A branch runs from the distribution pipe down to a floor flange.
  tube(x, (h - 0.18) / 2, z, 0.129, h - 0.18, 0x786b51, 'y', M.Rust)
  for (const v of [y - 0.157, y + 0.157, 0.078, h - 0.356]) {
    tube(x, v, z, 0.202, 0.063, steel, 'y')
    tube(x, v, z, 0.205, 0.011, rubber, 'y')
  }
  part(x, y, z, 0.234, 0.256, 0.223, red, M.Metal).sphere = true
  tube(x, y, z + 0.164, 0.058, 0.312, steel)
  tube(x, y, z + 0.319, 0.338, 0.033, red).profile = 'rim'
  tube(x, y, z + 0.32, 0.076, 0.055, red)
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * Math.PI) / 3
    const spoke = tube(x, y, z + 0.32, 0.015, 0.311, red)
    spoke.pitch = a
    spoke.a = Math.PI / 2
  }
  tube(x, y, z + 0.355, 0.033, 0.017, steel)
  tube(x, 1.574, z + 0.056, 0.158, 0.124, 0x49433b)
  tube(x, 1.574, z + 0.12, 0.138, 0.009, ivory)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.43
    tube(x + 0.056 * Math.sin(a), 1.574 + 0.056 * Math.cos(a), z + 0.125, 0.006, 0.003, rubber)
  }
  const needle = tube(
    x + 0.022 * Math.cos(turn),
    1.574 - 0.022 * Math.sin(turn),
    z + 0.128,
    0.005,
    0.05,
    red,
  )
  needle.a = Math.PI / 2
  needle.pitch = turn
  r.solids.push({ x, z: z + 0.142, w: 0.304, d: 0.466, h: h - 0.18, a: 0, prop: true })
}

// Steel hand truck. The axle, welded frame, nose plate and cartons
// share the same local origin and floor contact.
export function handTruck(r: Room, x: number, z: number, boxes: number) {
  const { part, tube } = builder(r)
  const paint = 0xa46222
  tube(x, 0.124, z - 0.11, 0.041, 0.586, steel, 'x')
  for (const s of [-1, 1]) {
    const u = x + 0.178 * s
    tube(u, 0.638, z, 0.035, 1.24, paint, 'y')
    tube(u, 1.244, z - 0.085, 0.036, 0.213, paint)
    tube(u, 1.244, z - 0.152, 0.048, 0.143, rubber)
    part(u, 0.123, z - 0.059, 0.041, 0.061, 0.163, paint)
    tube(x + s * 0.252, 0.124, z - 0.11, 0.248, 0.079, rubber, 'x')
    for (const [diameter, length, tone] of [
      [0.157, 0.084, paint],
      [0.105, 0.088, steel],
      [0.048, 0.101, rubber],
    ])
      tube(x + s * 0.252, 0.124, z - 0.11, diameter, length, tone, 'x')
  }
  for (let i = 0; i < 5; i++) part(x, 0.18 + i * 0.231, z, 0.372, 0.077, 0.024, paint)
  // The player can step over the thin plate to push the load from the side.
  const plate = part(x, 0.019, z + 0.178, 0.536, 0.038, 0.412, paint, M.Metal, true)
  plate.prop = plate.supportOnly = true
  let base = 0.038
  for (let j = 0; j < boxes; j++) {
    const w = 0.475 - 0.054 * j,
      h = 0.38 - 0.072 * j,
      d = 0.342 - 0.01 * j
    const v = z + 0.022 + d / 2
    const first = r.boxes.length
    part(x, base + h / 2, v, w, h, d, j ? 0xb98d56 : 0x986941, M.Fabric)
    part(x, base + h, v, 0.068, 0.004, d + 0.005, 0xcdb282, M.Plastic)
    part(x, base + 0.5 * h, v + d / 2, 0.068, h, 0.005, 0xcdb282, M.Plastic)
    part(x - 0.119, base + h * 0.69, v + d / 2 + 0.002, 0.12, 0.084, 0.004, ivory, M.Plastic)
    for (let i = 0; i < 16; i++)
      part(
        x - 0.161 + i * 0.0055,
        base + h * 0.69,
        v + d / 2 + 0.005,
        0.001 + (i % 3) * 0.001,
        0.032,
        0.002,
        rubber,
      )
    parcel(r, first)
    base += h + 0.002
  }
  r.solids.push({ x, z: z - 0.11, w: 0.606, d: 0.256, a: 0, h: 1.27, prop: true })
}

export function floorLamp(r: Room, x: number, z: number, tone: number) {
  const { part, tube } = builder(r)
  const brass = 0x966832
  tube(x, 0.026, z, 0.368, 0.052, 0x433123, 'y')
  tube(x, 0.056, z, 0.286, 0.034, brass, 'y')
  tube(x, 0.768, z, 0.036, 1.416, brass, 'y')
  for (const y of [0.089, 0.152, 1.258, 1.307, 1.459]) tube(x, y, z, 0.064, 0.031, 0x553922, 'y')
  part(x, 1.52, z, 0.487, 0.364, 0.487, tone, M.Fabric).profile = 'shade'
  part(x, 1.526, z, 0.103, 0.141, 0.103, ivory, M.Plastic).sphere = true
  for (const [y, radius] of [
    [1.34, 0.242],
    [1.7, 0.151],
  ])
    tube(x, y, z, 2 * radius, 0.018, 0x80512a, 'y').profile = 'rim'
  for (let j = 0; j < 3; j++) {
    const a = (j * Math.PI * 2) / 3
    const arm = tube(x + 0.074 * Math.sin(a), 1.575, z + 0.074 * Math.cos(a), 0.007, 0.299, brass)
    arm.a = a
    arm.pitch = -Math.PI / 3
  }
  tube(x + 0.008, 1.452, z + 0.056, 0.071, 0.009, brass)
  tube(x + 0.008, 1.286, z + 0.086, 0.004, 0.333, brass, 'y')
  part(x + 0.008, 1.12, z + 0.086, 0.024, 0.041, 0.024, 0x613b24, M.Wood).sphere = true
  r.solids.push({ x, z, w: 0.41, d: 0.41, a: 0, h: 1.71, prop: true })
}

// Emergency intercom on the left tunnel kerb. Model the deep hood,
// grille holes, call button, status light and incoming rigid conduit.
export function intercom(r: Room, z: number) {
  const { part, tube } = builder(r),
    x = 2.104
  const enamel = 0xc7671f
  tube(x, 0.79, z, 0.045, 1.28, steel, 'y')
  tube(x, 0.189, z, 0.094, 0.07, steel, 'y')
  for (let j = 0; j < 3; j++) part(x - 0.048, 0.383 + j * 0.265, z, 0.138, 0.029, 0.062, steel)
  part(x, 1.403, z, 0.215, 0.635, 0.459, enamel)
  part(x + 0.112, 1.402, z, 0.016, 0.529, 0.362, steel)
  part(x + 0.041, 1.724, z, 0.302, 0.026, 0.486, enamel)
  for (const s of [-1, 1]) part(x + 0.115, 1.43, z + s * 0.214, 0.14, 0.584, 0.023, enamel)
  for (let j = -3; j <= 3; j++) part(x + 0.124, 1.492 + j * 0.021, z, 0.008, 0.011, 0.224, rubber)
  for (const [offset, size, tone] of [
    [0.131, 0.114, rubber],
    [0.148, 0.089, red],
  ])
    tube(x + offset, 1.274, z, size, 0.024, tone, 'x')
  tube(x + 0.127, 1.615, z, 0.026, 0.013, 0x8ec689, 'x')
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      tube(x + 0.121, 1.402 + s * 0.241, z + t * 0.158, 0.013, 0.011, rubber, 'x')
  r.solids.push({ x: x + 0.043, z, w: 0.3, d: 0.486, h: 1.74, a: 0, prop: true })
}
