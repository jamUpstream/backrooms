import { hash } from '../../gen/types'
export class Pressure {
  filter: BiquadFilterNode
  private wet = false
  private beat = 0
  private bubbles = 0
  private boom = 0
  private serial = 0
  constructor(
    private ctx: AudioContext,
    private bus: AudioNode,
  ) {
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = 21000
  }
  tone(hz: number, end: number, seconds: number, gain: number, delay = 0) {
    const o = this.ctx.createOscillator(),
      a = this.ctx.createGain(),
      t = this.ctx.currentTime + delay
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(end, t + seconds)
    a.gain.setValueAtTime(0.0001, t)
    a.gain.linearRampToValueAtTime(gain, t + Math.min(seconds * 0.2, 0.075))
    a.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    o.connect(a).connect(this.bus)
    o.start(t)
    o.stop(t + seconds + 0.01)
  }
  update(seed: number, dt: number, under: boolean, air: number, splash: () => void) {
    if (this.wet !== under) {
      this.filter.frequency.setTargetAtTime(under ? 580 : 21000, this.ctx.currentTime, 0.065)
      this.wet = under
      splash()
      if (!under)
        for (let i = 0; i < 7; i++) this.tone(620 + i * 59, 1430, 0.13, 0.034, i * i * 0.061)
    }
    if (!under) return
    if ((this.beat -= dt) <= 0) {
      this.beat = 0.4 + 0.69 * air
      this.tone(92, 38, 0.29, 0.22)
      this.tone(76, 45, 0.24, 0.145, 0.154)
      if (air < 0.31) this.tone(250, 390 + 380 * (1 - air), this.beat, 0.115 * (1 - air))
    }
    if ((this.bubbles -= dt) <= 0) {
      const n = hash(seed, this.serial++, 507)
      this.bubbles = 0.39 + (n % 80) * 0.02
      for (let i = 0; i < 5; i++)
        this.tone(130 + ((n >> (i * 4)) & 127), 612, 0.135, 0.044, i * 0.086)
    }
    if ((this.boom -= dt) <= 0) {
      this.boom = 9 + (hash(seed, this.serial, 7) % 11)
      for (let i = 0; i < 3; i++) this.tone(69, 29, 3, 0.15 / (i + 1), i * 0.62)
    }
  }
}
