import { Shoes } from './shoes'
import { impact } from './impacts'
import { ambientCue, lampCue } from './ambience'
import { caption, clearCaption, prefs } from '../ui/accessibility'
import { whisper } from './entities/whispers'
import { Telephone } from './telephone'
import { at } from '../ai/navigation'
import { Rooms } from './rooms'
import type { World } from '../render/world'
import type { Scene } from '../sequences/arrival'
import type { ReelCue } from '../levels/motion/ascent'
import { MusicBox } from '../levels/motion/sound'
import { Evening } from '../outdoor/sound'
import { synthStep, stepRate } from './steps'
import { Breath, breathRate, synthBreath, type Puff } from './breath'
import { M } from '../gen/types'
import type { Entity } from '../entities/encounters'
import { voices } from './entities/voices'
import { sublevel, type Sublevel } from '../gen/sublevels'
import { ceiling } from '../gen/routes'
import type { Rect } from '../gen/types'
import { Pressure } from './water/pressure'
import { nearest as nearestPassage } from '../gen/routes'
import { hash, random, type Lamp, type Level } from '../gen/types'
import type { Passage } from '../gen/routes'
import type { Player } from '../player/player'
export class Sound {
  private ctx = new AudioContext()
  private hushed = false
  private movement?: Entity
  encounters(list: Entity[], p: Player, step: boolean, warning: number) {
    const hush = warning > 0.04 && warning < 0.92
    if (hush !== this.hushed) {
      if (hush) caption('The room falls quiet')
      this.hushed = hush
      this.ear.frequency.setTargetAtTime(hush ? 64 : 21000, this.ctx.currentTime, 0.068)
    }
    if (
      this.movement &&
      (this.movement.frozen ||
        this.movement.stride === this.movement.heardStride ||
        !list.includes(this.movement))
    ) {
      clearCaption(this.movement)
      this.movement = undefined
      this.subtitle = 0
    }
    if (!list.length) return
    const cue = voices(
      list,
      { x: p.x, z: p.z, yaw: p.yaw + p.rearAngle },
      step,
      this.burst.bind(this),
    )
    if (cue && prefs.captions && this.ctx.currentTime >= this.subtitle) {
      this.movement = cue.motion ? cue.actor : undefined
      caption(cue.text, cue.motion ? 950 : 1500, this.movement)
      this.subtitle = this.ctx.currentTime + (cue.motion ? 0.7 : 1.35)
    }
  }
  releaseHush() {
    if (!this.hushed) return
    this.hushed = false
    this.ear.frequency.setTargetAtTime(21000, this.ctx.currentTime, 0.045)
  }
  surprise(type: string, side: number) {
    if (type === 'steam') {
      caption('Pressure valve bursts')
      this.burst(206, 0.19, 1.28, side, -0.4, 1)
      this.burst(3710, 1.13, 0.51, side * 0.35, -0.21, 0.72)
      this.burst(1160, 0.74, 0.28, side * 0.5, -0.5, 1.1, 0.1)
    } else {
      caption('A rush of wings')
      for (let k = 0; k < 11; k++)
        this.burst(
          230 + ((k * 173) % 625),
          0.135,
          0.39,
          side * (1 - k * 0.2),
          -0.29,
          0.71,
          0.05 * k,
        )
    }
  }
  sting(samples: Float32Array) {
    const source = this.ctx.createBufferSource()
    source.buffer = this.ctx.createBuffer(1, samples.length, 16000)
    source.buffer.getChannelData(0).set(samples)
    source.connect(this.bus)
    source.start()
    caption('A sharp rising shriek')
  }
  caught() {
    caption('Heartbeat surges')
    this.hushed = false
    const now = this.ctx.currentTime
    this.resetBreathing(this.seed)
    this.ear.frequency.setTargetAtTime(354, now, 0.136)
    for (const delay of [0, 0.155, 0.41, 0.566, 0.84, 1.01]) {
      this.burst(82, 0.32, 2.43, 0, -0.1, 2.8, delay)
      this.burst(159, 0.21, 0.68, 0, -0.1, 1.42, delay)
    }
  }
  private inside = this.ctx.createGain()
  private dusk?: Evening
  private score?: MusicBox
  music(
    seed: number,
    distance: number,
    t = -1,
    night = 0,
    step = false,
    danger = 0,
    cue?: ReelCue,
    span = 0,
  ) {
    if (distance >= 10) {
      this.daylight(seed, Infinity)
      return
    }
    this.score ??= new MusicBox(this.ctx, this.ear, this.noise, seed)
    this.score.update(distance, t, this.volumeLevel, night, step, danger, cue, span)
    this.inside.gain.setTargetAtTime(
      t < 0 ? 0.6 + 0.04 * distance : Math.max(0, 0.6 - t * 0.24),
      this.ctx.currentTime,
      0.105,
    )
  }
  private volumeLevel = 0
  daylight(seed: number, distance: number, t = -1, walk = 0, fade = 1) {
    if (distance > 10 && t < 0) {
      if (this.score) {
        this.score.dispose()
        this.score = undefined
        this.inside.gain.setTargetAtTime(1, this.ctx.currentTime, 0.085)
      }
      if (this.dusk) {
        this.dusk.dispose()
        this.dusk = undefined
        this.inside.gain.setTargetAtTime(1, this.ctx.currentTime, 0.085)
      }
      return
    }
    this.dusk ??= new Evening(this.ctx, this.ear, this.noise, seed)
    this.dusk.update(distance, t, walk, fade * this.volumeLevel)
    const mix = t >= 0 ? Math.min(1, t / 3.4) : 0
    this.inside.gain.setTargetAtTime(
      (1 - mix) * (1 - 0.67 * Math.max(0, 1 - distance / 8)),
      this.ctx.currentTime,
      0.11,
    )
  }
  private bus = this.ctx.createGain()
  pressure = new Pressure(this.ctx, this.bus)
  private ear = this.ctx.createBiquadFilter()
  private ring = this.ctx.createGain()
  private breathing = this.ctx.createGain()
  private breath = new Breath()
  private current?: AudioBufferSourceNode
  private wakeIndex = 0
  private waking = false
  private steps = random(0)
  private shoes = new Shoes(0)
  private speechUntil = 0
  private effects = random(0)
  private noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 3, this.ctx.sampleRate)
  private hum: OscillatorNode[] = []
  private pan = this.ctx.createPanner()
  private next = 3
  private tick = 0
  private lastClick = -1
  private rng = random(0)
  private seed = 0
  private level: Level = 0
  private tail = this.ctx.createConvolver()
  private air?: AudioBufferSourceNode
  private filter = this.ctx.createBiquadFilter()
  private room = ''
  private early = this.ctx.createGain()
  private taps = [0, 1].map(() => ({ ir: this.ctx.createConvolver(), send: this.ctx.createGain() }))
  readonly phone = new Telephone(this.ctx, this.bus, this.early)
  private rooms = new Rooms(this.ctx, this.bus, this.early)
  private subtitle = 0
  private side = 0
  private response(x: number, z: number, solids: Rect[]) {
    const i = Math.floor(x / 12),
      j = Math.floor(z / 12),
      key = i + ',' + j
    if (this.room === key) return
    this.room = key
    const h = ceiling(this.seed, i, j, this.level)
    const c = this.ctx,
      now = c.currentTime,
      noise = random(hash(this.seed, i, j))
    const impulse = c.createBuffer(2, Math.floor(c.sampleRate * 0.17), c.sampleRate)
    const width =
      12 /
      Math.sqrt(
        1 + solids.filter((s) => Math.abs(s.x - x) < 6 && Math.abs(s.z - z) < 6).length * 0.31,
      )
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch)
      for (const d of [h, width, width * 1.34, h + width, width * 2, 2 * h + width]) {
        const tap = Math.floor(((d * 2 + 0.15 * noise()) * c.sampleRate) / 343)
        for (let k = 0; k < 0.009 * c.sampleRate && tap + k < data.length; k++)
          data[tap + k] += ((noise() - 0.5) * Math.exp(-k / (0.0017 * c.sampleRate))) / (d + 1)
      }
    }
    this.taps[this.side].send.gain.setTargetAtTime(0, now, 0.099)
    this.side = 1 - this.side
    const target = this.taps[this.side]
    target.ir.buffer = impulse
    target.send.gain.setTargetAtTime(this.level === 10 ? 0.045 : 0.21, now, 0.12)
  }
  constructor() {
    const ctx = this.ctx
    this.bus.gain.value = 0
    this.ear.type = 'lowpass'
    this.ear.frequency.value = 21000
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -7
    limiter.ratio.value = 12
    limiter.knee.value = 6
    limiter.attack.value = 0.003
    limiter.release.value = 0.16
    this.bus
      .connect(this.inside)
      .connect(this.ear)
      .connect(this.pressure.filter)
      .connect(limiter)
      .connect(ctx.destination)
    this.ring.gain.value = 0
    const tone = ctx.createOscillator()
    tone.frequency.value = 2910
    tone.connect(this.ring).connect(this.bus)
    tone.start()
    this.breathing.connect(this.bus)
    const wet = ctx.createGain()
    wet.gain.value = 0.29
    this.tail.connect(wet).connect(this.bus)
    this.pan.refDistance = 2.5
    this.pan.rolloffFactor = 0.66
    this.pan.connect(this.filter).connect(this.bus)
    for (const { ir, send } of this.taps) {
      this.early.connect(ir).connect(send).connect(this.bus)
      send.gain.value = 0
    }
    for (const [i, f] of [60, 120, 180, 240, 360, 720].entries()) {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain()
      osc.frequency.value = f
      amp.gain.value = [0.052, 0.039, 0.018, 0.012, 0.008, 0.003][i]
      osc.connect(amp).connect(i > 1 ? this.pan : this.bus)
      osc.start()
      this.hum.push(osc)
    }
  }
  private area?: Sublevel
  reset(seed: number, level: Level, storey = 0) {
    if (!this.air) this.resetBreathing(seed)
    this.phone.reset()
    clearCaption()
    this.movement = undefined
    this.subtitle = 0
    this.rooms.silence()
    this.area = sublevel(level, storey)
    this.room = ''
    this.seed = seed
    this.level = level
    const ctx = this.ctx
    this.rng = random(seed ^ 981)
    this.steps = random(hash(seed, level, storey))
    this.shoes = new Shoes(hash(seed ^ 0x541, level, storey))
    this.effects = random(hash(seed ^ 0x289, level, storey))
    this.speechUntil = 0
    const impulse = ctx.createBuffer(
      2,
      Math.floor(
        ctx.sampleRate *
          (this.area?.tail ??
            [0.64, 2.83, 0.86, 1.94, 3.8, 1.65, 1.54, 0.94, 1.15, 2.7, 0.44][level]),
      ),
      ctx.sampleRate,
    )
    for (let i = 0; i < 2; i++) {
      const a = impulse.getChannelData(i)
      for (let j = 0; j < a.length; j++) a[j] = (this.rng() - 0.5) * Math.exp((-7 * j) / a.length)
    }
    this.tail.buffer = impulse
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = this.rng() * 2 - 1
    this.air?.stop()
    this.air = ctx.createBufferSource()
    this.air.buffer = this.noise
    this.air.loop = true
    const filter = ctx.createBiquadFilter(),
      amp = ctx.createGain()
    filter.frequency.value = [320, 610, 270, 220, 148, 1250, 470, 510, 191, 86, 840][level]
    amp.gain.value = [0.105, 0.081, 0.104, 0.109, 0.19, 0.082, 0.127, 0.055, 0.052, 0.045, 0.09][
      level
    ]
    this.air.connect(filter).connect(amp).connect(this.bus)
    this.air.start()
    this.next = ctx.currentTime + (level === 5 || level === 9 ? 1 : 7 + this.rng() * 11)
  }
  volume(n: number) {
    this.volumeLevel = n
    if (!n) this.score?.mute()
    this.bus.gain.setTargetAtTime(n, this.ctx.currentTime, 0.09)
  }
  arrival(cue: Scene['cue']) {
    caption(
      {
        hum: 'Fluorescent hum',
        water: 'Water echoes',
        printer: 'Printer clacks',
        engine: 'Engine fades',
        clang: 'Metal clang',
        steam: 'Hissing steam',
        relay: 'Electrical relay clicks',
        paper: 'Paper rustles',
        chime: 'Bell chimes',
        dark: 'Sound recedes',
        air: 'Wind in the street',
      }[cue],
    )
    const accents: Record<Scene['cue'], [number, number, number, number][]> = {
      hum: [[117, 3.8, 0.095, 0]],
      water: [
        [940, 2.5, 0.18, 0],
        [3700, 0.56, 0.12, 0.3],
      ],
      printer: [
        [1630, 0.12, 0.5, 0.12],
        [322, 0.25, 0.32, 0.23],
        [917, 0.35, 0.13, 0.39],
      ],
      engine: [
        [79, 3.4, 0.54, 0],
        [134, 2.7, 0.34, 0.29],
      ],
      clang: [
        [218, 2.9, 0.35, 0.06],
        [755, 1.1, 0.21, 0.12],
      ],
      steam: [[2400, 2.7, 0.17, 0]],
      relay: [
        [378, 0.12, 0.51, 0],
        [857, 0.106, 0.38, 0.33],
      ],
      paper: [
        [2190, 0.71, 0.14, 0.09],
        [1530, 0.39, 0.14, 0.26],
      ],
      chime: [
        [485, 2.5, 0.23, 0],
        [735, 1.61, 0.13, 0.12],
      ],
      dark: [[56, 3.7, 0.19, 0]],
      air: [[570, 3.3, 0.18, 0]],
    }
    for (const [freq, duration, volume, delay] of accents[cue])
      this.burst(
        freq,
        duration,
        volume,
        1.4,
        -1.1,
        cue === 'chime' ? 30 : cue === 'engine' ? 6 : 1.8,
        delay,
      )
  }
  arrivalMix(progress: number, id: number) {
    const t = this.ctx.currentTime
    this.inside.gain.setTargetAtTime(0.31 + 0.69 * Math.min(1, progress * 2.1), t, 0.093)
    if (!this.simple)
      this.early.gain.setTargetAtTime(
        1 + (id === 1 ? 2.4 : 0.6) * Math.sin(progress * Math.PI),
        t,
        0.12,
      )
  }
  private simple = false
  simplify(on: boolean) {
    if (this.simple === on) return
    this.simple = on
    this.early.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.04)
  }
  play() {
    void this.ctx.resume()
  }
  private burst(
    freq: number,
    duration: number,
    volume: number,
    x: number,
    z: number,
    q = 1,
    delay = 0,
    occluded = false,
    height = 0,
  ) {
    const c = this.ctx,
      now = c.currentTime + delay
    const src = c.createBufferSource(),
      gain = c.createGain(),
      filter = c.createBiquadFilter(),
      pan = c.createPanner()
    src.buffer = this.noise
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + duration * 0.084)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    pan.positionX.value = x
    pan.positionZ.value = z
    pan.refDistance = 1.4
    pan.positionY.value = height
    src.connect(filter).connect(gain)
    if (occluded) {
      const wall = c.createBiquadFilter()
      wall.frequency.value = 415
      gain.connect(wall).connect(pan)
    } else gain.connect(pan)
    pan.connect(this.bus)
    pan.connect(this.early)
    pan.connect(this.tail)
    src.start(now, this.rng() * 0.8, duration)
  }

  private strike(pcm: Float32Array, pan: number) {
    const buffer = this.ctx.createBuffer(1, pcm.length, stepRate)
    buffer.getChannelData(0).set(pcm)
    const source = this.ctx.createBufferSource(),
      stereo = this.ctx.createStereoPanner()
    source.buffer = buffer
    stereo.pan.value = pan
    source.connect(stereo)
    stereo.connect(this.bus)
    stereo.connect(this.early)
    stereo.connect(this.tail)
    source.start()
  }
  slosh(force: number) {
    this.strike(synthStep(M.Water, this.steps, force), 0)
  }
  private playBreath(p: Puff) {
    const pcm = synthBreath(p)
    const buffer = this.ctx.createBuffer(1, pcm.length, breathRate)
    buffer.getChannelData(0).set(pcm)
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.connect(this.breathing)
    source.onended = () => {
      source.disconnect()
      if (this.current === source) this.current = undefined
    }
    this.current = source
    source.start()
  }
  resetBreathing(seed: number) {
    const now = this.ctx.currentTime
    if (this.current) {
      this.breathing.gain.cancelScheduledValues(now)
      this.breathing.gain.setTargetAtTime(0, now, 0.005)
      this.current.stop(now + 0.034)
      this.breathing.gain.setValueAtTime(1, now + 0.036)
      this.current = undefined
    }
    this.breath = new Breath(seed)
    this.wakeIndex = 0
    this.waking = false
  }
  wake(seconds: number, short = false) {
    const now = this.ctx.currentTime
    const clarity = Math.min(1, seconds / 6.7)
    this.ear.frequency.setTargetAtTime(740 + 20260 * clarity ** 2, now, 0.11)
    this.ring.gain.setTargetAtTime(0.029 * (1 - clarity) ** 2, now, 0.073)
    this.waking = true
    const time = short ? seconds / 2.72 : seconds
    const cues = short ? [0.36, 1.38] : [0.55, 1.89, 5.21, 6.54, 9.28, 10.43]
    while (this.wakeIndex < cues.length && time >= cues[this.wakeIndex]) {
      const i = this.wakeIndex++
      if (time - cues[i] > 0.25 || seconds >= 13.5) continue
      const inhale = i % 2 === 0
      this.playBreath({
        seed: hash(this.seed, i, 326),
        inhale,
        duration: (inhale ? 0.87 : 1.16) * (short ? 0.8 : 1),
        effort: 0.42,
        gain: (inhale ? 0.103 : 0.162) * (1 - 0.084 * i),
      })
    }
    if (seconds >= 13.5 && this.current) this.resetBreathing(this.seed)
  }
  startle(side: number) {
    this.burst(109, 0.46, 0.84, 0, -0.2, 1.2)
    this.burst(912, 0.159, 0.23, side * 0.31, -0.2, 0.89, 0.012)
    this.burst(211, 0.54, 0.34, -side * 0.48, -0.41, 2.3, 0.042)
  }
  heartbeat(load: number) {
    const gain = 0.18 + 0.39 * load
    this.burst(71, 0.16, gain, 0, 0, 2.1)
    this.burst(53, 0.21, gain * 0.72, 0, 0, 2.4, 0.135)
  }
  breathe(dt: number, p: Player, moving = true) {
    if (this.waking) this.resetBreathing(this.seed)
    const { puff } = this.breath.tick(dt, p.stamina, moving && p.running)
    if (puff) this.playBreath(puff)
  }
  torch(on: boolean) {
    const f = (on ? 1760 : 1030) * (0.95 + this.effects() * 0.1)
    this.burst(f, 0.066, 0.14, 0.16, -0.23, 2.6)
    this.burst(f * 0.28, 0.102, 0.17, 0.16, -0.23, 1.45, on ? 0.038 : 0.023)
  }
  lineRing(pan: number) {
    this.speechUntil = this.ctx.currentTime + 1.4
    caption('Telephone ringing')
    for (const offset of [0, 0.32])
      for (const f of [443, 578, 903]) this.burst(f, 0.27, 0.25, 0, pan, 17, offset)
  }
  pickup() {
    caption('Metallic click')
    this.burst(766, 0.195, 0.34, 0.09, -0.18, 1.4)
    this.burst(174, 0.267, 0.88, 0, -0.17, 3, 0.076)
    this.burst(2460, 0.134, 0.174, 0, -0.11, 4, 0.088)
    this.burst(455, 0.19, 0.35, 0.1, -0.08, 2, 0.187)
  }
  apparition(
    e: import('../entities/peekers/family').Appearance,
    cue: import('../entities/peekers/family').Cue,
    p: Player,
  ) {
    whisper(this.ctx, this.bus, this.early, e, cue, p)
  }
  propImpact(
    kind: import('../gen/loose').LooseKind,
    force: number,
    at: { x: number; z: number },
    p: Player,
  ) {
    const a = p.yaw + p.rearAngle,
      dx = at.x - p.x,
      dz = at.z - p.z
    const x = dx * Math.cos(a) - dz * Math.sin(a),
      z = dx * Math.sin(a) + dz * Math.cos(a)
    const hit = impact(kind, force, this.effects())
    this.burst(hit.body, hit.decay, 0.55 * force, x, z, Math.min(4, hit.resonance), 0, false, -1.22)
    this.burst(hit.edge, hit.decay * 0.77, hit.weight, x, z, hit.resonance, 0.008, false, -1.22)
    if (force > 0.54 && hit.resonance > 4) {
      this.burst(
        hit.edge * 0.59,
        hit.decay * 0.52,
        hit.weight * 0.48,
        x,
        z,
        hit.resonance,
        0.048 + 0.04 * this.effects(),
        false,
        -1.22,
      )
    }
  }
  pitImpact() {
    this.resetBreathing(this.seed)
    this.burst(63, 0.61, 1.36, 0, 0, 1.34)
    this.burst(236, 0.22, 0.51, 0, 0, 0.84)
    this.ear.frequency.setTargetAtTime(305, this.ctx.currentTime, 0.074)
  }
  splash(cue = 'Water splashes') {
    caption(cue, 1400)
    this.burst(127, 0.74, 0.58, 0, -0.2, 0.81)
    this.burst(1650, 1.03, 0.28, 0.24, -0.23, 0.85)
    this.burst(3500, 0.74, 0.15, -0.29, -0.26, 1.1, 0.17)
  }
  cover(open: boolean, metal: boolean) {
    if (!metal) {
      this.burst(461, 0.38, 0.085, 0, -0.25, 0.83)
      return
    }
    caption(open ? 'Locker hinges creak' : 'Latch clicks')
    this.burst(open ? 1170 : 730, 0.092, 0.23, 0.17, -0.23, 4)
    this.burst(open ? 492 : 174, open ? 0.28 : 0.23, 0.23, -0.23, -0.25, open ? 19 : 4, 0.04)
    this.burst(open ? 820 : 302, 0.14, 0.15, -0.24, -0.23, 10, 0.12)
  }
  woodDoor(
    cue: import('../player/doors').DoorCue,
    side: number,
    front: number,
    pivot: { x: number; z: number },
  ) {
    const tone =
      0.78 +
      (0.46 * hash(this.seed, Math.round(100 * pivot.x), Math.round(100 * pivot.z))) / 4294967296
    if (cue === 'knock') {
      caption('Knocking on wood')
      for (const delay of [0, 0.21, 0.55]) {
        this.burst(137 * tone, 0.19, 0.34, side, front, 3, delay)
        this.burst(654, 0.058, 0.15, side, front, 1.7, delay)
      }
    } else if (cue === 'latch') {
      caption('Door latches')
      this.burst(104 * tone, 0.25, 0.29, side, front, 1.4)
      this.burst(1330, 0.084, 0.2, side, front, 3, 0.039)
    } else {
      caption(
        cue === 'push'
          ? 'Something pushes the door'
          : cue === 'open'
            ? 'Wooden door opens'
            : 'Wooden door closes',
      )
      this.burst(876, 0.078, 0.13, side, front, 4)
      const duration = cue === 'push' ? 1.65 : 0.62
      for (let i = 0; i < 6; i++) {
        const pitch =
          (cue === 'close' ? 540 - 48 * i : 250 + 51 * i) * tone * (0.97 + 0.06 * this.effects())
        this.burst(pitch, duration * 0.31, 0.079, side, front, 24, 0.06 + i * duration * 0.14)
        this.burst(
          pitch * 2.05,
          duration * 0.21,
          0.033,
          side,
          front,
          32,
          0.07 + i * duration * 0.14,
        )
      }
    }
  }
  liftMotor(open: boolean) {
    caption(open ? 'Elevator opening' : 'Elevator closing')
    if (open) {
      this.pressure.tone(828, 820, 0.61, 0.085)
      this.pressure.tone(612, 608, 0.77, 0.067, 0.16)
    }
    this.burst(189, 0.96, 0.28, 0.13, -0.56, 2)
    this.burst(1470, 1.08, 0.145, -0.19, -0.67, 3)
    this.burst(259, 0.19, 0.29, 0, -0.68, 1.6, open ? 0.86 : 1.19)
  }
  passage(kind: Passage, rung = 0) {
    if (kind === 'ladder') {
      const side = rung % 2 ? 0.17 : -0.17
      const pitch = 0.93 + this.effects() * 0.14
      caption('Boot on a metal rung', 700)
      this.burst(165 * pitch, 0.15, 0.31, side, -0.37, 1.6, 0, false, -1.2)
      this.burst(732 * pitch, 0.24, 0.14, side, -0.4, 8, 0.012, false, -1.2)
      this.burst(2070 * pitch, 0.086, 0.056, -side, -0.41, 2.6, 0.065)
      return
    }
    caption('Movement / ' + kind)
    const pitch = {
      vent: 426,
      door: 160,
      drop: 93,
      wall: 2410,
      lift: 73,
      stairs: 275,
    }[kind]
    this.burst(pitch, kind === 'lift' ? 1.5 : 0.31, kind === 'drop' ? 0.66 : 0.17, 0, -0.42, 2)
    if (kind === 'lift') {
      this.burst(560, 0.54, 0.24, -0.2, 0.53, 2)
      this.burst(114, 0.32, 0.42, 0, 0.53, 2, 0.48)
      this.burst(560, 0.54, 0.24, 0.2, 0.53, 2, 1)
      this.pressure.tone(821, 816, 0.63, 0.065, 0.9)
      this.pressure.tone(610, 604, 0.53, 0.063, 1.08)
    }
  }
  update(
    dt: number,
    p: Player,
    lamps: Lamp[],
    step: boolean,
    t: number,
    solids: Rect[] = [],
    surface: M = M.Concrete,
    world?: World,
    allowEvents = false,
    pursuit = false,
    duck = false,
  ) {
    const now = this.ctx.currentTime
    if (p.submerged || p.immersion > 0.04) this.shoes.soak(t)
    if (step) {
      const { pcm, pan } = this.shoes.step(surface, t, p.quietStep, p.running, p.wakeStrength)
      this.strike(pcm, pan)
      this.rooms.step()
    }
    this.tick -= dt
    if (this.tick > 0) return
    this.tick = 0.043
    if (world)
      this.rooms.update(
        world,
        p,
        allowEvents,
        pursuit,
        duck || this.phone.active || now < this.speechUntil,
      )
    this.response(p.x, p.z, solids)
    let nearest: Lamp | undefined,
      best = 100
    const c = Math.cos(p.yaw + p.rearAngle),
      s = Math.sin(p.yaw + p.rearAngle)
    for (const l of lamps) {
      if (!l.power) continue
      const dx = l.x - p.x,
        dz = l.z - p.z,
        d = dx * dx + dz * dz
      if (d < best) {
        nearest = l
        best = d
      }
      if (
        !prefs.steady &&
        l.phase &&
        d < 23 &&
        now > this.lastClick + 0.42 &&
        Math.sin(t * 4 + l.phase) + Math.sin(t * 2.153 + l.phase) > 1.79
      ) {
        this.burst(2450, 0.064, 0.123, dx * c - dz * s, dz * c + dx * s, 1.2)
        if (now > this.subtitle) caption(lampCue(this.level, this.area?.key), 1050)
        this.lastClick = now
      }
    }
    if (nearest) {
      const dx = nearest.x - p.x,
        dz = nearest.z - p.z
      let blocked = false
      for (const b of solids) {
        if ((b.h ?? 3) < p.eye) continue
        const a = Math.cos(b.a),
          k = Math.sin(b.a),
          u = a * (p.x - b.x) - k * (p.z - b.z),
          v = k * (p.x - b.x) + a * (p.z - b.z)
        const i = 1 / (a * dx - k * dz || 1e-6),
          j = 1 / (k * dx + a * dz || 1e-6)
        const w1 = (-b.w * 0.5 - u) * i,
          w2 = (b.w * 0.5 - u) * i,
          d1 = (-b.d * 0.5 - v) * j,
          d2 = (b.d * 0.5 - v) * j
        if (
          Math.max(0, Math.min(w1, w2), Math.min(d1, d2)) <
          Math.min(1, Math.max(w1, w2), Math.max(d1, d2))
        ) {
          blocked = true
          break
        }
      }
      this.filter.frequency.setTargetAtTime(blocked ? 184 : 6800 / (1 + best * 0.25), now, 0.14)
      this.pan.positionX.setTargetAtTime(dx * c - dz * s, now, 0.18)
      this.pan.positionZ.setTargetAtTime(dz * c + dx * s, now, 0.18)
      this.pan.positionY.value = nearest.y - p.eye
    } else this.filter.frequency.setTargetAtTime(115, now, 0.25)
    const tone =
      (this.area?.hz ?? [58, 49, 63, 54, 36, 71, 98, 45, 53, 29, 38][this.level]) +
      (hash(this.seed, Math.floor(p.x / 12), Math.floor(p.z / 12)) % 39) * 0.1
    this.hum.forEach((osc, i) =>
      osc.frequency.setTargetAtTime(tone * [1, 2, 3, 4, 6, 12][i], now, 0.84),
    )
    if (now > this.next) {
      if (this.level === 5 && !p.submerged) {
        if (this.ctx.currentTime > this.subtitle) caption('Pipe dripping', 1200)
        const x = this.rng() * 5 - 2.5
        this.burst(1550, 0.26, 0.45, x, -2, 26)
        this.burst(2360, 0.15, 0.26, x, -2, 11, 0.09)
        this.next = now + 0.65 + this.rng() * 2.12
        return
      }
      if (this.level === 9 && !this.area && !p.submerged) {
        const beacon = nearestPassage(this.seed, p.x, p.z, this.level, 104, world?.storey)
        const rx = (beacon?.x ?? 6) - p.x,
          rz = (beacon?.z ?? 6) - p.z,
          d = Math.max(1, Math.hypot(rx, rz) / 5)
        const dx = rx / d,
          dz = rz / d
        caption('Signal / ' + (dx * c - dz * s > 0 ? 'right' : 'left'), 1200)
        this.burst(854, 0.35, 0.27, dx * c - dz * s, dz * c + dx * s, 24)
        this.next = now + 0.58 + Math.min(1.55, d * 0.11)
        return
      }
      // Keep navigation signals and plumbing audible during the quiet opening.
      if (!allowEvents) return
      const tile = world?.tiles.get(at(p.x, p.z))
      const cue = ambientCue(
        this.level,
        this.area?.key,
        tile?.scene,
        world?.water.sample(p.x, p.z).depth ?? 0,
        p.submerged,
      )
      const pitch = cue.hz * (0.9 + this.rng() * 0.2)
      const side = (this.rng() - 0.5) * 12
      this.burst(pitch, cue.duration, 0.24, side, -8, cue.q)
      if (now > this.subtitle) caption(cue.text, Math.max(1050, cue.duration * 1000))
      this.next = now + 19 + this.rng() * 34
    }
  }
}
