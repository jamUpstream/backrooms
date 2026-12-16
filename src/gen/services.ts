import { builder } from './build'
import { M, type Room } from './types'

// Pipe foot and band dimensions refer to a 276 mm outside diameter.
export function pipeFoot(r: Room, x: number, y: number, z: number, diameter: number, side = 0) {
  const scale = diameter / 0.276
  const foot = builder(r).part(
    x,
    y,
    z,
    0.342 * scale,
    0.342 * scale,
    0.077 * scale,
    0x96988d,
    M.Metal,
    false,
    true,
    (side * Math.PI) / 2,
  )
  foot.profile = 'pipeFoot'
  if (!side) foot.pitch = -Math.PI / 2
  return foot
}

export function pipeBand(
  r: Room,
  x: number,
  y: number,
  z: number,
  diameter: number,
  vertical = false,
) {
  const scale = diameter / 0.276
  const band = builder(r).part(x, y, z, 0.345 * scale, 0.316 * scale, 0.096 * scale, 0x96988d)
  band.profile = 'pipeBand'
  if (vertical) band.pitch = Math.PI / 2
}

export function handwheel(
  r: Room,
  x: number,
  y: number,
  z: number,
  diameter: number,
  yaw: number,
  turn: number,
) {
  const wheel = builder(r).part(
    x,
    y,
    z,
    (0.072 * diameter) / 0.338,
    diameter,
    diameter,
    0x98251d,
    M.Metal,
    false,
    true,
    yaw - Math.PI / 2,
  )
  wheel.profile = 'handwheel'
  wheel.pitch = -turn
}

export function pressureGauge(
  r: Room,
  x: number,
  y: number,
  z: number,
  diameter: number,
  turn: number,
) {
  const { part } = builder(r)
  const depth = (0.093 * diameter) / 0.158
  part(x, y, z, diameter, diameter, depth, 0x49433b).profile = 'gaugeCase'
  const pointer = part(
    x,
    y,
    z,
    depth,
    diameter,
    diameter,
    0x98251d,
    M.Metal,
    false,
    true,
    -Math.PI / 2,
  )
  pointer.profile = 'gaugePointer'
  // Dial markings run clockwise from the twelve o'clock reference.
  pointer.pitch = Math.PI / 2 - turn
}

// The bend mesh is a quarter torus in +X,+Z with centreline radius 0.86 times OD.
export function returnPipe(
  r: Room,
  x: number,
  y: number,
  side: number,
  size: number,
  color: number,
  material: M,
) {
  const { tube, part } = builder(r)
  const radius = 0.86 * size
  const steel = 0x96988d
  const wall = x + side * 0.34
  const run = 3.44
  tube(x, y, 5.9, size, run * 2, color, 'z', material)
  for (const end of [-1, 1]) {
    const z = 5.9 + end * run
    const angle = side < 0 ? (end > 0 ? 0 : Math.PI / 2) : end > 0 ? -Math.PI / 2 : Math.PI
    part(x + side * radius, y, z, size, size, size, color, material, false, true, angle).profile =
      'bend'
    const socket = z + end * radius
    const stub = 0.36 - radius
    tube(x + side * (radius + stub / 2), y, socket, size, stub, color, 'x', material)
    pipeFoot(r, wall, y, socket, size, -side)
    tube(x, y, z - end * 0.018, size + 0.018, 0.042, steel)
  }
  for (const z of [2.81, 4.63, 7.58, 8.99]) {
    pipeBand(r, x, y, z, size)
    part(x + side * 0.184, y, z, 0.37, 0.064, 0.065, steel)
    part(wall, y, z, 0.041, 0.149, 0.106, steel)
  }
}

// Terminate overhead runs inside service boxes. Adjacent bays can have
// different heights, orientations or no matching trunk at all.
export function overhead(r: Room, x: number, y: number, size: number, color: number, m = M.Metal) {
  const { tube, part } = builder(r)
  tube(x, y, 6, size, 11.56, color, 'z', m)
  for (const z of [0.22, 11.78]) {
    const bottom = y - size * 0.65
    part(x, (r.h + bottom) / 2, z, size * 1.43, r.h - bottom, 0.245, 0x514f4b)
    tube(x, y, z + (z < 6 ? 0.133 : -0.133), size * 1.22, 0.056, 0x88877d)
  }
  for (const z of [3.22, 8.78]) {
    pipeBand(r, x, y, z, size)
    part(x, (y + r.h) / 2, z, 0.044, r.h - y, 0.05, 0x787b79)
  }
}
