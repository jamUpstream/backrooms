import { hash } from '../gen/types'
import type { World } from '../render/world'
import type { Player } from '../player/player'
import { caption, prefs } from '../ui/accessibility'

export function scoreCell(seed: number, level: number, x: number, z: number) {
  const k = hash(seed ^ 0x78a3 ^ level, Math.floor(x / 24), Math.floor(z / 24))
  return level !== 9 && k % 6 === 0 ? [(k >>> 7) % 5, (k >>> 12) % 5] : undefined
}
export class Rooms {
  private drone: OscillatorNode
  private low: GainNode
  private delay: DelayNode
  private feedback: GainNode
  private music: GainNode
  private note = 0
  private beat = 0
  private ring = 0
  private span = 0
  constructor(
    private c: AudioContext,
    private bus: GainNode,
    private early: GainNode,
  ) {
    this.drone = c.createOscillator()
    this.low = c.createGain()
    this.delay = c.createDelay(1)
    this.feedback = c.createGain()
    this.music = c.createGain()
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
    out: AudioNode,
    attack = 0.006,
  ) {
    const now = this.c.currentTime + delay
    const osc = this.c.createOscillator(),
      env = this.c.createGain()
    osc.frequency.value = f
    env.gain.setValueAtTime(0.00001, now)
    env.gain.exponentialRampToValueAtTime(gain, now + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, now + length)
    osc.connect(env).connect(out)
    osc.start(now)
    osc.stop(now + length + 0.01)
  }
  silence() {
    this.feedback.gain.setTargetAtTime(0, this.c.currentTime, 0.08)
    this.low.gain.setTargetAtTime(0, this.c.currentTime, 0.12)
    this.music.gain.setTargetAtTime(0, this.c.currentTime, 0.12)
    this.span = 0
  }
  update(w: World, p: Player) {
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
    const tune = prefs.bgm && scoreCell(w.seed, w.level, p.x, p.z)
    this.music.gain.setTargetAtTime(tune ? 1 : 0, now, 0.34)
    if (tune && now >= this.note) {
      const [root, k] = tune
      const f = 110 * 2 ** ((root + [0, 7, 13, 12, 3, 7, 0, -5][this.beat++ % 8]) / 12)
      this.tone(f, 6, 0.013, 0, this.music, 0.68)
      this.tone(f * 2.003, 4, 0.006, 0.04, this.music, 0.4)
      this.tone(f * 3, 3, 0.002, 0.011, this.music, 0.034)
      this.note = now + 2.25 + k * 0.31
      if (this.beat % 8 === 1) caption('Faint music')
    }
    if (now < this.ring) return
    for (const t of w.tiles.values()) {
      if (!t.phone) continue
      const x = t.phone.x - p.x,
        z = t.phone.z - p.z
      if (x * x + z * z > 17 * 17) continue
      const side = x * Math.cos(p.yaw) - z * Math.sin(p.yaw)
      const pan = this.c.createPanner()
      pan.positionX.value = side
      pan.positionZ.value = x * Math.sin(p.yaw) + z * Math.cos(p.yaw)
      pan.refDistance = 2.8
      pan.connect(this.bus)
      pan.connect(this.early)
      for (const pause of [0, 0.34, 1.8, 2.14])
        for (let j = 0; j < 6; j++) {
          const f = j % 2 ? 1070 : 865
          this.tone(f, 0.23, 0.061, pause + j * 0.039, pan)
          this.tone(f * 2.43, 0.13, 0.022, pause + j * 0.039, pan)
        }
      caption(
        'Telephone ringing ' + (side > 1 ? 'on the right' : side < -1 ? 'on the left' : 'nearby'),
        2750,
      )
      this.ring = now + 66 + (hash(w.seed, t.x, t.z) % 70)
      break
    }
  }
}
