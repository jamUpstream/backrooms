import { random, M } from '../gen/types'
import { ease } from '../player/opening'
import { synthBreath, breathRate } from '../audio/breath'
import { synthStep, stepRate } from '../audio/steps'

export class Evening {
  private sources = new Set<AudioScheduledSourceNode>()
  private level: GainNode
  private wet: GainNode
  private reverb: ConvolverNode
  private next = 0
  private cue = 0
  private step = 0
  private rng: () => number
  constructor(
    private ctx: AudioContext,
    private output: AudioNode,
    noise: AudioBuffer,
    private seed: number,
  ) {
    const c = ctx,
      rng = (this.rng = random(seed ^ 0x31db))
    this.level = c.createGain()
    this.level.gain.value = 0
    this.level.connect(output)
    this.reverb = c.createConvolver()
    const impulse = c.createBuffer(2, Math.floor(c.sampleRate * 1.9), c.sampleRate)
    for (let i = 0; i < 2; i++) {
      const data = impulse.getChannelData(i)
      for (let j = 1500; j < data.length; j++)
        data[j] = (rng() - 0.5) * Math.exp((-j * 5.5) / data.length)
    }
    this.reverb.buffer = impulse
    this.wet = c.createGain()
    this.reverb.connect(this.wet).connect(this.level)
    for (const [pan, pitch, hz, gain] of [
      [-0.83, 0.78, 460, 0.081],
      [0.83, 1.18, 710, 0.069],
      [0.17, 0.65, 112, 0.17],
    ]) {
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        a = c.createGain(),
        p = c.createStereoPanner()
      src.buffer = noise
      src.loop = true
      src.playbackRate.value = pitch
      filter.type = 'lowpass'
      filter.frequency.value = hz
      p.pan.value = pan
      a.gain.value = gain
      src.connect(filter).connect(a).connect(p).connect(this.level)
      this.sources.add(src)
      src.start(0, rng() * 2)
    }
  }
  private call(start: number, hz: number, to: number, duration: number, gain: number, pan: number) {
    const osc = this.ctx.createOscillator(),
      amp = this.ctx.createGain(),
      p = this.ctx.createStereoPanner()
    p.pan.value = pan
    osc.frequency.setValueAtTime(hz, start)
    osc.frequency.exponentialRampToValueAtTime(to, start + duration * 0.79)
    amp.gain.setValueAtTime(0.00001, start)
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.019)
    amp.gain.exponentialRampToValueAtTime(0.00001, start + duration)
    osc.connect(amp).connect(p)
    p.connect(this.level)
    p.connect(this.reverb)
    this.sources.add(osc)
    osc.onended = () => this.sources.delete(osc)
    osc.start(start)
    osc.stop(start + duration)
  }
  private play(data: Float32Array, rate: number, gain: number, hz = 18000) {
    const c = this.ctx,
      src = c.createBufferSource(),
      buf = c.createBuffer(1, data.length, rate),
      amp = c.createGain(),
      filter = c.createBiquadFilter()
    buf.getChannelData(0).set(data)
    src.buffer = buf
    amp.gain.value = gain
    filter.frequency.value = hz
    src.connect(amp).connect(filter)
    filter.connect(this.level)
    filter.connect(this.reverb)
    this.sources.add(src)
    src.onended = () => this.sources.delete(src)
    src.start()
  }
  update(distance: number, t: number, walk: number, fade: number) {
    const now = this.ctx.currentTime
    const outside = ease(t, 0.8, 3.6)
    const near = 1 - ease(distance, 1, 8.5)
    this.level.gain.setTargetAtTime(
      fade * (near * 0.34 + outside * 0.66) * (0.95 + 0.1 * Math.sin(now * 1.5)),
      now,
      0.085,
    )
    this.wet.gain.setTargetAtTime(0.17 + outside * 0.44, now, 0.23)
    if (now > this.next) {
      const pan = this.rng() * 1.7 - 0.85,
        hz = 1740 + this.rng() * 1050
      this.call(now, hz, hz * 1.35, 0.23, 0.012, pan)
      this.call(now + 0.22, hz * 1.4, hz * 0.92, 0.32, 0.009, pan)
      if (this.rng() < 0.57) this.call(now + 0.49, hz * 1.1, hz * 1.32, 0.17, 0.008, pan)
      this.next = now + 2.1 + 5 * this.rng()
    }
    if (t > 0.93 && !this.cue) {
      this.cue++
      this.call(now, 355, 93, 0.193, 0.17, 0)
      this.call(now + 0.08, 190, 113, 0.36, 0.1, 0)
      this.call(now + 0.24, 487, 346, 0.89, 0.018, -0.35)
    }
    if (walk > 0.28 + this.step * 0.716) {
      this.step++
      const grass = walk > 5.8
      this.play(
        synthStep(walk < 1.43 || grass ? M.Carpet : M.Concrete, this.rng, 0.82),
        stepRate,
        grass ? 0.52 : 0.71,
      )
      if (grass) this.play(synthStep(M.Paper, this.rng, 0.62), stepRate, 0.48, 4300)
    }
    if ((this.cue === 1 && t >= 11.9) || (this.cue === 2 && t >= 14.4)) {
      const inhale = this.cue++ === 1
      this.play(
        synthBreath({
          seed: this.seed + this.cue,
          inhale,
          duration: inhale ? 2.21 : 2.48,
          effort: 0.22,
          gain: inhale ? 0.115 : 0.15,
        }),
        breathRate,
        1,
      )
    }
  }
  dispose() {
    for (const source of this.sources) {
      source.stop()
      source.disconnect()
    }
    this.sources.clear()
    this.level.disconnect(this.output)
    this.reverb.disconnect()
    this.wet.disconnect()
  }
}
