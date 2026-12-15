import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Lathed cross sections are normalized to an instance one metre across.
function turn(points: number[][], segments = 64) {
  return new T.LatheGeometry(
    points.map(([r, h]) => new T.Vector2(r, h)),
    segments,
  )
}
export function fitting(kind: number): T.BufferGeometry {
  if (kind === 11 || kind === 12 || kind === 14) {
    const glass = kind === 11,
      handset = kind === 12
    const g = new RoundedBoxGeometry(
      1,
      1,
      1,
      glass ? 10 : handset ? 8 : 4,
      glass ? 0.11 : handset ? 0.29 : 0.19,
    )
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if (glass) {
        // A thick convex CRT with a curved phosphor surface behind the bezel.
        const rim = 1 - 3.7 * x * x
        p.setZ(i, 0.44 * z + 0.26 * rim * (1 - 3.7 * y * y))
      } else if (handset) {
        const end = Math.min(1, Math.abs(x) * 2) ** 3
        p.setXYZ(i, x, y * (0.59 + 0.41 * end) + 0.19 - end * 0.36, z * (0.61 + 0.39 * end))
      } else {
        const u = 1 - 3.86 * x * x,
          v = 1 - 3.86 * z * z
        p.setY(i, y * (0.89 + 0.11 * v * u))
      }
    }
    g.computeVertexNormals()
    return g
  }
  if (kind === 13)
    return turn([
      [0, -0.5],
      [0.49, -0.49],
      [0.49, -0.41],
      [0.45, -0.35],
      [0.398, -0.26],
      [0.383, -0.14],
      [0.412, 0.02],
      [0.446, 0.2],
      [0.458, 0.4],
      [0.49, 0.428],
      [0.5, 0.48],
      [0.473, 0.5],
      [0.409, 0.5],
      [0.396, 0.473],
      [0.354, -0.08],
      [0.32, -0.31],
      [0, -0.33],
    ]).rotateX(-Math.PI / 2)
  if (kind === 15) return new T.SphereGeometry(0.5, 72, 56)
  if (kind === 16)
    return turn([
      [0.49, -0.5],
      [0.5, -0.482],
      [0.48, -0.464],
      [0.144, 0.45],
      [0.141, 0.482],
      [0.13, 0.5],
      [0.103, 0.5],
      [0.106, 0.464],
      [0.115, 0.445],
      [0.444, -0.48],
      [0.49, -0.5],
    ]).rotateX(-Math.PI / 2)
  if (kind === 17)
    return turn(
      [
        [0.492, -0.5],
        [0.5, -0.487],
        [0.405, 0.489],
        [0.4, 0.5],
      ],
      48,
    ).rotateX(-Math.PI / 2)
  if (kind === 18) return new RoundedBoxGeometry(1, 1, 1, 3, 0.147)
  if (kind === 19)
    return turn(
      [
        [0, -0.5],
        [0.447, -0.5],
        [0.488, -0.47],
        [0.5, -0.37],
        [0.498, 0.27],
        [0.481, 0.36],
        [0.416, 0.423],
        [0.316, 0.463],
        [0.153, 0.495],
        [0, 0.5],
      ],
      36,
    ).rotateX(Math.PI / 2)
  throw new Error('Unknown fitting ' + kind)
}
