import { ease } from '../player/opening'
import { random } from '../gen/types'
export type Comfort = 'full' | 'reduced' | 'off'
type Kind = 'face' | 'smile'
export function comfort(value: Comfort, steady: boolean, reduced: boolean) {
  return steady ? 'off' : reduced && value === 'full' ? 'reduced' : value
}
export class JumpscareManager {
  readonly registry = new Map<string, Kind>([
    ['hunter', 'smile'],
    ['disturbance', 'face'],
  ])
  remaining = 0
  active?: { kind: Kind; mode: Comfort; time: number; length: number; seed: number }
  start(id: string, mode: Comfort, seed: number, mercy: boolean, busy: boolean) {
    const kind = this.registry.get(id)
    if (!kind || this.remaining > 0 || busy || mercy || this.active) return false
    this.remaining = 90
    this.active = {
      kind,
      mode,
      seed,
      time: 0,
      length: kind === 'face' ? 1.15 : mode === 'full' ? 2.42 : mode === 'reduced' ? 1.36 : 1.05,
    }
    return true
  }
  tick(dt: number) {
    this.remaining = Math.max(0, this.remaining - dt)
    const a = this.active
    if (!a) return
    const old = a.time
    a.time = Math.min(a.length, a.time + dt)
    if (a.time >= a.length) {
      this.active = undefined
      return 'end'
    }
    if (a.kind === 'smile' && old < 0.32 && a.time >= 0.32 && a.mode !== 'off') return 'sting'
  }
}
export function envelope(t: number, mode: Comfort) {
  const reduced = mode === 'reduced'
  const size = ease(t, 0.106, 0.29)
  return {
    dim: mode === 'off' ? ease(t, 0, 0.94) : ease(t, 0, 0.34) * 0.84 + ease(t, 0.54, 0.9) * 0.16,
    size: 0.25 + size * (reduced ? 1.08 : 2.13) + ease(t, 0.27, 0.9) * (reduced ? 0.55 : 1.8),
    alpha:
      mode === 'off'
        ? 0
        : ease(t, 0.045, 0.225) * (1 - ease(t, 0.56, 0.945)) * (reduced ? 0.58 : 1),
    shake: mode === 'full' ? ease(t, 0.09, 0.18) * (1 - ease(t, 0.18, 0.52)) : 0,
  }
}
export function sting(seed: number, mode: Comfort) {
  const data = new Float32Array(16000),
    r = random(seed)
  const freq = 1700 + r() * 247
  let peak = 1e-6,
    noise = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / 16000
    noise += 0.55 * (r() * 2 - 1 - noise)
    data[i] =
      (noise +
        0.56 * Math.sin(freq * t - 752 * t * t) +
        0.4 * Math.sin(321 * t + 9 * Math.sin(21 * t)) +
        0.35 * Math.sin(freq * 1.47 * t)) *
      Math.min(1, t * 85) *
      Math.exp(-5 * t) *
      Math.min(1, (1 - t) * 10)
    peak = Math.max(peak, Math.abs(data[i]))
  }
  const amp = mode === 'off' ? 0 : mode === 'full' ? 0.32 : 0.105
  for (let i = 0; i < data.length; i++) data[i] *= amp / peak
  return data
}
