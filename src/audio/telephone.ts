import { mixHorror } from './horror'
import { distance, intersects, type Point } from '../ai/navigation'
import { hash, random, type Rect } from '../gen/types'
import type { World } from '../render/world'
import type { Player } from '../player/player'
import type { PropBatch } from '../render/loose'
import { caption, clearCaption, prefs } from '../ui/accessibility'

const rate = 22050
const tau = 2 * Math.PI
const cadence = 2.6
export type Reply = 'buzz' | 'laugh'

// A narrow-band receiver. Drive three vowel resonances with a breathy,
// falling glottal pulse train, leaving short inhalations between syllables.
export function lineAudio(reply: Reply) {
  const samples = new Float32Array(rate * 3)
  const noise = random(0xbad1)
  const syllables = [
    [0.24, 0.42, 126, 0.74],
    [0.62, 0.29, 172, 1],
    [0.89, 0.26, 155, 0.97],
    [1.12, 0.23, 144, 0.87],
    [1.34, 0.34, 128, 0.65],
    [1.93, 0.28, 115, 0.88],
    [2.18, 0.56, 95, 0.68],
  ]
  const formant = (f: number, width: number) => {
    const r = Math.exp((-Math.PI * width) / rate)
    const c = 2 * r * Math.cos((tau * f) / rate)
    let a = 0,
      b = 0
    return (v: number) => {
      const out = v + c * a - r * r * b
      b = a
      a = out
      return out * (1 - r)
    }
  }
  const low = formant(690, 95),
    mid = formant(1090, 125),
    high = formant(2480, 210)
  let phase = 0,
    i = 0,
    previous = 0
  for (let n = 0; n < samples.length; n++) {
    const t = n / rate,
      hiss = noise() * 2 - 1
    let v = t < 2.8 ? hiss * 0.006 : 0
    if (reply === 'laugh') {
      if (i + 1 < syllables.length && t >= syllables[i + 1][0]) i++
      const [start, length, pitch, level] = syllables[i]
      const u = (t - start) / length
      if (u > 0 && u < 1) {
        const bend = 1.04 + 0.25 * Math.sin(5 * u) - 0.16 * u + 0.034 * Math.sin(57 * t)
        phase += (pitch * (bend + hiss * 0.062)) / rate
        const pulse = (phase % 1) ** 8 * (phase % 2 < 1 ? 1 : 0.55)
        const breath = Math.exp(-u * 9)
        const source = (pulse - previous) * (1 - breath) + hiss * (0.038 + 0.55 * breath)
        previous = pulse
        const vowel = low(source) + 0.86 * mid(source) + 0.57 * high(source)
        const voice = Math.tanh(9 * vowel) + 0.13 * Math.sin(Math.PI * phase)
        v += voice * 0.29 * level * Math.sin(Math.PI * u ** 0.65) ** 0.68
      } else if (t > 1.68 && t < 1.93) {
        v += 0.085 * high(hiss) * Math.sin((Math.PI * (t - 1.68)) / 0.25)
      }
      if (n > 3100 && t < 2.8) v += 0.24 * samples[n - 3100] + 0.16 * samples[n - 1447]
    } else if (t > 0.26 && t < 2.77) {
      const a = tau * 59.6 * t + 0.11 * Math.sin(18 * t)
      const hum = Math.sin(3 * a) + 0.7 * Math.sin(5 * a) + 0.42 * Math.sin(9 * a)
      v += (0.071 * Math.tanh(2.1 * hum) + 0.022 * hiss) * (0.81 + 0.19 * Math.cos(12 * t))
    }
    // Hook switch and the harder double clack when the connection drops.
    for (const at of [0.01, 2.8, 2.86]) {
      const d = t - at
      if (d >= 0 && d < 0.1) v += 0.23 * Math.exp(-d * 65) * (hiss + Math.sin(tau * 510 * d))
    }
    samples[n] = v
  }
  return samples
}

function bells() {
  const samples = new Float32Array(rate * cadence)
  for (const pause of [0, 0.34])
    for (let j = 0; j < 6; j++) {
      const f = j % 2 ? 1070 : 865
      const start = Math.round((pause + j * 0.039) * rate)
      for (let n = 0; n < rate * 0.24; n++) {
        const t = n / rate
        samples[start + n] +=
          Math.min(1, t / 0.004) *
          (0.061 * Math.sin(tau * f * t) * Math.exp(-t * 36) +
            0.022 * Math.sin(tau * f * 2.43 * t) * Math.exp(-t * 63))
      }
    }
  return samples
}

type Call = {
  phone: Point
  moving: PropBatch
  key: number
  pan: PannerNode
  source: AudioBufferSourceNode
  start: number
  reply?: Reply
  beat: number
}
export class Telephone {
  private call?: Call
  private next = 0
  private answered = 0
  constructor(
    private c: AudioContext,
    private bus: GainNode,
    private early: GainNode,
  ) {}
  get active() {
    return !!this.call
  }
  private play(data: Float32Array, out: AudioNode, loop = false) {
    const source = this.c.createBufferSource()
    const buffer = this.c.createBuffer(1, data.length, rate)
    buffer.getChannelData(0).set(data)
    source.buffer = buffer
    source.loop = loop
    source.connect(out)
    source.start()
    if (loop) source.stop(this.c.currentTime + 18)
    return source
  }
  reset() {
    const call = this.call
    if (call) {
      clearCaption(call)
      call.source.stop()
      call.pan.disconnect()
      call.moving.moveReceiver(0)
      this.call = undefined
    }
    this.next = 0
  }
  reachable(p: Point, solids: Rect[]) {
    const call = this.call
    return (
      !!call &&
      !call.reply &&
      this.c.currentTime - call.start < 18 &&
      distance(p, call.phone) <= 1.65 &&
      !solids.some((b) => (b.h ?? 3) > 0.5 && intersects(p, call.phone, b, 0))
    )
  }
  answer() {
    const call = this.call
    if (!call || call.reply) return
    call.source.stop()
    call.pan.disconnect()
    call.reply = (call.key + this.answered++) % 2 ? 'laugh' : 'buzz'
    call.source = this.play(mixHorror(call.reply, lineAudio(call.reply)), this.bus)
    call.start = this.c.currentTime
    caption(
      call.reply === 'laugh' ? 'Sinister laughter on the line' : 'Electrical buzzing on the line',
      2800,
    )
  }
  update(w: World, p: Player) {
    const now = this.c.currentTime
    if (now < this.next) return
    if (!this.call) {
      let nearest,
        best = 17
      for (const t of w.tiles.values()) {
        if (!t.phone) continue
        const d = distance(t.phone, p)
        if (d < best) {
          nearest = t
          best = d
        }
      }
      if (!nearest?.phone) {
        this.next = now + 0.2
        return
      }
      const pan = this.c.createPanner()
      pan.refDistance = 2.8
      pan.connect(this.bus)
      pan.connect(this.early)
      this.call = {
        phone: nearest.phone,
        moving: nearest.moving,
        key: hash(w.seed ^ w.level, nearest.x, nearest.z),
        start: now,
        pan,
        source: this.play(bells(), pan, true),
        beat: -1,
      }
    }
    const call = this.call
    const t = now - call.start
    if (t >= (call.reply ? 3 : 18) || distance(p, call.phone) > (call.reply ? 3.5 : 21)) {
      if (call.reply) caption('Click. The line goes dead.', 1700)
      this.reset()
      this.next = now + 66 + (call.key % 70)
      return
    }
    if (call.reply) {
      const lift = Math.min(1, t / 0.32) * Math.min(1, (3 - t) / 0.23)
      call.moving.moveReceiver(0.19 * lift * lift * (3 - 2 * lift))
      return
    }
    const x = call.phone.x - p.x,
      z = call.phone.z - p.z
    const yaw = p.yaw + p.rearAngle
    const side = x * Math.cos(yaw) - z * Math.sin(yaw)
    call.pan.positionX.value = side
    call.pan.positionZ.value = x * Math.sin(yaw) + z * Math.cos(yaw)
    const beat = Math.floor(t / cadence)
    if (beat !== call.beat) {
      call.beat = beat
      caption(
        'Telephone ringing ' + (side > 1 ? 'on the right' : side < -1 ? 'on the left' : 'nearby'),
        2000,
        call,
      )
    }
    const ring = t % cadence
    call.moving.moveReceiver(
      !prefs.steady && ring < 0.6 && ring % 0.34 < 0.25 ? 0.006 * Math.abs(Math.sin(43 * t)) : 0,
    )
  }
}
