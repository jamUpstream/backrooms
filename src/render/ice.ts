import * as T from 'three/webgpu'

// Watertight lofts. The broken faces of a bank are flat shaded. A drip has
// vertical flutes, a pinched tip and a smoother wet skin.
export function frozenShape(kind: number) {
  const drip = kind === 20
  const sides = drip ? 13 : 19
  const rings = drip
    ? [0, 0.034, 0.12, 0.26, 0.4, 0.56, 0.73, 0.82, 0.91, 1]
    : [0, 0.31, 0.54, 0.75, 0.88, 0.95, 1]
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (const [j, t] of rings.entries()) {
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides
      const flute = Math.sin(5 * a + 1.7 * t) + 0.42 * Math.sin(a * 3 - 4 * t)
      const radius = drip
        ? (0.019 + 0.37 * Math.pow(t, 0.81) + 0.086 * Math.pow(t, 9)) *
          (1 + 0.096 * flute + 0.047 * Math.cos(26 * t))
        : [0.56, 0.526, 0.484, 0.416, 0.341, 0.225, 0.124][j] *
          (1 + 0.14 * Math.sin(3 * a + t * 3.2) + 0.048 * flute)
      const x = radius * Math.cos(a) + (drip ? 0.109 * (1 - t) ** 2 : 0.09 * t)
      const z = radius * Math.sin(a) + (drip ? 0.047 * Math.sin(t * 4) : -0.11 * t)
      const y = t - 0.5 + (drip ? 0.012 : 0.111) * Math.sin(2 * a + 3 * t) * Math.sin(t * Math.PI)
      points.push(x, y, z)
      uv.push(i / sides, t)
      const b = j * sides + i,
        c = j * sides + ((i + 1) % sides)
      if (j) index.push(b - sides, b, c, c, c - sides, b - sides)
      if (i > 0 && i < sides - 1) {
        if (!j) index.push(0, b, c)
        if (j === rings.length - 1) index.push(j * sides, c, b)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  if (drip) return g
  // Keep a glossy rounded core and small chipped highlights at the edges.
  const out = g.toNonIndexed()
  const smoothed = out.getAttribute('normal').clone()
  out.computeVertexNormals()
  const normals = out.getAttribute('normal')
  for (let j = 0; j < normals.array.length; j++)
    normals.array[j] = 0.31 * normals.array[j] + 0.69 * smoothed.array[j]
  out.normalizeNormals()
  return out
}
