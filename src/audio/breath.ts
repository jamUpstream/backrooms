import { random } from '../gen/types'

export interface Puff {
  inhale: boolean
  duration: number
  effort: number
  gain: number
  seed: number
}

// Only schedule the next rush of air. Silence is a real break in playback,
// including between the intake and release of a single breath.
export class Breath {
  effort = 0
  phase = 0
  private elapsed = 0
  private next = 0
  private release?: Puff
  private pause = 0
  private rng: () => number

  constructor(seed = 0) {
    this.rng = random(seed ^ 0x35df21)
    this.next = 3.6 + this.rng() * 2.8
  }
  tick(dt: number, stamina: number, running: boolean) {
    const load = 1 - stamina
    const demand = running ? 0.84 + 0.16 * load : 0.24 * load
    this.effort += (demand - this.effort) * -Math.expm1(-dt / (running ? 2.05 : 2.33))
    this.elapsed += dt
    // A held sprint may shorten a resting pause. Tapping Shift cannot
    // retrigger a breath or interrupt an exhalation.
    if (running && this.effort > 0.35 && !this.release && this.next > 2.8 && this.elapsed >= 1.39)
      this.next = this.elapsed
    this.phase = this.elapsed / this.next
    let puff: Puff | undefined
    if (this.elapsed >= this.next) {
      this.elapsed = this.phase = 0
      if (this.release) {
        puff = this.release
        this.release = undefined
        this.next = puff.duration + this.pause
      } else {
        const effort = Math.max(0, Math.min(1, (this.effort - 0.15) / 0.77))
        const variation = () => 0.89 + 0.22 * this.rng()
        const gain = (0.026 + 0.202 * effort ** 1.32) * variation()
        const make = (inhale: boolean, duration: number): Puff => ({
          inhale,
          duration: duration * variation(),
          gain: gain * (inhale ? 0.62 : 1),
          effort,
          seed: Math.floor(this.rng() * 4294967296),
        })
        puff = make(true, 0.76 - 0.46 * effort)
        this.release = make(false, 1.04 - 0.63 * effort)
        this.next = puff.duration + (0.31 - 0.164 * effort) * variation()
        this.pause = 0.38 + 0.21 * this.rng() + (3.41 + this.rng() * 3.36) * (1 - effort) ** 3
      }
    }
    return { puff, gain: puff?.gain ?? 0 }
  }
}

export const breathRate = 24000
const tau = 2 * Math.PI
// Damped vocal-tract resonances with a zero at DC. Shift the resonances
// slightly over one breath as the mouth opens or relaxes.
function cavity(hz: number, bandwidth: number, shift: number) {
  const r = Math.exp((-Math.PI * bandwidth) / breathRate)
  const a = 2 * r * Math.cos((tau * hz) / breathRate)
  const delta = 2 * r * Math.cos((tau * (hz + shift)) / breathRate) - a
  let y1 = 0,
    y2 = 0,
    x1 = 0,
    x2 = 0
  return (x: number, t: number) => {
    const y = (1 - r) * (x - x2) + (a + delta * t) * y1 - r * r * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

export function envelope(t: number, inhale: boolean) {
  if (t <= 0 || t >= 1) return 0
  const crest = inhale ? 0.58 : 0.22
  if (t < crest) return 0.5 - 0.5 * Math.cos((Math.PI * t) / crest)
  return (0.5 + 0.5 * Math.cos((Math.PI * (t - crest)) / (1 - crest))) ** (inhale ? 1.06 : 1.7)
}

// Generate a short, unique PCM source. The turbulent air and the faint
// irregular exhalation pulse are independent of the looping room ambience.
export function synthBreath(p: Puff) {
  const { inhale, effort } = p
  const rng = random(p.seed)
  const samples = new Float32Array(Math.round(breathRate * p.duration))
  const size = 0.93 + rng() * 0.14
  const chest = cavity(245 * size, 175, -45)
  const mouth = cavity((inhale ? 390 : 545) * size, 244, inhale ? 126 : -162)
  const air = cavity((inhale ? 1370 : 1040) * size, 420, inhale ? 155 : -125)
  const pitch = (94 + effort * 26) * size
  let peak = 0,
    phase = 0,
    period = 1,
    flow = 0,
    pressure = 0,
    slow = 0,
    glottis = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / (samples.length - 1)
    const env = envelope(t, inhale)
    const white = 2 * rng() - 1
    flow += 0.38 * (white - flow)
    pressure += 0.27 * (flow - pressure)
    slow += 0.003 * (rng() - 0.5 - slow)
    phase += (pitch * (1.09 - 0.23 * t) * period) / breathRate
    if (phase >= 1) {
      phase -= 1
      period = 0.83 + 0.34 * rng()
    }
    // Brief, breathy onset that dies away before the air does.
    const pulse = phase < 0.69 ? Math.sin((phase * tau) / 0.69) : 0
    glottis += 0.17 * (pulse - glottis)
    const voice = inhale ? 0 : glottis * effort * 0.105 * Math.exp(-4.6 * t)
    const source = pressure * (1 + slow * 7) + voice
    const sample =
      0.68 * chest(source, t) +
      mouth(source, t) +
      (inhale ? 0.24 : 0.117) * air(source, t) +
      voice * 0.49
    samples[i] = env * sample
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  const scale = (0.186 * p.gain) / Math.max(0.01, peak)
  for (let i = 0; i < samples.length; i++) samples[i] *= scale
  return samples
}
