import { builder } from './build'
import { handwheel, pipeFoot, pipeBand, pressureGauge } from './services'
import { parcel } from './loose'
import { M, type Room } from './types'

const ivory = 0xe2d9b9,
  red = 0x98251d,
  rubber = 0x242426,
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
  const { part } = builder(r)
  r.solids.push({ x, z, w: 0.992, d: 2.26, a: 0, h: 0.93, prop: true })
  part(x, 0.4935, z, 0.992, 0.987, 2.26, ivory, M.Metal).profile = 'checkoutLane'
  const worktop = 0.909
  part(x - 0.136, worktop + 0.636 / 2, z + 0.706, 0.509, 0.636, 0.453, ivory, M.Plastic).profile =
    'cashRegister'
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
  tube(x, (h - 0.18) / 2, z, 0.129, h - 0.18, 0x786b51, 'y', M.Rust)
  pipeFoot(r, x, 0, z, 0.129)
  pipeBand(r, x, h - 0.356, z, 0.129, true)
  part(x, y, z, 0.232, 0.386, 0.323, red).profile = 'globeValve'
  handwheel(r, x, y, z + 0.32, 0.338, 0, turn)
  pressureGauge(r, x, 1.574, z + 0.056, 0.158, turn)
  r.solids.push({ x, z: z + 0.142, w: 0.304, d: 0.466, h: h - 0.18, a: 0, prop: true })
}

// Keep the cartons separate from the fixed frame and the loading plate.
export function handTruck(r: Room, x: number, z: number, boxes: number) {
  const { part } = builder(r)
  part(x, 0.635, z, 0.606, 1.27, 0.622, 0xa46222).profile = 'handTruck'
  // The toe is part of the mesh. Its support catches cartons but allows a player to step over.
  r.solids.push({
    x,
    z: z + 0.178,
    w: 0.536,
    d: 0.412,
    a: 0,
    h: 0.038,
    prop: true,
    supportOnly: true,
  })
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

// Assemble a double-sided gondola from three bays. Only the decks and
// backs change length. Posts, slot spacing and ticket widths stay fixed.
export function marketRack(
  r: Room,
  x: number,
  z: number,
  length: number,
  paint: number,
  rng: () => number,
) {
  const { part } = builder(r)
  const post = 0.064,
    pitch = (length - post) / 3
  r.solids.push({ x, z, w: 0.96, d: length, a: 0, h: 1.912, prop: true })
  for (let i = 0; i < 4; i++) {
    const v = z + (i - 1.5) * pitch
    part(x, 0.956, v, 0.96, 1.912, post, paint).profile = 'rackPost'
    if (i < 3)
      part(x, 0.95, z + (i - 1) * pitch, 0.854, 1.9, pitch - post, paint).profile = 'rackBack'
  }
  // The middle pair can sit one slot higher or lower. Derive this from
  // the seeded run length without changing downstream layout rolls.
  const offset = ((Math.floor(length * 100) % 3) - 1) * 0.05
  for (let j = 0; j < 5; j++) {
    const y = 0.235 + j * 0.4 + (j === 2 ? offset : 0)
    for (let i = -1; i <= 1; i++) {
      const deck = part(x, y, z + i * pitch, 0.96, 0.13, pitch - 0.002, paint)
      deck.profile = 'rackShelf'
      // Both faces use the same rail, so alternate the direction of the worn finish.
      if ((i + j + Math.floor(length * 10)) & 1) deck.a = Math.PI
    }
    for (const side of [-1, 1]) {
      const labels: number[] = []
      for (let i = 0; i < 5; i++) {
        if (rng() < 0.59) continue
        const v = z + length * (rng() - 0.5) * 0.935
        // Leave the joints between adjacent ticket channels clear.
        if (Math.abs(Math.abs(v - z) - pitch / 2) < 0.047) continue
        if (labels.some((other) => Math.abs(other - v) < 0.095)) continue
        labels.push(v)
        part(
          x + side * 0.478,
          y - 0.011,
          v,
          0.089,
          0.039,
          0.0025,
          ivory,
          M.Plastic,
          false,
          true,
          (side * Math.PI) / 2,
        ).profile = 'shelfTicket'
      }
    }
  }
}

export function floorLamp(r: Room, x: number, z: number, tone: number) {
  const { part } = builder(r)
  part(x, 0.855, z, 0.488, 1.71, 0.488, tone, M.Fabric).profile = 'readingLamp'
  r.solids.push({ x, z, w: 0.41, d: 0.41, a: 0, h: 1.71, prop: true })
}

// The conduit shoe sits on the tunnel kerb. Brackets reach the wall at x=2.
export function intercom(r: Room, z: number) {
  const x = 2.104
  builder(r).part(
    x,
    0.154 + 1.585 / 2,
    z,
    0.486,
    1.585,
    0.3,
    0xc7671f,
    M.Metal,
    false,
    true,
    Math.PI / 2,
  ).profile = 'intercom'
  r.solids.push({ x: x + 0.043, z, w: 0.3, d: 0.486, h: 1.74, a: 0, prop: true })
}
