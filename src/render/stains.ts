import * as T from 'three/webgpu'
import { hash, random } from '../gen/types'
import { terrain } from '../gen/routes'
import { well, inside } from '../water/volumes'
import type { Floor } from '../save/schema'
import type { Point } from '../ai/navigation'

// Isolated transfer stains. Omit both ends, never align the drag with the route.
export function stains(
  seed: number,
  p: Floor,
  routes: Point[][],
  clear: boolean,
  spots: Point[] = [],
) {
  const pos: number[] = [],
    colors: number[] = [],
    color = new T.Color()
  let rng = random(hash(seed ^ 0x37a6, p.level, p.storey))
  function mark(x: number, z: number) {
    const basin = well(seed, p.level, p.storey, Math.floor(x / 12), Math.floor(z / 12))
    if (basin && inside(basin, x, z) < 5.4) return
    const y = terrain(seed, p.level, x, z, p.storey)
    if (y !== 0) return
    const theta = rng() * Math.PI * 2,
      c = Math.cos(theta),
      s = Math.sin(theta)
    const smear = 0.12 + rng() * 0.17
    for (let n = 0; n < 28; n++) {
      const strand = n < 6,
        u = strand ? (rng() - 0.5) * 0.112 : (rng() - 0.5) * 0.49,
        v = strand ? (rng() - 0.5) * 0.16 : (rng() - 0.5) * 0.86,
        w = n === 0 ? 0.062 : strand ? 0.004 + rng() * 0.015 : 0.003 + 0.021 * rng() ** 3,
        h = strand ? smear * (0.4 + rng() * 0.65) : w * (1 + rng())
      const size = strand ? 42 : 10
      const ink = rng() < 0.45 ? 0x500e08 : 0x721912
      const point = (a: number, b: number, f: number) => {
        pos.push(x + c * a - s * b, y + 0.006 + n * 0.00022, z + s * a + c * b)
        color.setHex(ink).multiplyScalar(f)
        colors.push(color.r, color.g, color.b)
      }
      const edge = Array.from({ length: size }, (_, m) => {
        const r = 1 - rng() * (strand ? 0.47 : 0.18),
          a = (m * 2 * Math.PI) / size
        return [u + w * Math.cos(a) * r * (1 - 0.34 * Math.sin(a)), v + h * Math.sin(a) * r]
      })
      for (let m = 0; m < size; m++) {
        const a = edge[m],
          b = edge[(m + 1) % size]
        point(u, v, 0.54)
        point(b[0], b[1], 1)
        point(a[0], a[1], 0.83)
      }
    }
  }
  for (const route of routes) {
    for (
      let i = 19 + Math.floor(rng() * 28);
      i < route.length - 24;
      i += Math.floor((clear ? 32 : 51) + rng() * 46)
    ) {
      const x = route[i].x + rng() * 0.36 - 0.18,
        z = route[i].z + rng() * 0.36 - 0.18
      mark(x, z)
    }
  }
  for (const q of spots) {
    rng = random(hash(seed, Math.round(q.x * 8), Math.round(q.z * 8)))
    mark(q.x, q.z)
  }
  if (!pos.length) return
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geo
}
