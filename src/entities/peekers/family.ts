import { interval, retime } from '../pacing'
import { creatureRadius } from '../../player/contacts'
import { RADIUS } from '../../player/player'
import { drift } from '../smiler/behavior'
import { pursue } from '../creatures/behavior'
import { smile, creature, ceiling } from './sites'
import { Entity, type Mode, type Observer } from '../encounters'
import { distance, heading, point } from '../../ai/navigation'
import { hash, SIZE } from '../../gen/types'
import { hallAt } from '../../gen/halls/layout'
import { Director } from '../glitch/director'
import {
  ambient,
  dangerous,
  dimensions,
  findSite,
  fixed,
  floor,
  glitching,
  inView,
  local,
  sizeFor,
  type Field,
  type Site,
  type Species,
  type Support,
} from './sites'

export class Appearance extends Entity {
  unseen = 0
  surgeUntil = 0
  inspectTime = 0
  checked = false
  doorTime = 0
  reach = 0
  glow = 0
  reveal = 0
  leaving = false
  countdown = 0
  blinked = false
  private foot = 0
  constructor(
    readonly species: Species,
    readonly site: Site,
    seed: number,
    readonly scale: number,
  ) {
    const { height, radius } = dimensions(species, scale)
    super(dangerous(species) ? 'watcher' : 'standing', site, seed, {
      height,
      clearance: height,
      radius,
      large: true,
      x: scale,
      y: scale,
      z: scale,
    })
    this.quiet = 0
    if (!fixed(species)) this.reveal = 1
    this.yaw = site.yaw
    this.escape = site.escape
    this.life = this.enemy ? 103 : 19
    this.countdown = this.enemy ? 2.4 : 0.2
  }
  stepped() {
    const step = Math.floor(this.stride / (this.scale * 0.59))
    if (step === this.foot) return false
    this.foot = step
    return true
  }
}
export type Cue =
  | 'call'
  | 'howl'
  | 'breath'
  | 'creak'
  | 'scrape'
  | 'tone'
  | 'skip'
  | 'step'
  | 'rip'
  | 'hum'
  | 'giggle'
  | 'thump'
  | 'rattle'
  | 'pulse'
export type Emit = (e: Appearance, cue: Cue) => void
export type Options = {
  mode: Mode
  hostile: boolean
  peekers: boolean
  smilers?: boolean
  creatures?: boolean
}
const speed = { rare: 0.8, normal: 1, relentless: 1.18, off: 0 }
export function attention(f: Field, p: Observer, e: Appearance) {
  const k = e.species,
    s = e.scale,
    cam = p.camera ?? p
  const target = fixed(k) ? local(e, e.yaw, k === 'under' ? 0 : -0.1 * s, -0.083 * s) : e
  const d = distance(cam, target)
  const y =
    e.site.y +
    (k === 'under' ? 0.1 * s : fixed(k) || k === 'patch' ? 0 : k === 'duplicate' ? 0.3 : 2.28 * s)
  const height = smile(k)
    ? e.site.y + 1.4
    : k === 'spindle'
      ? (e.roof ?? e.site.y + 2.79 * s) - 0.63 * s
      : k === 'heavy'
        ? e.site.y + 1.89 * s
        : y
  const vertical = Math.atan2(height - p.eye, d)
  const seen =
    inView(p, target, fixed(k) ? 0.13 * s : e.form.radius) &&
    Math.abs(vertical - p.pitch) < 0.82 + Math.atan2(e.form.height * 0.65, d)
  const axis = Math.cos(heading(cam, target) - p.yaw)
  const aligned =
    axis * Math.cos(p.pitch) * Math.cos(vertical) + Math.sin(p.pitch) * Math.sin(vertical)
  const sight = f.nav.sight(cam, target, Math.min(p.eye, height + 0.05))
  e.blocked = !sight
  e.observed = seen && sight
  if (e.observed) e.seen = true
  return {
    direct: e.observed && aligned > Math.cos(0.125 + Math.atan2(0.075 * s, d)),
    beam: p.torch && sight && aligned > 0.971 && d < 24,
  }
}

export function enabled(k: Species, o: Options) {
  if (o.mode === 'off' || (dangerous(k) && !o.hostile)) return false
  return smile(k) ? !!o.smilers : creature(k) ? !!o.creatures : dangerous(k) || o.peekers
}
export class Family {
  list: Appearance[] = []
  readonly director = new Director()
  time = 0
  private next = 5
  private hostileAt = 24
  private serial = 0
  private nextNew = 12
  private newSerial = 0
  private field?: Field
  private captured?: Appearance
  private mode: Mode = 'normal'
  private pace(mode: Mode) {
    if (this.mode === mode) return
    const adjust = (due: number) => retime(due, this.time, this.mode, mode)
    this.next = adjust(this.next)
    this.hostileAt = adjust(this.hostileAt)
    this.nextNew = adjust(this.nextNew)
    this.mode = mode
  }
  reset() {
    this.mode = 'normal'
    this.list.length = 0
    this.director.reset()
    this.nextNew = 12
    this.newSerial = 0
    this.next = 5
    this.hostileAt = 24
    this.time = this.serial = 0
    this.field = undefined
    this.captured = undefined
  }
  configure(o: Options) {
    if (o.mode === 'off') {
      this.reset()
      return
    }
    this.pace(o.mode)
    this.list = this.list.filter((e) => enabled(e.species, o))
    if (this.director.owner && !this.list.includes(this.director.owner)) this.director.reset()
  }
  spawn(f: Field, p: Observer, k: Species, seed: number, inspect = false, support?: Support) {
    const u = (hash(seed, 109, 37) % 1001) / 1000
    const ground = k === 'spindle' && (support ? support === 'ground' : hash(seed, 227, 19) % 5 < 3)
    const scale = smile(k)
      ? 0.33 + 1.77 * u
      : k === 'heavy'
        ? Math.max(1.12, Math.min(1.12 + 0.88 * u ** 1.55, ((f.nav.tile(p)?.h ?? 5) - 0.06) / 2.18))
        : ground
          ? Math.max(0.79, Math.min(0.84 + 0.68 * u, ((f.nav.tile(p)?.h ?? 5) - 0.06) / 2.79))
          : k === 'spindle'
            ? 0.6 + 1.4 * u ** 1.7
            : sizeFor(seed)
    const site = findSite(f, k, p, seed, scale, inspect, ground ? 'ground' : 'ceiling')
    if (
      !site ||
      this.list.some((e) => distance(e, site) < e.form.radius + dimensions(k, scale).radius + 1)
    )
      return
    const e = new Appearance(k, site, seed, scale)
    if (k === 'spindle' && !ground) e.roof = ceiling(f, site, scale)
    this.list.push(e)
    return e
  }
  private visitors(f: Field, p: Observer, o: Options, mercy: boolean) {
    if ((!o.smilers && !o.creatures) || this.time < this.nextNew) return
    const { level, storey, seed } = f.nav.space
    const id = hash(seed ^ 0x973ab, level + 71 * storey, ++this.newSerial)
    const hard = !mercy && !this.list.some((e) => e.enemy)
    const room = this.list.filter((e) => smile(e.species)).length < 2
    const kinds: Species[] = ['hunter', 'heavy', 'spindle', 'smiler', 'follower']
    if (level === 9 || level === 3) kinds.push('hunter', 'spindle')
    const choices = kinds.filter(
      (k) =>
        enabled(k, o) &&
        (!smile(k) || room) &&
        (dangerous(k) ? hard : this.list.filter((e) => !e.enemy).length < 4) &&
        !this.list.some((e) => e.species === k),
    )
    const e = choices.length ? this.spawn(f, p, choices[id % choices.length], id) : undefined
    this.nextNew = this.time + interval[o.mode] * (e ? 21 * (e.enemy ? 1.85 : 1.1) : 4.2)
  }
  private schedule(f: Field, p: Observer, o: Options, mercy: boolean) {
    const { level, storey, seed } = f.nav.space
    const count = this.list.filter((e) => !e.enemy).length
    const hard = o.hostile && !mercy && this.time >= this.hostileAt && count === this.list.length
    if (!hard && (!o.peekers || this.time < this.next || count >= 4)) return
    const id = hash(seed ^ 0x81f3, level + storey * 71, ++this.serial)
    const glitched = f.night !== undefined || level === 0
    const pool: Species[] = hard
      ? ['stretch', 'skipper']
      : ['leaning', 'peeker', 'gripper', 'under', 'static', 'patch', 'duplicate']
    if (hard && glitched) pool.push('skipper')
    if (!hard) {
      if (glitched) pool.push('static', 'patch', 'duplicate')
      if ([2, 7, 3].includes(level)) pool.push('gripper', 'gripper', 'under')
      if (
        hallAt(seed, Math.floor(p.x / SIZE), Math.floor(p.z / SIZE)) ||
        [4, 9, 10].includes(level)
      )
        pool.push('leaning', 'gripper')
    }
    const k = pool[id % pool.length]
    const e = this.list.some((a) => a.species === k) ? undefined : this.spawn(f, p, k, id)
    const delay = interval[o.mode] * (e ? 21 * (0.77 + (id % 51) * 0.01) : 2.7)
    if (hard) this.hostileAt = this.time + (e ? delay * 2.8 : 7 * interval[o.mode])
    else this.next = this.time + delay
  }
  private visitor(e: Appearance, f: Field, dt: number, d: number, direct: boolean, emit: Emit) {
    const k = e.species,
      s = e.scale
    if (
      d <
      Math.max(
        1.02 + e.form.radius,
        k === 'leaning' ? 12 : k === 'static' ? 7 : k === 'gripper' ? 3 : 0,
      )
    )
      return false
    e.gaze = direct ? e.gaze + dt : 0
    if (e.age > e.life || (k === 'gripper' && e.gaze >= 2)) return false
    if (k === 'duplicate' && e.seen && !e.observed) return false
    if (k === 'leaning' && d < e.still - 1.4) return false
    if (!e.still) e.still = d
    if (!e.seen) return true
    e.quiet += dt
    if (!e.blinked) {
      e.blinked = true
      e.quiet = 0
      emit(e, k === 'gripper' ? 'scrape' : k === 'leaning' ? 'creak' : 'tone')
    }
    if (e.quiet < 0.24) return true
    const t = e.quiet - 0.24
    if (glitching(k) && t < 0.52 && this.director.start(e)) emit(e, 'rip')
    if (k === 'under') {
      e.reveal = Math.sin(Math.min(1, t / 0.54) * Math.PI)
      return t < 0.54
    }
    if (k === 'patch') {
      e.reveal = Math.min(1, (2.15 - t) * 3)
      return t < 2.15
    }
    if (k === 'static') {
      const stride = Math.min(1.65, Math.floor((t * 3.5) / Math.sqrt(s)) * 0.21) * s
      const q = point(e.site, e.yaw, stride)
      if (f.nav.fits(e, q, e.form.radius, floor(f, q) + e.form.height) && d > 8 + s * 0.4) {
        e.x = q.x
        e.z = q.z
        e.stride = stride
        e.site.y = floor(f, q)
      }
    }
    if (
      e.reveal > 0.36 &&
      ((k === 'peeker' && direct) ||
        (k === 'leaning' && e.gaze > 3.1) ||
        (k === 'static' && direct))
    )
      e.leaving = true
    if (t > (k === 'duplicate' ? 15 : k === 'gripper' ? 7 : 5.2)) e.leaving = true
    e.reveal = Math.max(
      0,
      Math.min(
        1,
        e.reveal + (dt * (e.leaving ? -3.8 : k === 'leaning' ? 0.69 : 1.6)) / Math.sqrt(s),
      ),
    )
    if (k === 'gripper' && t > 1.8 && e.sound === 0) {
      emit(e, 'scrape')
      e.sound = 1
    }
    return e.reveal > 0
  }
  private hunt(
    e: Appearance,
    f: Field,
    p: Observer,
    dt: number,
    d: number,
    beam: boolean,
    o: Options,
    emit: Emit,
  ) {
    const skip = e.species === 'skipper',
      n = f.nav
    const lost = p.hidden || e.blocked
    e.quiet = lost ? e.quiet + dt : 0
    if (!lost) e.aim(p)
    if (e.quiet > 3.4) {
      e.forget()
      e.set('lost')
      return false
    }
    if (e.state === 'idle' && !lost) {
      e.set('stalk')
      emit(e, 'breath')
    }
    if (e.state === 'stalk' && e.age > 1.6) e.set('chase')
    e.gaze = beam ? e.gaze + dt : Math.max(0, e.gaze - dt * 1.4)
    if (!skip && e.gaze > 2.3) e.set('retreat')
    if (e.state === 'retreat') {
      e.reveal = Math.max(0, 1 - e.wait * 0.85)
      const dest = point(e, heading(p, e), dt * 1.8)
      if (n.fits(e, dest, e.form.radius, floor(f, dest) + e.form.height)) {
        e.x = dest.x
        e.z = dest.z
        e.site.y = floor(f, e)
      }
      return false
    }
    e.reveal = skip ? 1 : Math.min(1, Math.max(0, (d - 7) / 3))
    const frozen = !skip && (e.observed || ambient(f, e) > 0.045 || ambient(f, p) > 0.045)
    e.frozen = frozen
    const chase = e.state === 'chase' && !lost && !frozen
    if (!chase) {
      e.lock = 0
      return false
    }
    const pace = speed[o.mode] / Math.sqrt(e.scale)
    e.countdown -= dt * pace * (beam ? 0.4 : 1)
    let travel = skip ? 0 : dt * 0.87 * pace
    if (skip && e.countdown <= 0 && this.director.start(e)) {
      e.blinked = false
      emit(e, 'skip')
      e.countdown = 2.45 + e.rng() * 1.25
    }
    if (skip && this.director.owner === e && !e.blinked && this.director.age >= 0.38) {
      e.blinked = true
      travel = (3.4 + e.rng() * 1.5) * (beam ? 0.45 : 1)
    }
    const reach = 0.45 + 0.5 * Math.sqrt(e.scale)
    if (travel > 0 && d > reach - 0.2) {
      e.repath -= dt
      if (e.repath <= 0 || !e.path.length || skip) {
        e.repath = 0.6
        e.path = n.route(e, p, e.form.radius, 680, e.form.height)
      }
      let left = Math.min(
        travel,
        d - (skip ? Math.max(reach - 0.25, creatureRadius(e) + RADIUS) : reach - 0.25),
      )
      for (let i = 0; i < 24 && left > 1e-5 && e.path.length; i++) {
        const target = e.path[0],
          len = distance(e, target),
          yaw = heading(e, target)
        const step = Math.min(left, len)
        const q = point(e, yaw, step)
        if (
          !n.fits(e, q, e.form.radius, floor(f, q) + e.form.height) ||
          (!skip && ambient(f, q) > 0.045)
        )
          break
        e.x = q.x
        e.z = q.z
        e.yaw = yaw
        e.stride += step
        e.site.y = floor(f, e)
        left -= step
        if (step >= len - 1e-6) e.path.shift()
      }
      if (e.stepped()) emit(e, !skip && d < 8 ? 'breath' : 'step')
    }
    e.lock = d < reach && e.age > 2 && n.clear(p, e, 0.05) ? e.lock + dt : 0
    return e.lock > 0.66
  }
  update(
    f: Field,
    p: Observer,
    dt: number,
    o: Options,
    mercy: boolean,
    emit: Emit,
    allowSpawns = true,
  ) {
    if (o.mode === 'off') {
      if (this.field || this.list.length) this.reset()
      return
    }
    if (this.field?.nav !== f.nav) {
      this.reset()
      this.field = f
    }
    this.pace(o.mode)
    if (allowSpawns) this.time += dt
    if (this.captured) {
      this.list = this.list.filter((actor) => actor !== this.captured)
      this.captured = undefined
    }
    this.director.advance(dt, this.list)
    if (allowSpawns && !p.hidden && !this.list.length) {
      this.visitors(f, p, o, mercy)
      if (!this.list.length) this.schedule(f, p, o, mercy)
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i],
        d = distance(e, p)
      if (e.test === 'hold') continue
      e.age += dt
      e.wait += dt
      if (!f.nav.tile(e) || d > 44 || e.age > e.life || (e.enemy && mercy)) {
        this.list.splice(i, 1)
        continue
      }
      const { direct, beam } = attention(f, p, e)
      e.unseen = e.observed ? 0 : e.unseen + dt
      if (!e.test && e.unseen > 8 && e.age > 16 && d > 10 && e.state !== 'chase') {
        this.list.splice(i, 1)
        continue
      }
      if (smile(e.species) || creature(e.species)) {
        const before = { x: e.x, z: e.z, y: e.site.y }
        const result = (smile(e.species) ? drift : pursue)(
          e,
          f,
          p,
          dt,
          d,
          beam,
          speed[o.mode],
          emit,
        )
        if (e.species === 'heavy' && f.nav.flooded(e)) {
          e.x = before.x
          e.z = before.z
          e.site.y = before.y
          e.lock = 0
          e.path = []
          if (f.nav.flooded(before)) this.list.splice(i, 1)
          continue
        }
        if (smile(e.species) && f.nav.flooded(e))
          e.site.y = Math.max(e.site.y, (f.nav.space.water?.sample(e.x, e.z).top ?? 0) + 0.08)
        if (result === 'caught' && !f.nav.flooded(p)) {
          this.captured = e
          return e
        }
        if (result === 'gone') this.list.splice(i, 1)
      } else if (e.enemy) {
        if (this.hunt(e, f, p, dt, d, beam, o, emit)) {
          this.captured = e
          return e
        }
        if (e.state === 'lost' || (e.state === 'retreat' && !e.reveal)) this.list.splice(i, 1)
      } else if (!this.visitor(e, f, dt, d, direct, emit)) this.list.splice(i, 1)
    }
  }
}
