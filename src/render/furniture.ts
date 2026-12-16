import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Bend in physical space before scaling the shared mesh to its instance.
// In particular the rail thickness must not track the height of the backrest.
function rail(points: number[][], radius: number, closed = false) {
  const curve = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    closed,
  )
  return new T.TubeGeometry(curve, points.length * 6, radius, 12, closed)
}
function shapedBox(
  radius: number,
  warp: (x: number, y: number, z: number) => [number, number, number],
) {
  const g = new RoundedBoxGeometry(1, 1, 1, 6, radius)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...warp(p.getX(i), p.getY(i), p.getZ(i)))
  g.computeVertexNormals()
  return g
}
export const furniture = {
  // Unit half-circle in the YZ plane. Each end is tangent to a vertical post.
  poolRail: () => new T.TorusGeometry(1, 0.11, 16, 40, Math.PI).rotateY(Math.PI / 2),
  chairFrame: () =>
    rail(
      [
        [0, 0.015, -0.227],
        [0, 0.314, -0.18],
        [0, 0.364, -0.164],
        [0, 0.387, -0.123],
        [0, 0.388, 0],
        [0, 0.387, 0.123],
        [0, 0.364, 0.164],
        [0, 0.314, 0.18],
        [0, 0.015, 0.227],
      ],
      0.015,
    ),
  chairSpine: () =>
    rail(
      [
        [0, 0.386, -0.066],
        [0, 0.386, -0.158],
        [0, 0.412, -0.2],
        [0, 0.499, -0.207],
        [0, 0.76, -0.242],
      ],
      0.014,
    ),
  chairBack: () =>
    shapedBox(0.175, (x, y, z) => [x * (1 - 0.085 * y), y, z + 1.18 * x * x - 0.51 * y]),
  upholstery: () =>
    shapedBox(0.16, (x, y, z) => [x, y * (0.99 - 0.145 * (1 - 4 * x * x) * (1 - 4 * z * z)), z]),
  piping: () =>
    rail(
      [
        [-0.181, 0, -0.218],
        [0.181, 0, -0.218],
        [0.225, 0, -0.2],
        [0.243, 0, -0.153],
        [0.243, 0, 0.151],
        [0.224, 0, 0.203],
        [0.18, 0, 0.22],
        [-0.18, 0, 0.22],
        [-0.224, 0, 0.203],
        [-0.243, 0, 0.151],
        [-0.243, 0, -0.153],
        [-0.225, 0, -0.2],
      ],
      0.0036,
      true,
    ),
  trolleyBow: () =>
    rail(
      [
        [-0.489, 0.25, 0],
        [-0.489, 1.22, 0],
        [-0.465, 1.425, 0],
        [-0.369, 1.584, 0],
        [-0.204, 1.688, 0],
        [0, 1.716, 0],
        [0.204, 1.688, 0],
        [0.369, 1.584, 0],
        [0.465, 1.425, 0],
        [0.489, 1.22, 0],
        [0.489, 0.25, 0],
      ],
      0.022,
    ),
  monitorFace: () => new RoundedBoxGeometry(1, 1, 1, 4, 0.061),
  caseHalf: () => new RoundedBoxGeometry(1, 1, 1, 5, 0.078),
  strap: () => new RoundedBoxGeometry(1, 1, 1, 5, 0.058),
  monitorShell: () =>
    shapedBox(0.055, (x, y, z) => {
      const taper = 1 - 0.19 * T.MathUtils.smoothstep(-z, -0.21, 0.43)
      return [x * taper, y * taper, z]
    }),
  mouse: () => shapedBox(0.41, (x, y, z) => [x * (1 + 0.17 * z), y - 0.12 * z - 0.31 * z * z, z]),
  lead: () =>
    rail(
      [
        [0.344, 0, 0.306],
        [0.349, 0, 0.23],
        [0.388, 0, 0.147],
        [0.393, 0, -0.135],
        [0.348, 0, -0.258],
        [0.25, 0, -0.32],
        [0.141, 0, -0.317],
        [0.126, 0, -0.255],
      ],
      0.0032,
    ),
  bell: () =>
    new T.LatheGeometry(
      [
        [0, -0.5],
        [0.46, -0.5],
        [0.5, -0.47],
        [0.5, -0.39],
        [0.452, -0.372],
        [0.44, -0.18],
        [0.426, -0.045],
        [0.389, 0.065],
        [0.331, 0.161],
        [0.232, 0.231],
        [0.126, 0.256],
        [0.054, 0.257],
        [0.054, 0.39],
        [0.123, 0.39],
        [0.123, 0.475],
        [0.09, 0.5],
        [0, 0.5],
      ].map(([x, y]) => new T.Vector2(x, y)),
      48,
    ),
}
