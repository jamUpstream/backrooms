import { furnishings } from './furnishings'
import { furniture } from './furniture'
import * as T from 'three/webgpu'
import { slideBed, slideThickness } from '../gen/playground'

// Sweep a closed section from the platform to the runout. Use a second
// set of vertices for each cap to keep the moulded edges sharp.
export function chute(steps = 60) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const shape = new T.Shape()
  const b = slideThickness
  shape.moveTo(-0.345, 0)
  shape.lineTo(0.345, 0)
  shape.bezierCurveTo(0.427, 0, 0.407, 0.127, 0.427, 0.174)
  shape.bezierCurveTo(0.444, 0.207, 0.5, 0.195, 0.5, 0.153)
  shape.lineTo(0.5, 0.003)
  shape.quadraticCurveTo(0.5, -b, 0.422, -b)
  shape.lineTo(-0.422, -b)
  shape.quadraticCurveTo(-0.5, -b, -0.5, 0.003)
  shape.lineTo(-0.5, 0.153)
  shape.bezierCurveTo(-0.5, 0.195, -0.444, 0.207, -0.427, 0.174)
  shape.bezierCurveTo(-0.407, 0.127, -0.427, 0, -0.345, 0)
  const path = shape.getPoints(steps >= 40 ? 8 : 4)
  path.pop()
  const n = path.length
  function ring(t: number) {
    const bed = slideBed(t)
    const lip = 1 - 0.65 * T.MathUtils.smoothstep(t, 0.73, 1)
    for (const { x, y } of path) {
      const end = T.MathUtils.smoothstep(t, 0.976, 1)
      positions.push(
        x * (1 - 0.018 * end),
        bed - 0.5 + (y < 0 ? y : y * lip) - end * 0.013,
        t - 0.5,
      )
      uv.push(x + 0.5, t)
    }
  }
  for (let i = 0; i <= steps; i++) {
    ring(i / steps)
    if (!i) continue
    for (let j = 0; j < n; j++) {
      const a = (i - 1) * n + j,
        c = (i - 1) * n + ((j + 1) % n)
      indices.push(a, a + n, c, c, a + n, c + n)
    }
  }
  for (const t of [0, 1]) {
    const offset = positions.length / 3
    ring(t)
    const contour = path.map((_, j) => new T.Vector2().fromArray(positions, (offset + j) * 3))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, []))
      indices.push(offset + a, offset + (t ? b : c), offset + (t ? c : b))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Each panel is instanced as one mesh. The warp and weft meet at each
// crossing and the boundary strands end inside the padded supports.
export function netting() {
  const v: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const cols = 15,
    rows = 10,
    sides = 6
  for (const vertical of [false, true]) {
    const count = vertical ? cols : rows
    const steps = vertical ? rows : cols
    for (let line = 0; line <= count; line++) {
      const a = line / count
      for (let i = 0; i <= steps; i++) {
        const b = i / steps,
          offset = v.length / 3
        const sag = Math.sin(Math.PI * b) * Math.sin(Math.PI * a)
        for (let j = 0; j < sides; j++) {
          const t = (j * Math.PI * 2) / sides
          const d = 0.0041 * Math.cos(t)
          const x = vertical ? a + d : b,
            y = vertical ? b : a + d * 1.42
          v.push(
            x - 0.5,
            y - 0.5 - 0.016 * sag,
            (vertical ? 0.071 : -0.071) + 0.26 * Math.sin(t) + 0.14 * sag,
          )
          uv.push(x, y)
          if (i) {
            const m = offset + j,
              k = offset + ((j + 1) % sides)
            if (vertical) indices.push(m - sides, m, k, k, k - sides, m - sides)
            else indices.push(m - sides, k, m, k, m - sides, k - sides)
          }
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function revolve(profile: number[][]) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    56,
  )
}
export function barrel() {
  return revolve([
    [0.452, -0.496],
    [0.466, -0.5],
    [0.491, -0.5],
    [0.5, -0.485],
    [0.5, 0.485],
    [0.491, 0.5],
    [0.466, 0.5],
    [0.452, 0.496],
    [0.447, 0.478],
    [0.447, -0.478],
    [0.452, -0.496],
  ]).rotateX(Math.PI / 2)
}
export function jug() {
  return revolve([
    [0, -0.5],
    [0.105, -0.5],
    [0.117, -0.488],
    [0.117, -0.385],
    [0.139, -0.361],
    [0.274, -0.321],
    [0.41, -0.269],
    [0.459, -0.206],
    [0.473, -0.161],
    [0.493, -0.151],
    [0.5, -0.138],
    [0.5, -0.076],
    [0.483, -0.058],
    [0.47, -0.05],
    [0.47, 0.196],
    [0.49, 0.209],
    [0.5, 0.228],
    [0.5, 0.285],
    [0.472, 0.299],
    [0.472, 0.358],
    [0.492, 0.378],
    [0.491, 0.429],
    [0.467, 0.468],
    [0.396, 0.498],
    [0.306, 0.5],
    [0.27, 0.483],
    [0, 0.483],
  ])
}
export function slicedCake() {
  const s = new T.Shape()
  s.moveTo(0, 0)
  s.absarc(0, 0, 0.49, -1.12, Math.PI + 1.08, false)
  s.lineTo(0, 0)
  return new T.ExtrudeGeometry(s, {
    steps: 1,
    depth: 0.95,
    bevelSegments: 3,
    bevelSize: 0.01,
    bevelThickness: 0.025,
    curveSegments: 48,
  })
    .translate(0, 0, -0.475)
    .rotateX(-Math.PI / 2)
}
export function tableCover() {
  const geo = new T.BoxGeometry(1, 1, 1, 76, 12, 36)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const fold =
      Math.sin(133 * x + 72 * z + 1.2 * y) * 0.46 +
      Math.sin(201 * x - 93 * z - y) * 0.34 +
      0.2 * Math.sin(81 * x + 31 * z)
    const edge = T.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), 0.44, 0.5)
    const drape = (0.5 - y) * edge
    const corners = T.MathUtils.smoothstep(Math.min(Math.abs(x), Math.abs(z)), 0.35, 0.5)
    const pleat = (0.022 + corners * 0.046) * drape * (1 + fold)
    p.setXYZ(
      i,
      x * (1 + pleat * 0.54),
      y - 0.31 * corners * drape + fold * (drape * 0.057 + 0.005),
      z * (1 + pleat),
    )
  }
  geo.computeVertexNormals()
  return geo
}

function shade() {
  const geo = new T.LatheGeometry(
    [
      [0.475, -0.5],
      [0.491, -0.5],
      [0.3, 0.5],
      [0.285, 0.5],
      [0.475, -0.5],
    ].map(([x, y]) => new T.Vector2(x, y)),
    144,
  )
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const pleat = 1 + 0.035 * Math.cos(36 * Math.atan2(p.getX(i), p.getZ(i)))
    p.setXYZ(i, p.getX(i) * pleat, p.getY(i), p.getZ(i) * pleat)
  }
  geo.computeVertexNormals()
  return geo
}
export const forms = {
  ...furniture,
  ...furnishings,
  slide: chute,
  net: netting,
  barrel,
  rod: () => new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(Math.PI / 2),
  jug,
  cake: slicedCake,
  cloth: tableCover,
  shade,
  bead: () => new T.SphereGeometry(0.5, 14, 10),
}
