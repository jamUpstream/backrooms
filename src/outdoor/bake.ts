import { random } from '../gen/types'
// A wrapping fractal field. Red and green are the same cloud field a texel
// apart for grazing light. Blue holds fine breakup for gravel and cirrus.
function field(seed: number) {
  const rnd = random(seed ^ 83271),
    size = 512
  const a = new Float32Array(size * size)
  const bytes = new Uint8Array(size * size * 4)
  for (let n = 4; n <= size; n *= 2) {
    const lut = Float32Array.from({ length: n * n }, () => rnd() - 0.5)
    const smooth = (v: number) => v * v * (3 - 2 * v)
    const sample = (x: number, y: number) => lut[(x % n) + n * (y % n)]
    const amp = 0.6 * Math.pow(n / 4, -0.66)
    for (let i = 0; i < a.length; i++) {
      const x = ((i % size) * n) / size,
        y = (Math.floor(i / size) * n) / size
      const ix = Math.floor(x),
        iy = Math.floor(y),
        u = smooth(x - ix),
        v = smooth(y - iy)
      a[i] +=
        amp *
        ((sample(ix, iy) * (1 - u) + sample(ix + 1, iy) * u) * (1 - v) +
          (sample(ix, iy + 1) * (1 - u) + sample(ix + 1, iy + 1) * u) * v)
    }
  }
  for (let i = 0; i < a.length; i++) {
    bytes[4 * i] = Math.max(0, Math.min(255, 128 + a[i] * 255))
    bytes[4 * i + 1] = Math.max(0, Math.min(255, 128 + a[(i + size * 2 + 1) % a.length] * 255))
    bytes[4 * i + 2] = rnd() * 256
    bytes[4 * i + 3] = 255
  }
  return bytes
}
function meadow(seed: number) {
  const rng = random(seed ^ 0x8539)
  const vertices: number[] = [],
    colors: number[] = [],
    faces: number[] = []
  function vert(x: number, y: number, z: number, v: number) {
    vertices.push(x, y, z)
    colors.push(v * 0.99, v * (0.49 + 0.19 * rng()), v * 0.105)
  }
  for (let i = 0; i < 21500; i++) {
    const z = rng() * 10.6,
      x = (rng() - 0.5) * (7 + z * 1.88)
    const verge = Math.max(Math.abs(x) - 1.36, z - 4.42)
    if (z < 0.57 || verge < -0.035 - rng() * 0.115) continue
    const patch = Math.sin(x * 1.9 + z) * Math.sin(z * 2.15) + 0.5 * Math.sin(x * 5 - z * 0.56)
    const height =
      (0.27 + 0.12 * patch + 0.37 * rng()) *
      Math.max(0.14, Math.min(1, 0.47 + verge * 2)) *
      (1 - 0.58 * Math.exp(-x * x * 0.97))
    const shadow = Math.abs(x - 0.229 * z + 4.66) < 0.21 || Math.abs(x - 0.229 * z - 0.175) < 0.14
    const v = (0.13 + rng() ** 2 * 0.63) * (shadow ? 0.36 : 1)
    for (let j = 0; j < 3; j++) {
      const h = height * (0.48 + 0.71 * rng())
      const w = 0.005 + 0.009 * rng(),
        dx = (rng() - 0.33) * h,
        dz = (rng() - 0.5) * h * 0.73
      const k = vertices.length / 3
      vert(x - w, 0, -z, v * 0.056)
      vert(x + w, 0, -z, v * 0.065)
      vert(x + dx * 0.27 - w * 0.64, h * 0.62, -z + dz * 0.26, v * 0.51)
      vert(x + dx * 0.27 + w * 0.64, h * 0.62, -z + dz * 0.26, v * 0.55)
      vert(x + dx, h, -z + dz, v)
      faces.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4)
      if (!j && rng() < 0.17) {
        const dx2 = x + dx * 1.34,
          dz2 = -z + dz * 1.28
        vert(dx2 - 0.014, h * 1.22, dz2, v * 1.48)
        vert(dx2 + 0.014, h * 1.22, dz2, v * 1.4)
        vert(dx2 + dx * 0.12, h * 1.31, dz2, v * 1.8)
        faces.push(k + 4, k + 5, k + 6, k + 5, k + 6, k + 7)
      }
    }
  }

  return {
    points: new Float32Array(vertices),
    tints: new Float32Array(colors),
    indices: new Uint32Array(faces),
  }
}
// Generate distant trees once as transparent, layered branch silhouettes.
function treeLine(seed: number, layer: number) {
  const c = new OffscreenCanvas(4096, 640)

  const pen = c.getContext('2d')!,
    rng = random(seed ^ 0x8145 ^ layer)
  pen.translate(0, 640)
  pen.scale(1, -1)
  const bark = ['#251f20', '#64423b', '#a45d44'][layer]
  const leaf = ['#302922', '#614033', '#a5664c'][layer]
  pen.fillStyle = bark
  pen.strokeStyle = bark
  pen.beginPath()
  pen.moveTo(0, 640)
  for (let i = 0; i < 4096; i += 4)
    pen.lineTo(i, 617 - layer * 16 - 12 * Math.sin(i * 0.006) - rng() * 4)
  pen.lineTo(4096, 640)
  pen.fill()
  function fork(x: number, y: number, a: number, h: number, d: number) {
    const xx = x + Math.sin(a) * h,
      yy = y - Math.cos(a) * h
    pen.beginPath()
    pen.lineWidth = Math.max(0.65, h * 0.112)
    pen.moveTo(x, y)
    pen.quadraticCurveTo((x + xx) * 0.5 + h * (rng() - 0.5) * 0.14, (y + yy) * 0.5, xx, yy)
    pen.stroke()
    if (d === 0) {
      pen.fillStyle = rng() < 0.49 ? leaf : bark
      for (let i = 0; i < 16; i++) {
        const r = h * (0.06 + 0.31 * rng()) + 0.61
        pen.beginPath()
        pen.ellipse(
          xx + (rng() - 0.5) * h * 2.25,
          yy + (rng() - 0.5) * h * 1.84,
          r,
          r * 0.65,
          rng() * 1.4,
          0,
          6.29,
        )
        pen.fill()
      }
      return
    }
    for (const dir of [-1, 1])
      fork(xx, yy, a * 0.77 + dir * (0.19 + 0.65 * rng()), h * (0.56 + 0.27 * rng()), d - 1)
    if (d > 3 && rng() < 0.45) fork(xx, yy, a * 0.65, h * 0.76, d - 1)
  }
  for (let i = 0; i < 100; i++) {
    const x = 4096 * rng(),
      h = (8 + rng() ** 2 * 45) * (layer ? 0.78 : 1)
    if ((x > 2160 && x < 2460) || (layer === 0 && x > 1920 && x < 2580)) continue
    fork(x, 627 - layer * 14, (rng() - 0.5) * 0.29, h, 5)
  }
  if (layer === 0) {
    fork(1750, 634, -0.088, 113, 8)
    fork(1790, 625, 0.13, 86, 7)
    fork(2830, 628, 0.07, 116, 8)
  }

  return new Uint8Array(pen.getImageData(0, 0, 4096, 640).data.buffer)
}
export function bakeDusk(seed: number) {
  return { noise: field(seed), ...meadow(seed), trees: [0, 1, 2].map((i) => treeLine(seed, i)) }
}
export type Scenery = ReturnType<typeof bakeDusk>
