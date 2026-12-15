import { builder } from './build'
import { M, type Room } from './types'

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
  const steel = 0x96988d,
    rubber = 0x373433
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
    tube(wall, y, socket, size + 0.116, 0.043, steel, 'x')
    tube(wall - side * 0.031, y, socket, size + 0.04, 0.03, rubber, 'x')
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        d = size * 0.5 + 0.039
      tube(
        wall - side * 0.024,
        y + Math.cos(a) * d,
        socket + Math.sin(a) * d,
        0.021,
        0.024,
        0xb6996e,
        'x',
      )
    }
    tube(x, y, z - end * 0.018, size + 0.018, 0.042, steel)
  }
  for (const z of [2.81, 4.63, 7.58, 8.99]) {
    tube(x, y, z, size + 0.051, 0.098, rubber)
    tube(x, y, z, size + 0.065, 0.056, steel)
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
    tube(x, y, z, size * 1.15, 0.061, 0x434446)
    part(x, (y + r.h) / 2, z, 0.044, r.h - y, 0.05, 0x787b79)
  }
}
