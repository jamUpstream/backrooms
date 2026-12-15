import * as T from 'three/webgpu'

// A sheet over a chair. Rows run from the back crest over the arms to
// the loose hem. The front sags deeper than the two sides of the seat.
export function shroud() {
  const geo = new T.BufferGeometry()
  const vertices: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const sides = 112
  const rings = [
    [0.01, 0.004, -0.31, 0.498],
    [0.337, 0.072, -0.31, 0.494],
    [0.394, 0.089, -0.31, 0.47],
    [0.423, 0.121, -0.299, 0.39],
    [0.431, 0.207, -0.235, 0.275],
    [0.436, 0.309, -0.12, 0.159],
    [0.438, 0.381, -0.059, 0.105],
    [0.445, 0.419, -0.026, 0.04],
    [0.45, 0.439, -0.013, -0.092],
    [0.456, 0.451, 0, -0.245],
    [0.466, 0.466, 0, -0.418],
    [0.475, 0.476, 0, -0.482],
  ]
  for (const [j, [w, d, cz, y]] of rings.entries()) {
    for (let i = 0; i <= sides; i++) {
      const t = (i * 2 * Math.PI) / sides
      const corner = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.36)
      const u = corner(Math.cos(t)),
        v = corner(Math.sin(t))
      const weight = Math.min(1, j / 8)
      const fold =
        Math.sin(t * 17 + j * 0.08) +
        0.51 * Math.sin(t * 37 - j * 0.18) +
        0.33 * Math.sin(t * 23 + j * 0.28)
      const loose = fold * weight * 0.013
      const sag = 0.112 * (1 - u * u) * Math.sin(Math.PI * Math.max(0, Math.min(1, (j - 3) / 6)))
      vertices.push(
        (w + loose) * u,
        y - sag + weight * 0.008 * Math.sin(9 * t + j * 0.13),
        cz + (d + loose) * v,
      )
      uv.push(i / sides, 1 - j / (rings.length - 1))
      const a = j * (sides + 1) + i
      if (i < sides && j > 0) idx.push(a - sides - 1, a - sides, a, a - sides, a + 1, a)
    }
  }
  for (let i = 1; i < sides - 1; i++) idx.push(0, i + 1, i)
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}
