import type { ReelCue } from './ascent'
import { random } from '../../gen/types'

// Run the projector escapement on the audio clock so slow frames don't make it stutter.
export class MusicBox {
  private mix: GainNode
  private crank: AudioBufferSourceNode
  private reel: GainNode
  private stereo: StereoPannerNode
  private index = 0
  private next = 0
  private sting = false
  private rng
  constructor(
    private ctx: AudioContext,
    ear: AudioNode,
    private paper: AudioBuffer,
    seed: number,
  ) {
    const r = (this.rng = random(seed ^ 33461))
    this.mix = ctx.createGain()
    this.mix.gain.value = 0
    this.mix.connect(ear)
    const tape = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = tape.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate,
        j = (t * 12) % 1
      data[i] =
        0.012 * Math.sin(t * 314.159) +
        (0.11 * (r() - 0.5) + 0.047 * Math.sin(1180 * t)) * Math.exp(-j * 26) +
        0.035 * (r() - 0.5) * Math.exp(-Math.abs(j - 0.23) * 50)
    }
    this.crank = ctx.createBufferSource()
    this.crank.buffer = tape
    this.crank.loop = true
    this.reel = ctx.createGain()
    this.reel.gain.value = 0
    this.stereo = ctx.createStereoPanner()
    this.crank.connect(this.reel).connect(this.stereo).connect(this.mix)
    this.crank.start()
    this.index = seed % 6
  }
  private ring(freq: number, vol: number, len: number, time: number, wood = false) {
    const osc = this.ctx.createOscillator(),
      env = this.ctx.createGain()
    osc.frequency.value = freq
    if (wood) osc.frequency.exponentialRampToValueAtTime(freq * 0.47, time + 0.066)
    env.gain.setValueAtTime(0.00001, time)
    env.gain.exponentialRampToValueAtTime(vol, time + 0.006)
    env.gain.exponentialRampToValueAtTime(0.00001, time + len)
    osc.connect(env).connect(this.mix)
    osc.start(time)
    osc.stop(time + len)
  }
  update(
    distance: number,
    t: number,
    vol: number,
    night: number,
    step: boolean,
    danger: number,
    cue?: ReelCue,
    span = 0,
  ) {
    const now = this.ctx.currentTime
    this.reel.gain.setTargetAtTime(cue?.gain ?? 0, now, 0.063)
    this.stereo.pan.setTargetAtTime(cue?.pan ?? 0, now, 0.048)
    this.mix.gain.setTargetAtTime(
      vol * (t < 0 ? 0.24 * Math.max(0, 1 - distance / 9) : Math.min(0.86, 0.24 + t * 0.17)),
      now,
      0.08,
    )
    if (now >= this.next) {
      const score = [0, 7, 12, 16, 14, 7, 3, 10, 15, 19, 14, 10, 7, 3, 0, -5]
      const f = 392 * 2 ** (score[this.index++ % score.length] / 12)
      this.ring(f, 0.052 - 0.033 * night, 2.75, now)
      this.ring(f * 2.72, 0.013, 0.56, now)
      this.next = now + 0.48 + night * 1.24 + (this.index % 4 === 0 ? 0.68 : 0)
      if (danger > 0.05) this.ring(78, danger * 0.14, 0.85, now, true)
    }
    if (t > 15.5 && !this.sting) {
      this.sting = true
      ;[392, 587, 784, 988, 1175].forEach((f, i) => this.ring(f, 0.061, 4, now + i * 0.096))
    }
    if (step) {
      if (span > 0)
        for (let n = 1; n <= 5; n++)
          this.ring(160, 0.13 * 0.52 ** n, 0.61, now + (n * span) / 378, true)
      this.ring(168 + this.rng() * 41, 0.21, 0.28, now, true)
      this.ring(644, 0.078, 0.091, now + 0.018, true)
      const s = this.ctx.createBufferSource(),
        g = this.ctx.createGain(),
        f = this.ctx.createBiquadFilter()
      s.buffer = this.paper
      f.type = 'bandpass'
      f.frequency.value = 1730
      g.gain.value = 0.119
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26)
      s.connect(f).connect(g).connect(this.mix)
      s.start(now, this.rng())
      s.stop(now + 0.27)
    }
  }
  mute() {
    this.mix.gain.setTargetAtTime(0, this.ctx.currentTime, 0.052)
  }
  dispose() {
    this.crank.stop()
    this.crank.disconnect()
    this.reel.disconnect()
    this.stereo.disconnect()
    this.mix.disconnect()
  }
}
