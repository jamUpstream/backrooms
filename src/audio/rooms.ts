import { RoomScore } from './score'
import type { World } from '../render/world'
import type { Player } from '../player/player'
import { caption, clearCaption, prefs } from '../ui/accessibility'

export { scoreCell } from './score'

export class Rooms {
  private drone: OscillatorNode
  private low: GainNode
  private delay: DelayNode
  private feedback: GainNode
  private music: GainNode
  private score = new RoomScore()
  private lastStep = -Infinity
  private span = 0
  constructor(
    private c: AudioContext,
    bus: GainNode,
    private early: GainNode,
  ) {
    this.drone = c.createOscillator()
    this.low = c.createGain()
    this.delay = c.createDelay(1)
    this.feedback = c.createGain()
    this.music = c.createGain()
    this.music.gain.value = 0
    this.low.gain.value = 0
    this.feedback.gain.value = 0
    this.drone.connect(this.low).connect(bus)
    this.drone.start()
    this.early.connect(this.delay).connect(this.feedback)
    this.feedback.connect(bus)
    this.feedback.connect(this.delay)
    this.music.connect(bus)
  }
  private tone(
    f: number,
    length: number,
    gain: number,
    delay: number,
    attack: number,
    pan: number,
    drift = 0,
  ) {
    const now = this.c.currentTime + delay
    const osc = this.c.createOscillator(),
      env = this.c.createGain()
    osc.frequency.setValueAtTime(f, now)
    osc.frequency.linearRampToValueAtTime(f + drift, now + length)
    env.gain.setValueAtTime(0.00001, now)
    env.gain.linearRampToValueAtTime(gain, now + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, now + length)
    const stereo = this.c.createStereoPanner()
    stereo.pan.value = pan
    osc.connect(env).connect(stereo).connect(this.music)
    osc.start(now)
    osc.stop(now + length + 0.01)
  }
  silence() {
    clearCaption(this)
    this.score = new RoomScore()
    this.lastStep = -Infinity
    this.feedback.gain.setTargetAtTime(0, this.c.currentTime, 0.08)
    this.low.gain.setTargetAtTime(0, this.c.currentTime, 0.12)
    this.music.gain.setTargetAtTime(0, this.c.currentTime, 0.12)
    this.span = 0
  }
  step() {
    this.lastStep = this.c.currentTime
  }
  update(w: World, p: Player, allowEvents: boolean, pursuit: boolean, duck: boolean) {
    const now = this.c.currentTime
    if (this.span !== w.span) {
      this.span = w.span
      this.delay.delayTime.setTargetAtTime(Math.min(0.74, w.span / 365), now, 0.12)
      this.feedback.gain.setTargetAtTime(
        w.span ? 0.34 + Math.min(0.18, w.span * 0.00063) : 0,
        now,
        0.12,
      )
      this.low.gain.setTargetAtTime(w.span ? 0.021 : 0, now, 0.68)
    }
    if (w.span)
      this.drone.frequency.setTargetAtTime(
        34 + w.level + 3 * Math.sin(p.x * 0.081) + 2 * Math.cos(p.z * 0.125),
        now,
        0.5,
      )
    const { gain, pulse, note } = this.score.update(
      now,
      {
        seed: w.seed,
        level: w.level,
        storey: w.storey,
        x: p.x,
        z: p.z,
        submerged: p.submerged,
        hall: w.span > 0,
        moving: now - this.lastStep < 0.85,
        sprint: p.running,
        pursuit,
        duck,
      },
      allowEvents && prefs.bgm,
    )
    if (!gain || duck) clearCaption(this)
    this.music.gain.setTargetAtTime(gain, now, duck || !gain ? 0.075 : 0.45)
    if (pulse) {
      this.tone(pulse.hz, 1.14, 0.042 * pulse.weight, 0, 0.094, 0, -3.1)
      this.tone(pulse.hz * 2.016, 0.79, 0.015 * pulse.weight, 0.061, 0.073, 0.08, 1.4)
    }
    if (note) {
      const { hz, pan, span, weight } = note
      this.tone(hz, span, 0.016 * weight, 0, 0.64, pan, -0.48)
      this.tone(hz * 1.005, span * 0.94, 0.009 * weight, 0.12, 0.96, -pan, 0.36)
      this.tone(hz * note.overtone, span * 0.52, 0.007 * weight, 0.026, 0.047, pan * 0.48, -0.82)
      if (note.first && !duck && !pulse) caption('Faint music', 2200, this)
    }
  }
}
