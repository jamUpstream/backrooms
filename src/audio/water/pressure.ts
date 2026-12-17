import { sampleRate, synthWater, type WaterSound } from './surf'
import { hash } from '../../gen/types'
export class Pressure {
  filter: BiquadFilterNode
  private wet = false
  private clips = new Map<string, AudioBuffer>()
  private paddle = 0
  private side = 1
  private clip(seed: number, kind: WaterSound, volume: number, pan = 0, delay = 0) {
    const code = hash(seed, this.serial++, 81)
    const variant = code % 3
    const key = kind + variant
    let clip = this.clips.get(key)
    if (!clip) {
      const wave = synthWater(kind, hash(695, variant, kind.charCodeAt(1)))
      clip = this.ctx.createBuffer(1, wave.length, sampleRate)
      clip.getChannelData(0).set(wave)
      this.clips.set(key, clip)
    }
    const source = this.ctx.createBufferSource(),
      gain = this.ctx.createGain(),
      stereo = this.ctx.createStereoPanner()
    source.buffer = clip
    source.playbackRate.value = 0.86 + ((code >>> 8) % 30) / 100
    gain.gain.value = volume
    stereo.pan.value = pan
    source.connect(gain).connect(stereo).connect(this.bus)
    source.start(this.ctx.currentTime + delay)
  }
  drip(seed: number, distance: number, pan: number) {
    if (distance < 13) this.clip(seed, 'drip', 0.54 / (1 + distance * distance * 0.13), pan)
  }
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
  reset() {
    this.wet = false
    this.beat = this.paddle = this.bubbles = this.boom = 0
    this.filter.frequency.setTargetAtTime(21000, this.ctx.currentTime, 0.04)
  }
  update(
    seed: number,
    dt: number,
    under: boolean,
    air: number,
    splash: () => void,
    speed = 0,
    depth = 0,
    allowEvents = true,
  ) {
    if (this.wet !== under) {
      this.filter.frequency.setTargetAtTime(under ? 580 : 21000, this.ctx.currentTime, 0.065)
      this.wet = under
      splash()
      this.clip(seed, under ? 'plunge' : 'surface', 0.72)
      this.paddle = 0.41
      if (!under)
        for (let i = 0; i < 5; i++)
          this.clip(seed, 'drip', 0.36 / (1 + 0.29 * i), i % 2 ? 0.36 : -0.44, 0.21 + i * i * 0.109)
    }
    this.paddle = Math.max(0, this.paddle - dt)
    if (speed > 0.28 && this.paddle === 0) {
      this.side *= -1
      this.paddle = Math.max(0.37, 0.94 - speed * 0.185)
      this.clip(
        seed,
        under ? 'wash' : 'stroke',
        Math.min(0.63, 0.14 + speed * 0.18),
        0.41 * this.side,
      )
      if (!under) this.clip(seed, 'drip', 0.21, 0.29 * this.side, 0.22)
    }
    if (!under) return
    const cutoff = Math.max(240, 675 - depth * 75)
    if (Math.abs(cutoff - this.filter.frequency.value) > 25)
      this.filter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.14)
    if ((this.beat -= dt) <= 0) {
      this.beat = 0.4 + 0.69 * air
      this.tone(92, 38, 0.29, 0.22)
      this.tone(76, 45, 0.24, 0.145, 0.154)
      if (air < 0.31) this.tone(250, 390 + 380 * (1 - air), this.beat, 0.115 * (1 - air))
    }
    if ((this.bubbles -= dt) <= 0) {
      const n = hash(seed, this.serial++, 507)
      this.bubbles = 0.39 + (n % 80) * 0.02
      this.clip(seed, 'bubbles', 0.45 + 0.19 * (1 - air), ((n % 100) - 50) * 0.007)
    }
    if (allowEvents && (this.boom -= dt) <= 0) {
      this.boom = 9 + (hash(seed, this.serial, 7) % 11)
      for (let i = 0; i < 3; i++) this.tone(69, 29, 3, 0.086 / (i + 1), i * 0.62)
    }
  }
}
