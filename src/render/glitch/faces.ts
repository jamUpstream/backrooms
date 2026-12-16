import { MathUtils } from 'three/webgpu'
const { clamp } = MathUtils

// The front half gets most of the vertices. Distances are in metres from
// the neck joint. Cache the sculpt so only its pose changes between frames.
export function sculpt(seed: number, grip: boolean) {
  const columns = 64,
    rows = 50
  const data = new Float32Array(columns * (rows + 1) * 6)
  let at = 0
  const bell = (u: number, v: number) => Math.exp(-u * u - v * v)
  const phase = seed % 157
  const lean = 0.005 * Math.sin(phase)
  for (let j = 0; j <= rows; j++) {
    const v = j / rows
    const y = (v - 0.56) * 0.461
    const round = Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2))
    const jaw = clamp(-y * 6.1, 0, 1)
    const w = (0.151 - 0.066 * jaw + 0.017 * bell(0, (y - 0.069) / 0.078)) * round + 0.0002
    const d = (0.17 - 0.068 * jaw) * round
    for (let i = 0; i < columns; i++) {
      const a = (i / columns - 0.5) * 2
      const theta = Math.PI * (0.53 * a + 0.47 * a * a * a)
      const x = w * Math.sin(theta)
      const front = Math.cos(theta)
      const u = Math.abs(x)
      let z = -front * d - 0.089 * jaw
      let light = 0.78 + 0.18 * v
      if (front > 0) {
        const bx = (u - 0.067) / 0.057,
          by = (y - 0.049 - lean * Math.sign(x) - 0.008 * bx) / (x > 0 || grip ? 0.034 : 0.048)
        const orbit = bx * bx + by * by
        const brow = bell(bx, (y - 0.104 + 0.012 * bx) / 0.029)
        const ridge = bell((u - 0.098) / 0.052, (y + 0.013 - 0.02 * bx) / 0.022)
        const hollow = bell((u - 0.089) / 0.035, (y + 0.07) / 0.065)
        const bridge = bell(x / 0.021, (y - 0.025) / 0.076)
        const nostril = bell((u - 0.014) / 0.008, (y + 0.024) / 0.012)
        const muzzle = bell(x / 0.028, (y + 0.008) / 0.027)
        const lipWidth =
          (grip ? 0.009 : 0.036) * (1.06 + 1.9 * (y + 0.13) + 0.074 * Math.sin(y * 131))
        const lips =
          ((x - lean * jaw - 0.009 * Math.sin(y * 19)) / lipWidth) ** 2 + ((y + 0.143) / 0.091) ** 2
        const rim = bell((lips - 1) / 0.24, 0)
        const inside = clamp((1.09 - lips) * 2.8, 0, 1)
        const socket = clamp((1.37 - orbit) * 0.91, 0, 1)
        const furrow = Math.sin(188 * u + 11 * y + 14 * jaw + phase)
        const edge = bell((u - 0.064) / 0.025, (y + 0.128) / 0.084)
        z +=
          (grip ? 0.027 : 0.061) * socket -
          0.023 * brow -
          0.021 * ridge +
          0.036 * hollow -
          0.028 * bridge -
          0.031 * muzzle +
          0.021 * nostril +
          0.056 * inside -
          0.009 * rim +
          0.006 * edge * furrow
        light *=
          (1 - (grip ? 0.45 : 0.86) * socket) *
          (1 - 0.68 * nostril) *
          (1 - 0.42 * hollow) *
          (1 - 0.984 * inside) *
          (1 - 0.25 * rim) *
          (1 + 0.17 * brow + 0.21 * ridge + 0.38 * edge * furrow)
        if (grip) {
          // A second, almost sealed fold across each empty orbit.
          const fold = bell(bx, (y - 0.048 - 0.009 * bx) / 0.009)
          z += 0.012 * fold
          light *= 1 - 0.94 * fold
          const seam = bell(x / 0.067, (y + 0.082) / 0.089)
          const tuck = 0.5 + 0.5 * Math.cos(286 * x + 26 * y + phase)
          light *= 1 - 0.36 * tuck * seam
          z += 0.01 * tuck * seam
        }
      } else light *= 0.55
      const mottling = Math.sin(theta * 13 + phase + 6 * y) * Math.cos(73 * y - theta * 3)
      const grain = Math.sin(i * 731.77 + j * 313.57 + phase)
      light *= 1 + 0.19 * mottling + 0.117 * grain
      const s = grip ? 0.76 : 1
      data[at++] = s * (x + lean * jaw)
      data[at++] = s * y
      data[at++] = s * (z + 0.0016 * mottling + 0.00085 * grain)
      data[at++] = light * (grip ? 0.39 : 0.61)
      data[at++] = light * (grip ? 0.342 : 0.524)
      data[at++] = light * (grip ? 0.27 : 0.407)
    }
  }
  return { columns, data }
}
