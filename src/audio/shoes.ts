import { M, random } from '../gen/types'
import { recording } from './recordings'
import { stepRate, synthStep } from './steps'

export function texture(surface: M) {
  if (surface === M.Water) return 'wet'
  if ([M.Carpet, M.Fabric, M.Brocade, M.Paper, M.Weather].includes(surface)) return 'soft'
  return 'hard'
}

// Resample short, filtered 16 kHz contacts into the procedural 24 kHz shoe buffer.
function layer(pcm: Float32Array, source: Float32Array | undefined, pitch: number, gain: number) {
  if (!source) return
  const rate = (pitch * 16000) / stepRate
  for (let i = 0; i < pcm.length && i * rate < source.length - 1; i++) {
    const u = i * rate,
      j = Math.floor(u)
    pcm[i] += gain * (source[j] + (source[j + 1] - source[j]) * (u - j))
  }
}

export class Shoes {
  private rng: () => number
  private drips: () => number
  private variant = -1
  private side = 1
  private moisture = 0
  private last = -Infinity
  constructor(seed: number) {
    this.rng = random(seed)
    this.drips = random(seed ^ 0x581)
  }

  soak(now: number) {
    this.last = now
    this.moisture = 1
  }

  step(surface: M, now: number, crouch: boolean, sprint: boolean, wake: number) {
    const kind = texture(surface)
    const wet = kind === 'wet'
    if (wet) this.soak(now)
    this.moisture *= Math.exp(-(now - this.last) / 11)
    this.last = now
    this.side *= -1
    // Pick either of the two contacts not just played, with slight shoe asymmetry.
    const rng = this.rng
    this.variant =
      this.variant < 0 ? Math.floor(rng() * 3) : (this.variant + 1 + Math.floor(2 * rng())) % 3
    const pace = crouch ? 0.81 : sprint ? 1.43 : 1
    const pitch = (crouch ? 0.91 : sprint ? 1.06 : 1) * (0.938 + 0.118 * rng() + this.side * 0.018)
    const weight = wet ? 0.56 + 0.55 * Math.min(1.55, wake) : 1
    const force = weight * (crouch ? 0.33 : sprint ? 1.32 : 1) * (0.94 + 0.11 * rng())
    const sample = recording(kind + this.variant)
    const pcm = synthStep(surface, rng, force * (sample ? 0.83 : 1), pace)
    const detail = crouch ? 0.45 : surface === M.Metal || surface === M.Rust ? 0.58 : 0.86
    layer(pcm, sample, pitch, force * detail)
    if (!wet && this.moisture > 0.035) {
      const drops = recording('wet' + this.variant)
      const damp = force * this.moisture * (kind === 'soft' ? 0.25 : 0.47)
      if (drops) layer(pcm, drops, pitch * 1.11, damp)
      else {
        const splash = synthStep(M.Water, this.drips, damp * 0.5)
        for (let i = 0; i < pcm.length; i++) pcm[i] += splash[i]
      }
      this.moisture *= kind === 'soft' ? 0.47 : 0.68
    }
    return { pcm, pan: this.side * (crouch ? 0.09 : 0.14), variant: this.variant }
  }
}
