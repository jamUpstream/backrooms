import { M } from '../gen/types'
import { footfall } from './foley'

export const stepRate = 24000
const rad = (2 * Math.PI) / stepRate

// A transient mode with an exponential pitch glide. Descending modes give
// the sole its weight. Small rising modes model collapsing air pockets.
function mode(
  data: Float32Array,
  start: number,
  hz: number,
  glide: number,
  decay: number,
  gain: number,
) {
  const first = Math.round(start * stepRate)
  const n = Math.min(data.length - first, Math.ceil(7 * decay * stepRate))
  const fall = Math.exp(-1 / (decay * stepRate)),
    sweep = fall ** 3
  let phase = 0,
    amp = gain
  for (let i = 0; i < n; i++) {
    phase += rad * (hz + glide)
    data[first + i] += amp * Math.sin(phase) * Math.min(1, i / 48)
    amp *= fall
    glide *= sweep
  }
}

export function synthStep(m: M, rng: () => number, force: number, pace = 1) {
  const wet = m === M.Water
  const data = new Float32Array(stepRate * (wet ? 0.78 : 0.56))
  const layers = footfall(m, rng, force, pace)
  if (wet) {
    // Two overlapping sprays with different drop sizes and a trailing trickle.
    for (let j = 0; j < 88; j++) {
      const u = rng(),
        at = 0.021 + 0.51 * u * u
      const hz = 260 + 2300 * rng() ** 2 + at * 410
      const decay = 0.004 + 0.011 * rng()
      mode(
        data,
        at,
        hz,
        -hz * (0.12 + 0.32 * rng()),
        decay,
        force * (0.018 + 0.032 * rng()) * (1.07 - u * 0.62),
      )
    }
  } else {
    const soft = m === M.Carpet || m === M.Fabric || m === M.Brocade
    const pitch = layers[0][0] / 106
    const roll = layers[1][4]
    const hit = force * (0.94 + 0.1 * rng())
    mode(data, 0, 72 * pitch, 79 * pitch, soft ? 0.033 : 0.042, 0.245 * hit * Math.min(1, pace))
    mode(data, 0.002, 131 * pitch, 54 * pitch, 0.024, 0.101 * hit)
    mode(data, roll, 91 * pitch, 44 * pitch, 0.029, 0.114 * hit)
    if (!soft) mode(data, roll + 0.004, 296 * pitch, 94 * pitch, 0.011, 0.054 * hit)
  }
  for (const [freq, duration, gain, q, delay] of layers) {
    // Resonant noise with a normalized bandwidth. Modulate the resonator
    // on wet strokes so the slosh swells and falls behind the initial splash.
    const start = Math.round(delay * stepRate)
    const n = Math.min(Math.floor(duration * stepRate), data.length - start)
    const attack = wet ? 0.19 : 0.025
    const rate = Math.exp(-(wet ? 5 : 6) / n)
    const r = Math.exp((-0.5 * freq * rad) / q)
    const scale = (wet ? 0.34 : 0.26) * gain * Math.sqrt(1 - r * r)
    let c = 2 * r * Math.cos(freq * rad),
      y = 0,
      z = 0,
      prev = 0,
      env = 1
    for (let i = 0; i < n; i++) {
      const u = i / n
      if (wet && i % 32 === 0)
        c = 2 * r * Math.cos(freq * rad * (1.03 + 0.74 * Math.sin(u * 4.61 + 0.39)))
      const x = rng() * 2 - 1
      const v = c * y - r * r * z + x - prev
      prev = x
      z = y
      y = v
      data[start + i] += v * scale * env * Math.min(1, u / attack, (1 - u) * 30)
      env *= rate
    }
  }
  return data
}
