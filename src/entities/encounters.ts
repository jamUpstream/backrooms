import type { Link } from '../gen/routes'
import { stairEscape, approachStairs, type StairChase, along } from './stairs'
import { interval, retime } from './pacing'
import { bodyRadius, approaches, type Contacts } from '../player/contacts'
import type { Variant } from './variants'
import { LockerVisits } from '../props/lockers/visit'
import { attach, ceilingEdge, poolMovement } from '../ai/poolListener'
import { advanceClimb, occupied, separate, planClimb, surfacePoint, type Climb } from '../ai/climb'
import { resolveTraffic, type Yield } from '../ai/traffic'
import { radius, buildFor, standard, type Form } from './scale'
export { radius } from './scale'
import { hash, random } from '../gen/types'
import { hallAt } from '../gen/halls/layout'
import { Navigation, point, heading, distance, type Point, type Space } from '../ai/navigation'
export const hostile = ['watcher', 'listener', 'dark', 'wick', 'bell'] as const
export const passive = [
  'passerby',
  'sitter',
  'crawler',
  'drifter',
  'echo',
  'standing',
  'witness',
] as const
export type Kind = (typeof hostile)[number] | (typeof passive)[number]
export type Mode = 'off' | 'rare' | 'normal' | 'relentless'
export type State =
  | 'idle'
  | 'patrol'
  | 'investigate'
  | 'stalk'
  | 'chase'
  | 'lost'
  | 'retreat'
  | 'walk'
  | 'sit'
  | 'drift'
  | 'fade'
export type Observer = Point & {
  yaw: number
  pitch: number
  half: number
  eye: number
  torch: boolean
  crouch: boolean
  step: boolean
  sprint: boolean
  click: boolean
  locker?: { wait: Point; inside: Point; face: number }
  breath?: number
  moving?: boolean
  hidden: boolean
  camera?: Point
  contacts?: Contacts
}
export const aggressive = (kind: Kind) => hostile.some((k) => k === kind)
export function sees(
  nav: Navigation,
  p: Observer,
  e: Point & { form?: Form; roof?: number },
  kind: Kind,
  spawn = false,
) {
  const r = e.form?.radius ?? radius(kind)
  const height = e.form?.height ?? 2.35
  const cam = p.camera ?? p
  const d = distance(cam, e)
  const dot = -(e.x - cam.x) * Math.sin(p.yaw) - (e.z - cam.z) * Math.cos(p.yaw)
  if (dot < Math.cos(Math.min(Math.PI, p.half + 0.11)) * d - r) return false
  if (spawn) return true
  const y = p.eye - (e.roof ? e.roof - height : nav.ground(e))
  if (p.pitch > Math.atan2(height - y, d) + 0.86 || p.pitch < Math.atan2(-y, d) - 0.86) return false
  if (nav.sight(cam, e, e.roof ? e.roof - height * 0.5 : kind === 'listener' ? 0.48 : 1.83))
    return true
  // A tall head may still be visible above a partial divider. Bias toward
  // freezing when that sightline is ambiguous.
  if (e.form?.large && nav.sight(cam, e, height * 0.93 + nav.ground(e))) return true
  if (kind !== 'watcher') return false
  const axis = heading(cam, e) + Math.PI / 2
  return (
    nav.sight(cam, point(e, axis, 0.54 * r), 1.75) ||
    nav.sight(cam, point(e, axis, -0.54 * r), 1.75)
  )
}
const profiles = {
  rare: { speed: 0.81, ear: 0.79, limit: 1 },
  normal: { speed: 1, ear: 1, limit: 2 },
  relentless: { speed: 1.17, ear: 1.32, limit: 3 },
}
export class Entity {
  state: State
  age = 0
  wait = 0
  quiet = 100
  stride = 0
  heardStride = 0
  yaw = 0
  lock = 0
  alpha = 1
  life = 0
  sound = 0
  observed = false
  seen = false
  blocked = false
  still = 0
  stairs?: StairChase
  path: Point[] = []
  repath = 0
  yielding?: Yield
  clearUntil = 0
  lockerGrace = 0
  ventLook = 0
  target?: Point
  escape?: Point
  roof?: number
  splash = false
  drop?: { start: number; time: number; duration: number }
  climb?: Climb
  nextClimb = 0
  frozen = false
  gaze = 0
  test?: 'hold' | 'live'
  previewVariant?: Variant
  x: number
  z: number
  readonly enemy: boolean
  readonly rng: () => number
  constructor(
    public kind: Kind,
    p: Point,
    public seed: number,
    readonly form = standard(kind, seed),
  ) {
    this.x = p.x
    this.z = p.z
    this.enemy = aggressive(kind)
    this.nextClimb = 1.2 + (seed % 37) * 0.085
    this.rng = random(seed)
    this.state = this.enemy
      ? 'idle'
      : kind === 'sitter' || kind === 'standing' || kind === 'witness'
        ? 'sit'
        : kind === 'passerby'
          ? 'walk'
          : 'drift'
    this.life = this.enemy
      ? 104
      : kind === 'sitter'
        ? 54
        : kind === 'standing'
          ? 43
          : kind === 'echo'
            ? 18
            : 24
  }
  set(state: State) {
    if (state !== this.state) {
      this.state = state
      this.wait = 0
      this.repath = 0
      this.yielding = undefined
      this.lock = 0
    }
  }
  aim(p: Point) {
    this.target = { x: p.x, z: p.z }
  }
  forget() {
    this.target = undefined
    this.path = []
    this.quiet = 100
    this.lock = 0
    this.set('patrol')
  }
}
function wallFacing(n: Navigation, p: Point) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    if (!n.sight(p, point(p, a, 1.96))) return a
  }
}
export function place(nav: Navigation, p: Observer, k: Kind, seed: number, near = false) {
  const rng = random(seed),
    hard = aggressive(k)
  for (let i = 0; i < 96; i++) {
    const d =
      nav.space &&
      hallAt(nav.space.seed, Math.floor(p.x / 12), Math.floor(p.z / 12)) &&
      (k === 'watcher' || k === 'passerby')
        ? 31 + rng() * 11
        : hard
          ? 25.65 + rng() * 1.11
          : k === 'witness'
            ? 10.5 + rng() * 6
            : k === 'standing'
              ? 13 + rng() * 6
              : near
                ? 9 + rng() * 5
                : 10 + rng() * 9
    let q = point(p, rng() * Math.PI * 2, d)
    if (k === 'crawler') {
      const lamp = nav.tile(q)?.lamps.find((l) => l.power > 0.15 && l.y > 2.1 && distance(p, l) > 7)
      if (!lamp) continue
      q = { x: lamp.x, z: lamp.z }
    }
    if (
      nav.flooded(q) ||
      sees(nav, p, q, k, true) ||
      !nav.clear(q, q, radius(k)) ||
      Math.abs(nav.ground(q)) > 0.51
    )
      continue
    if (k === 'dark' && nav.light(q) > 0.087) continue
    if (hard && p.camera && distance(q, p.camera) < 25) continue
    const form = buildFor(nav, q, k, seed)
    const e = new Entity(k, q, seed, form)
    const r = form.radius
    if (form.large && sees(nav, p, e, k, true)) continue
    if (k === 'witness') {
      if (!nav.sight(q, p, 1.46) || !nav.clear(q, q, r, 0, form.height)) continue
      e.yaw = heading(q, p)
    } else if (k === 'sitter') {
      const a = wallFacing(nav, q)
      if (a === undefined) continue
      e.yaw = a
    } else if (k === 'standing') {
      e.yaw = heading(p, q)
      if (
        !nav.sight(q, point(q, e.yaw, -9)) ||
        !nav.clear(q, point(q, e.yaw, 1.55), r, 0, form.clearance)
      )
        continue
    } else if (!hard && k !== 'echo') {
      const a = heading(p, q) + ((rng() < 0.5 ? -1 : 1) * Math.PI) / 2
      for (const off of [0, Math.PI, 0.45, -0.45, Math.PI - 0.45]) {
        const dest = point(q, a + off, k === 'passerby' ? 5.7 : k === 'crawler' ? 2.6 : 3.6)
        if (!nav.clear(q, dest, r) || distance(dest, p) < 8) continue
        e.yaw = a + off
        e.aim(dest)
        break
      }
      if (!e.target) continue
    } else if (hard) {
      if (!nav.escape(p, q)) continue
      const path = nav.route(q, p, r, 1400, form.clearance)
      if (!path.length || distance(path[path.length - 1], p) > 2) continue
      e.yaw = heading(q, p)
      e.aim(path[Math.max(0, path.length - 6)])
      e.path = path
      e.repath = 1
      attach(nav, e)
      if (k === 'listener' && nav.space.level === 1 && !e.roof) continue
    }
    return e
  }
}
export class Encounters {
  passage?: Link
  readonly nav: Navigation
  list: Entity[] = []
  time = 0
  grace = 9
  visits = new LockerVisits()
  hostileEnabled = true
  nextThreat = 14
  nextVisitor = 6
  serial = 0
  warning = 0
  private captured?: Entity
  private follow?: Entity
  nextWitness = 11
  private sightings = 0
  private visited = new Set<string>()
  constructor(
    public space: Space,
    public mode: Mode = 'normal',
    public visitors = true,
  ) {
    this.nav = new Navigation(space)
    this.startSchedule(14)
  }
  private startSchedule(first: number) {
    const rate = interval[this.mode]
    this.nextThreat = Math.max(this.grace + 1.1, this.time + first * rate)
    this.nextVisitor = this.time + 6 * rate
    this.nextWitness = this.time + 11 * rate
  }
  configure(mode: Mode, visitors: boolean) {
    const previous = this.mode
    this.mode = mode
    if (previous !== mode && mode !== 'off') {
      this.warning = 0
      if (previous === 'off') this.startSchedule(14)
      else {
        const adjust = (due: number) => retime(due, this.time, previous, mode)
        if (!this.follow)
          this.nextThreat = Math.max(this.grace + 1.1, this.time + 1.1, adjust(this.nextThreat))
        this.nextVisitor = adjust(this.nextVisitor)
        this.nextWitness = adjust(this.nextWitness)
      }
    }
    this.visitors = visitors
    if (mode === 'off' || !this.hostileEnabled) this.visits = new LockerVisits()
    if (!this.hostileEnabled) {
      this.warning = 0
      this.follow = undefined
    }
    if (mode === 'off') {
      this.nav.reset()
      this.list = []
      this.follow = undefined
      this.warning = 0
      return
    }
    let n = 0
    this.list = this.list.filter((e) =>
      e.enemy ? this.hostileEnabled && ++n <= profiles[mode].limit : visitors,
    )
  }
  transfer(space: Space, passage: boolean, mercy = false, link?: Link) {
    const hunter = this.list.find(
      (e) => (!e.test || (e.test === 'live' && e.stairs)) && e.enemy && e.state === 'chase',
    )
    const crossing = !mercy && link && hunter?.stairs?.same(link) ? hunter : undefined
    this.passage = undefined
    this.captured = undefined
    this.follow =
      link?.kind !== 'stairs' &&
      !mercy &&
      passage &&
      hunter &&
      hash(hunter.seed, this.serial, space.storey) % 12 === 0
        ? hunter
        : undefined
    for (const e of this.list) if (e !== crossing) e.forget()
    this.list = crossing ? [crossing] : []
    if (crossing?.stairs) {
      crossing.stairs.cross()
      crossing.lock = 0
      this.passage = crossing.stairs.link
    }
    this.space = space
    this.visits = new LockerVisits()
    this.nav.reset()
    this.nav.space = space
    this.time = 0
    this.grace = mercy ? 30 : 9
    this.startSchedule(mercy ? 33 : 16)
    if (this.follow && !mercy) this.nextThreat = 10
    this.sightings = 0
    this.warning = 0
  }
  private seed() {
    const { seed, level, storey } = this.space
    return hash(seed ^ 0x6e51, level + storey * 41, ++this.serial)
  }
  private schedule(p: Observer) {
    if (this.mode === 'off') return
    const rate = interval[this.mode],
      tune = profiles[this.mode],
      l = this.space.level
    const enemies = this.list.filter((e) => e.enemy).length
    if (
      this.hostileEnabled &&
      this.time > this.grace &&
      this.time >= this.nextThreat - 1.1 &&
      enemies < tune.limit
    ) {
      this.warning = Math.max(0, this.nextThreat - this.time)
      if (this.time >= this.nextThreat) {
        const s = this.seed(),
          rng = random(s)
        const roll = rng()
        const variant = hash(s, l, 0x9bb) % 100
        const k =
          this.follow?.kind ??
          (l === 9
            ? 'dark'
            : l !== 1 &&
                !this.list.some((h) => h.kind === 'dark') &&
                variant < ([4, 5, 6].includes(l) ? 22 : 11)
              ? 'wick'
              : l !== 1 && variant >= ([2, 7, 8].includes(l) ? 78 : 89)
                ? 'bell'
                : roll <
                    (hallAt(this.space.seed, Math.floor(p.x / 12), Math.floor(p.z / 12))?.id !==
                    undefined
                      ? 0.71
                      : [3, 4, 5, 10].includes(l)
                        ? 0.56
                        : 0.32)
                  ? 'listener'
                  : roll > ([6, 8].includes(l) ? 0.65 : 0.89) &&
                      !this.list.some((h) => h.kind === 'wick')
                    ? 'dark'
                    : 'watcher')
        const e = place(this.nav, p, k, this.follow?.seed ?? s)
        this.follow = undefined
        const placed = e && !occupied(e, e, this.list)
        if (placed) this.list.push(e)
        this.nextThreat = this.time + rate * (placed ? 48 * (0.79 + rng() * 0.53) : 6)
        if (placed) return
      }
    } else this.warning = 0
    if (!this.visitors || this.list.length - enemies >= 3) return
    // Independent stream so an unsuccessful search never advances the hunter schedule.
    if (this.time >= this.nextWitness && !this.list.some((e) => e.kind === 'witness')) {
      const id = hash(this.space.seed ^ 0x8eaf, l + 41 * this.space.storey, ++this.sightings)
      const guest = place(this.nav, p, 'witness', id)
      if (guest) this.list.push(guest)
      this.nextWitness = this.time + rate * (guest ? 68 + (id % 42) : 7)
      if (guest) return
    }
    if (this.time < this.nextVisitor) return
    const seed = this.seed()
    const options: Kind[] = ['standing', 'passerby', 'echo']
    if (l !== 9) options.push('drifter')
    if ([0, 2, 7].includes(l)) options.push('crawler')
    if ([2, 7].includes(l)) options.push('sitter', 'sitter')
    const k = options[seed % options.length]
    const e = place(this.nav, p, k, seed, true)
    if (e) {
      const id = [l, this.space.storey, Math.floor(e.x / 12), Math.floor(e.z / 12)].join('/')
      if (k !== 'sitter' || !this.visited.has(id)) {
        if (k === 'sitter') this.visited.add(id)
        this.list.push(e)
      }
    }
    this.nextVisitor = this.time + rate * (e && this.list.includes(e) ? 24 + (seed % 13) : 4)
  }
  private walk(e: Entity, p: Observer, dt: number, speed: number) {
    if (!e.target || speed <= 0) return
    const n = this.nav,
      r = e.form.radius
    e.repath -= dt
    if (e.yielding) {
      const { other, axis, exit, until } = e.yielding
      if (
        e.age > until ||
        !this.list.includes(other) ||
        (other.x - exit.x) * axis.x + (other.z - exit.z) * axis.z > r + other.form.radius
      ) {
        e.yielding = undefined
        e.clearUntil = e.age + 2.1
        e.repath = 0
      }
    }
    if (!e.yielding && e.repath <= 0) {
      e.repath = e.state === 'chase' ? 0.21 : 0.61 + e.rng() * 0.22
      e.path = e.roof
        ? n.route(e, e.target, r, 250, e.roof - 0.12, (a, b) => !ceilingEdge(n, a, b, e))
        : n.route(e, e.target, r, 850, e.form.clearance)
      if (e.roof && !e.path.length && e.state === 'patrol') e.target = undefined
    }
    const q = e.path[0]
    if (!q) return
    const d = distance(e, q)
    const turn = heading(e, q) - e.yaw
    const delta = Math.atan2(Math.sin(turn), Math.cos(turn))
    const rate = (e.kind === 'listener' ? 9 : 5.8) * dt
    e.yaw += Math.min(rate, Math.max(-rate, delta))
    // Pivot before loading the next foot. The Listener advances in pairs of
    // quick strides separated by a short listening pause.
    if (Math.abs(delta) > 1.06 && d > 0.085) return
    // In a bottleneck keep moving until clear before pausing to listen.
    const passing = e.yielding || e.age < e.clearUntil
    const probe = e.kind === 'listener' && e.state !== 'chase' && !passing
    if (passing && e.state === 'patrol') speed *= 1.75
    const motion = probe ? 1 - 0.92 * Math.max(0, Math.cos(e.age * 4.86)) ** 5 : 1
    const step = Math.min(speed * motion * dt, d)
    if (d < 0.005) {
      e.path.shift()
      return
    }
    const next = { x: e.x + ((q.x - e.x) * step) / d, z: e.z + ((q.z - e.z) * step) / d }
    if (
      p.contacts &&
      !e.roof &&
      e.kind !== 'crawler' &&
      e.kind !== 'echo' &&
      approaches(e, next, p, bodyRadius(e))
    ) {
      const y = n.ground(e)
      if (p.contacts.overlaps(y, y + e.form.height)) return
    }
    if (resolveTraffic(n, e, next, this.list)) return
    if (
      (e.roof && !ceilingEdge(n, e, next, e)) ||
      !n.clear(
        e,
        next,
        r,
        0,
        e.roof
          ? e.roof - 0.12
          : e.form.clearance
            ? e.form.clearance + Math.max(0, n.ground(next))
            : 0,
      ) ||
      (!e.roof && n.flooded(next)) ||
      (!e.roof && Math.abs(n.ground(next) - n.ground(e)) > 0.16) ||
      (e.kind === 'dark' && n.light(next) > 0.13)
    ) {
      e.path = []
      e.yielding = undefined
      e.repath = 0.25
      return
    }
    e.stride += step
    e.x = next.x
    e.z = next.z
    if (distance(next, q) < 0.001) e.path.shift()
  }
  private visit(e: Entity, p: Observer, dt: number, d: number) {
    const k = e.kind
    if (d < (e.test ? 2.35 : k === 'passerby' ? 8 : k === 'drifter' ? 3 : k === 'echo' ? 5 : 2.35))
      return false
    if (e.observed) e.seen = true
    if (k === 'witness') {
      if (!e.blocked) {
        const angle = heading(e, p.camera ?? p) - e.yaw
        const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
        e.gaze += (Math.max(-1.28, Math.min(1.28, turn)) - e.gaze) * -Math.expm1(-dt * 5)
      }
      if (e.seen && e.still > 0.75) return false
      const near = e.test ? 3 : 5.5
      if (d <= near) return false
      e.alpha = Math.min(1, (d - near) / 1.7)
    }
    if (k === 'sitter' && e.seen && !e.observed && e.still > 0.7) return false
    if (k === 'standing' && e.seen && !e.observed) {
      const q = point(e, e.yaw, 1.38)
      if (
        !this.nav.clear(e, q, e.form.radius, 0, e.form.clearance) ||
        e.rng() < 0.29 ||
        distance(q, p) <= d ||
        sees(this.nav, p, { ...q, form: e.form }, k)
      )
        return false
      e.x = q.x
      e.z = q.z
      e.seen = false
    }
    if (k === 'crawler' && e.target && this.nav.tile(e) !== this.nav.tile(e.target))
      e.life = Math.min(e.life, e.age + 1.35)
    if (k === 'drifter') e.alpha = Math.min(1, (d - 3) / 4)
    if (e.target) {
      this.walk(e, p, dt, k === 'passerby' ? 0.81 : k === 'crawler' ? 0.54 : 0.31)
      if (distance(e, e.target) < 0.1) {
        if (!e.observed) return false
        if (k === 'passerby' && this.nav.clear(e, point(e, e.yaw, 1.5), radius(k)))
          e.aim(point(e, e.yaw, 1.5))
        else e.life = Math.min(e.life, e.age + 1.4)
      }
    }
    if (e.age > e.life - 1.35) {
      e.set('fade')
      e.alpha = Math.min(e.alpha, (e.life - e.age) / 1.35)
    }
    return e.age < e.life && distance(p, e) > 1.8
  }
  private onSteps(e: Entity, p: Observer, dt: number, d: number) {
    const l = this.passage
    const speed = profiles[this.mode as keyof typeof profiles].speed
    const blind = e.kind === 'listener'
    const pace = (blind ? 2.58 : 2.14) * speed
    if (!e.stairs) {
      const entry = l && approachStairs(this.nav, e, p, l)
      if (!entry || (blind && e.quiet > 1.28 && !p.step)) return
      if (distance(e, entry.start) > 0.005) {
        e.aim(entry.start)
        if (e.state !== 'chase') e.set('chase')
        if (e.path.length && distance(e.path[e.path.length - 1], entry.start) > 0.55) e.repath = 0
        if (!blind && e.observed) {
          e.frozen = true
          return false
        }
        e.frozen = false
        this.walk(e, p, dt, pace)
        return false
      }
      e.stairs = entry.chase
      e.set('chase')
      e.path = []
      e.yielding = undefined
    }
    const steps = e.stairs
    const close = along(steps.link, p)
    const remote = steps.position * steps.link.side < 0
    // At the plane the navigation gate is closed to all other actors.
    // Use the open portal for vision, but never catch through the seam.
    if (
      remote &&
      !blind &&
      Math.abs(p.x - steps.link.x) < 1.1 &&
      Math.abs(e.x - steps.link.x) < 0.7
    ) {
      const cam = p.camera ?? p
      e.observed = Math.cos(heading(cam, e) - p.yaw) > Math.cos(p.half + 0.11)
    }
    e.frozen = !blind && e.observed
    const hears = (p.step || p.click) && !p.hidden && (!p.crouch || d < 1.6)
    e.quiet = hears ? 0 : e.quiet + dt
    const touch =
      !remote &&
      !e.frozen &&
      !p.hidden &&
      !e.blocked &&
      d < 0.96 &&
      (close === undefined || Math.abs(close - steps.position) < 1.2) &&
      (!blind || e.quiet < 0.7)
    e.lock = touch ? e.lock + dt : 0
    if (e.lock > (blind ? 0.58 : 0.54) && e.age > 2 && this.time >= this.grace) return true
    if (e.frozen || (blind && e.quiet > 1.28 && e.quiet < 3.2)) return false
    if (steps.advance(e, p, dt, pace)) {
      e.stairs = undefined
      e.forget()
      if (!p.hidden && (blind ? hears : !e.blocked)) {
        e.set('chase')
        e.aim(p)
        e.quiet = 0
      }
    }
    return false
  }
  private hunt(e: Entity, p: Observer, dt: number, d: number) {
    const tune = profiles[this.mode as keyof typeof profiles]
    const n = this.nav,
      k = e.kind
    e.quiet += dt
    e.frozen = k === 'watcher' && e.observed
    if (e.frozen) {
      if (e.state === 'chase') {
        e.escape = n.escape(p, e) ?? stairEscape(n, e, p, this.passage)
        if (!e.escape) e.set('lost')
      }
      e.lock = 0
      return false
    }
    const beamPitch = Math.atan2(
      Math.max(1.11, Math.min(e.form.height * 0.86, p.eye + Math.tan(p.pitch) * d - n.ground(e))) +
        n.ground(e) -
        p.eye,
      d,
    )
    const beam =
      Math.cos(heading(p.camera ?? p, e) - p.yaw) * Math.cos(p.pitch) * Math.cos(beamPitch) +
      Math.sin(p.pitch) * Math.sin(beamPitch)
    const lit = p.torch && !e.blocked && d < 13 && beam > 0.88
    const darkness = k === 'dark'
    const scared = darkness && (lit || n.light(e) > 0.12)
    const blind = k === 'listener'
    const noise = p.click
      ? 15
      : p.step
        ? p.crouch
          ? 1.45
          : p.sprint
            ? 36
            : [1, 3, 4, 5, 6].includes(this.space.level)
              ? 18
              : 11
        : 0
    // The Wick homes on a visible lamp. The Bell reacts to motion, even if
    // the movement is quiet. Neither gets to track the player through walls.
    const wick = k === 'wick',
      bell = k === 'bell'
    const triggered =
      !p.hidden && !e.blocked && (wick ? p.torch && d < 23 : bell && (p.moving ?? p.step) && d < 19)
    const heard = !wick && !bell && d < noise * tune.ear * (e.blocked ? 0.54 : 1)
    const seen =
      wick || bell ? triggered : !blind && !p.hidden && !e.blocked && d < (darkness ? 20 : 17)
    if (scared) {
      if (e.state !== 'retreat' || !e.target || distance(e, e.target) < 0.4) {
        e.set('retreat')
        e.aim(point(e, heading(p, e), 3.5))
      }
      e.quiet = 100
    } else if (e.state === 'retreat' && e.wait < 1.17) {
      // Commit to a retreat long enough for the player to get clear.
    } else if (heard || seen) {
      // A fresh sound can redirect a chase without changing its state.
      if (blind && e.target && distance(e.target, p) > 0.45) {
        e.yielding = undefined
        e.repath = 0
      }
      e.aim(p)
      e.quiet = 0
      e.set(
        d < (wick ? 17 : bell ? 14 : blind && p.sprint ? 15 : 10)
          ? 'chase'
          : seen
            ? 'stalk'
            : 'investigate',
      )
    } else if (e.state === 'retreat' && e.wait > 2.4) e.forget()
    else if (
      ['chase', 'stalk', 'investigate'].includes(e.state) &&
      e.quiet > (wick || bell ? 0.54 : blind ? (p.crouch ? 0.48 : 1.28) : 2.9)
    ) {
      e.target = undefined
      e.path = []
      e.set('lost')
    } else if (e.state === 'lost' && e.wait > 2.4) e.forget()
    else if (e.state === 'idle' && e.wait > 1.2) e.set('patrol')
    if (e.state === 'patrol' && (!e.target || distance(e, e.target) < 0.6 || e.wait > 13)) {
      e.aim(point(e, e.rng() * 6.283, 4 + e.rng() * 6))
      e.wait = 0
      e.repath = 0
    }
    if (e.state === 'chase') {
      e.escape = n.escape(p, e) ?? stairEscape(n, e, p, this.passage)
      if (!e.escape || (p.hidden && !heard && e.quiet > 0.45)) {
        e.set('retreat')
        e.aim(point(e, heading(p, e), 4))
        e.quiet = 100
      }
    }
    const speed = {
      idle: 0,
      patrol: 1.02,
      investigate: 1.85,
      stalk: 1.62,
      chase: wick ? 4.08 : bell ? 3.84 : blind ? 3.11 : darkness ? 3.28 : 2.58,
      lost: 0,
      retreat: 1.9,
      walk: 0,
      sit: 0,
      drift: 0,
      fade: 0,
    }[e.state]
    const pool = blind && this.space.level === 1
    if (pool && poolMovement(n, e, this.list, dt, tune.speed, d)) {
      e.lock = 0
      return false
    }
    if (
      blind &&
      !pool &&
      !e.climb &&
      !e.yielding &&
      e.age >= e.nextClimb &&
      (e.state === 'idle' || e.state === 'patrol' || e.state === 'lost')
    ) {
      e.climb = planClimb(n, e, this.list)
      e.nextClimb = e.age + (e.climb ? 23 + (e.seed % 16) : 1.65)
    }
    if (e.climb) {
      advanceClimb(
        e,
        dt,
        tune.speed * (e.climb.reverse || heard ? 2.36 : 1.39),
        heard || e.state === 'chase' || e.state === 'investigate',
      )
      e.lock = 0
      return false
    }
    if (d > 0.72 || e.state !== 'chase')
      this.walk(e, p, dt, speed * tune.speed * (this.space.level === 1 && !e.roof ? 0.42 : 1))
    const vulnerable =
      (!p.hidden || (blind && e.quiet < 0.53)) &&
      !(blind && p.crouch && !p.step && !p.click && e.quiet > 0.145)
    const touch =
      e.state === 'chase' &&
      ((!wick && !bell) || triggered) &&
      !e.roof &&
      !n.flooded(p) &&
      d < 0.96 &&
      !scared &&
      !e.blocked &&
      n.clear(p, e, 0.05) &&
      vulnerable &&
      (!blind || e.quiet < 0.7)
    e.lock = touch ? e.lock + dt : 0
    return e.lock > (blind ? 0.58 : 0.54) && e.age > 2 && this.time >= this.grace
  }
  update(p: Observer, dt: number, allowSpawns = true, available = true) {
    if (this.mode === 'off') return
    // Keep the captor available for the same frame's refuge calculation.
    // A resumed simulation consumes the capture once, even without a transfer.
    if (this.captured) {
      this.list = this.list.filter((actor) => actor !== this.captured)
      this.captured = undefined
    }
    this.nav.sync()
    this.time += dt
    // Keep navigation and deliberate developer tests live without queuing a
    // minute of missed spawns for the first frame after quiet time.
    if (allowSpawns && available && !this.list.length) this.schedule(p)
    else if (!allowSpawns || !available) {
      this.nextThreat += dt
      this.nextVisitor += dt
      this.nextWitness += dt
    }
    if (this.list.length || !available) this.warning = 0
    this.visits.update(
      this.nav,
      this.list,
      allowSpawns && p.hidden && this.time >= this.grace && this.hostileEnabled
        ? p.locker
        : undefined,
      dt,
    )
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i]
      if (e.kind === 'listener' && this.space.level === 1 && !e.age && !e.climb && !e.roof)
        attach(this.nav, e)
      if (!e.stairs && !e.roof && !e.climb && this.nav.flooded(e) && !e.test) {
        this.list.splice(i, 1)
        continue
      }
      if (this.list.length > 1) separate(this.nav, e, this.list)
      const focus = e.climb ? surfacePoint(e, 0, e.form.height * 0.45) : e
      const d = distance(focus, p)
      e.age += dt
      e.wait += dt
      if (e.ventLook && this.visits.active?.actor !== e)
        e.ventLook = Math.max(0, e.ventLook - dt * 2.4)
      e.blocked = !this.nav.sight(
        focus,
        p,
        e.roof
          ? Math.min(e.roof - e.form.height * 0.5, Math.max(1.3, p.eye))
          : e.kind === 'listener'
            ? 0.46
            : p.crouch
              ? 0.87
              : 1.39,
      )
      e.observed = e.climb
        ? sees(this.nav, p, { ...focus, form: { ...e.form, height: e.climb.height } }, e.kind)
        : sees(this.nav, p, e, e.kind)
      e.still = e.observed ? 0 : e.still + dt
      if (e.test === 'hold') {
        if (!this.nav.tile(e) || d >= 30) this.list.splice(i, 1)
        continue
      }
      if (
        !this.nav.tile(e) ||
        d > (hallAt(this.space.seed, Math.floor(p.x / 12), Math.floor(p.z / 12)) ? 52 : 36) ||
        (e.age > e.life && !e.observed) ||
        // A distant idle actor must not reserve the encounter for its entire life.
        (!e.test &&
          e.still > 8 &&
          e.age > 16 &&
          d > 10 &&
          e.state !== 'chase' &&
          !e.stairs &&
          !e.climb) ||
        (!e.enemy && !this.visit(e, p, dt, d))
      ) {
        this.list.splice(i, 1)
        continue
      }
      if (!e.enemy || e.age < e.lockerGrace) continue
      if (this.visits.active?.actor === e) {
        const state = this.visits.advance(e, dt, (speed) => this.walk(e, p, dt, speed))
        if (state === 'vanish') this.list.splice(i, 1)
        continue
      }
      if (e.stairs && !e.stairs.same(this.passage)) {
        this.list.splice(i, 1)
        continue
      }
      const steps =
        this.passage?.kind === 'stairs' || e.stairs ? this.onSteps(e, p, dt, d) : undefined
      if (steps ?? this.hunt(e, p, dt, d)) {
        this.captured = e
        return e
      }
    }
  }
}
