import * as T from 'three/webgpu'
import { random } from '../gen/types'

// Each clump shares one blade mesh. The central rib gives the two halves of
// each leaf different normals even at the smallest screen sizes.
export function foliage(grass: boolean) {
  const pos: number[] = [],
    tri: number[] = [],
    uv: number[] = []
  const rng = random(5177)
  for (let i = 0; i < (grass ? 14 : 1); i++) {
    const a = i * 2.39996
    const s = Math.sin(a),
      c = Math.cos(a)
    const spread = grass ? 0.07 + rng() * 0.32 : 1
    const root = grass ? rng() * 0.16 : 0
    const height = grass ? 0.7 + rng() * 0.36 : 0
    const width = grass ? 0.014 + rng() * 0.02 : 0.48
    const twist = grass ? rng() * 1.7 - 0.85 : 0.34
    const rows = grass ? 4 : 10
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const u = pos.length / 3
      const radial = grass ? root + spread * t * t : t
      const y = grass
        ? -0.5 + height * t - spread * t ** 3 * 0.75
        : 0.21 * Math.sin(Math.PI * t) - 0.47 * t ** 3
      const w =
        width * (grass ? 1 - t ** 1.6 : Math.sin(Math.PI * t ** 0.72) ** 0.74 * (1.2 - 0.44 * t))
      for (const side of [-1, 0, 1]) {
        uv.push(side, t)
        const dx = side * w
        const angle = a + twist * t
        pos.push(
          s * radial + dx * Math.cos(angle),
          y + (side ? dx * twist * t * 0.37 : w * 0.29),
          c * radial - dx * Math.sin(angle),
        )
      }
      if (j)
        tri.push(u - 3, u, u + 1, u - 3, u + 1, u - 2, u - 2, u + 1, u + 2, u - 2, u + 2, u - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  // Keep the shared front-side material. The reverse winding covers views from below.
  geometry.setIndex(tri.concat(tri.slice().reverse()))
  return geometry
}
