import { random } from '../../gen/types'
export type WaterSound = 'plunge' | 'surface' | 'stroke' | 'wash' | 'bubbles' | 'drip'
export const sampleRate = 24000

// A short low turbulence envelope and scattered, rising cavity resonances.
// Render mono once per timbre. Playback position and rate vary with each stroke.
export function synthWater(kind: WaterSound, seed: number) {
  const r = random(seed)
  const [seconds, base, air, grains, hz] = {
    plunge: [1.3, 0.79, 0.27, 66, 124],
    surface: [1.24, 0.54, 0.34, 51, 315],
    stroke: [0.74, 0.52, 0.21, 32, 242],
    wash: [0.88, 0.37, 0.045, 21, 106],
    bubbles: [0.77, 0.08, 0.01, 12, 147],
    drip: [0.39, 0.024, 0.055, 3, 632],
  }[kind]
  const pcm = new Float32Array(Math.floor(seconds * sampleRate))
  let slow = 0,
    fast = 0,
    prev = 0
  for (let i = 0; i < pcm.length; i++) {
    const t = i / pcm.length
    const white = 2 * r() - 1
    slow += (white - slow) * 0.048
    fast += (white - fast) * 0.53
    const noise = base * slow + air * (fast - prev)
    prev = fast
    pcm[i] = noise * Math.min(1, t * 31) * (1 - t) ** 3 * (0.77 + 0.23 * Math.sin(23 * t))
  }
  for (let j = 0; j < grains; j++) {
    const pos = Math.floor(pcm.length * (0.012 + 0.75 * r() ** 1.7))
    const f = hz * (1 + 3.3 * r() ** 2),
      duration = Math.floor(sampleRate * (0.028 + 0.104 * r()))
    const amp = (0.028 + 0.093 * r()) * (1 - pos / pcm.length)
    for (let i = 0; i < duration && i + pos < pcm.length; i++) {
      const t = i / duration
      pcm[pos + i] +=
        amp *
        Math.sin(((2 * Math.PI * f * i) / sampleRate) * (1 + 0.18 * t)) *
        Math.min(t * 26, 1) *
        (1 - t) ** 4
    }
  }
  return pcm
}
