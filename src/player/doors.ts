import { intersects } from '../ai/navigation'
import { hash, type Box, type Rect } from '../gen/types'
import type { Deltas } from '../save/deltas'
import { RADIUS, type Point } from './player'

export type DoorCue = 'open' | 'close' | 'knock' | 'latch' | 'push'
export type DoorSound = (cue: DoorCue, at: Point, pivot: Point) => void
type Actor = Point & {
  kind: string
  species?: string
  state: string
  enemy: boolean
  form: { radius: number }
}
type Eye = Point & { yaw: number; pitch: number }
const smooth = (x: number) => x * x * (3 - 2 * x)

function distanceTo(p: Point, b: Rect) {
  const dx = p.x - b.x,
    dz = p.z - b.z
  const c = Math.cos(b.a),
    s = Math.sin(b.a)
  return Math.hypot(
    Math.max(0, Math.abs(dx * c - dz * s) - b.w / 2),
    Math.max(0, Math.abs(dx * s + dz * c) - b.d / 2),
  )
}

// The passage pair has one owner. Its slab is authored open along Z,
// while the wall-mounted leaf is authored closed. All three kinds use
// one phase from fully closed (0) to fully open (1).
export class TimberDoor {
  readonly pivot: Point
  readonly closed: Rect
  readonly kind
  readonly id: string
  private readonly rest: Rect
  private readonly sweep: number
  private readonly start: number
  private readonly haunted: boolean
  private knockIn = 0
  private cooldown = 0
  private pushIn = 0
  private speed = 1.22
  private phase: number
  private target: number
  blocked = false

  constructor(
    readonly slab: Box,
    seed: number,
    private changes: Deltas,
    private chunk: string,
    private apply: (pivot: Point, angle: number) => void,
  ) {
    const { dx, dz, kind, sweep } = slab.timber!
    this.kind = kind
    this.sweep = sweep
    this.start = kind === 'false' ? 0 : 1
    const x = slab.x + dx,
      z = slab.z + dz
    this.pivot = { x, z }
    this.id = 'wood:' + Math.round(1000 * x) + ':' + Math.round(1000 * z)
    this.haunted = hash(seed ^ 0x7283, Math.round(x * 100), Math.round(z * 100)) % 4 === 0
    if (kind === 'passage') {
      const width = slab.d
      slab.d = slab.w
      slab.w = width
      slab.a = -Math.PI / 2
    }
    const { w, d, a } = slab
    this.rest = { x: slab.x, z: slab.z, w, d, a }
    this.closed = this.pose(0)
    this.phase = this.target = kind === 'room' ? 1 : 0
    const value = changes.chunks.get(chunk)?.get(this.id)?.v[0]
    if (value !== undefined) {
      if (value === 0 || value === 1) this.phase = this.target = value
      else if (value >= 2 && value <= 3) {
        this.phase = value - 2
        this.target = 1
      } else if (value >= 4 && value <= 5 && kind === 'room') {
        this.phase = value - 4
        this.speed = 0.43
        this.target = 1
      } else if (value <= -1 && value >= -2) {
        this.phase = -1 - value
        this.target = 0
      }
    }
    this.sync()
  }

  private angle(t: number) {
    return (smooth(t) - this.start) * this.sweep
  }
  private pose(t: number): Rect {
    const angle = this.angle(t),
      c = Math.cos(angle),
      s = Math.sin(angle)
    const { x, z } = this.pivot,
      r = this.rest,
      u = r.x - x,
      v = r.z - z
    return { x: x + c * u + s * v, z: z - s * u + c * v, w: r.w, d: r.d, a: r.a + angle }
  }
  private sync() {
    Object.assign(this.slab, this.pose(this.phase))
    this.apply(this.pivot, this.angle(this.phase))
  }
  private save() {
    const value =
      this.phase === this.target
        ? this.phase
        : this.target
          ? (this.speed < 1 ? 4 : 2) + this.phase
          : -1 - this.phase
    this.changes.put(this.chunk, this.id, [value])
  }
  get open() {
    return this.phase === 1
  }
  get moving() {
    return this.target !== this.phase
  }
  get hint() {
    const action = this.target ? 'Close' : 'Open'
    return this.blocked
      ? 'Step clear / Space to reverse'
      : this.moving
        ? 'Space / Reverse door'
        : 'Space / ' + action + ' door'
  }

  // Keep the threshold selectable after the handle swings out of reach.
  focus(p: Eye, walls: readonly Rect[]) {
    const b = this.closed
    if (Math.abs(p.pitch) > 1.36 || Math.hypot(p.x - b.x, p.z - b.z) > 2.55) return Infinity
    if (this.kind === 'false' && (p.x - b.x) * Math.sin(b.a) + (p.z - b.z) * Math.cos(b.a) < -0.025)
      return Infinity
    let score = Infinity
    for (const panel of [this.slab, b]) {
      const dx = panel.x - p.x,
        dz = panel.z - p.z,
        dist = Math.hypot(dx, dz)
      const facing = -(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw))
      const side = Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw))
      if (dist > 2.04 || facing < 0.42 * dist || side > 0.68 + 0.12 * dist) continue
      if (
        walls.some(
          (w) =>
            w !== this.slab &&
            !w.gate &&
            !w.liftDoor &&
            (w.h ?? 3) > 0.85 &&
            intersects(p, panel, w, 0),
        )
      )
        continue
      score = Math.min(score, dist + side * 1.5)
    }
    return score
  }

  toggle(play: DoorSound) {
    this.target = 1 - this.target
    this.speed = 1.22
    this.blocked = false
    this.pushIn = this.knockIn = 0
    this.cooldown = 3.2
    this.save()
    play(this.target ? 'open' : 'close', this.slab, this.pivot)
  }

  // Listener knocks, Heavy warns then pushes slowly. Never open a travel
  // portal for an entity or turn a false door into a traversable gap.
  private investigate(
    dt: number,
    actors: readonly Actor[],
    play: DoorSound,
    walls: readonly Rect[],
  ) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    if (this.kind !== 'room' || this.phase !== 0 || this.moving || this.cooldown > 0) return
    const visitor = actors.find(
      (e) =>
        e.enemy &&
        (e.species === 'heavy' || e.kind === 'listener') &&
        (e.state === 'chase' || e.state === 'investigate') &&
        distanceTo(e, this.slab) < 1.05 + e.form.radius &&
        !walls.some((w) => w !== this.slab && (w.h ?? 3) > 0.85 && intersects(e, this.slab, w, 0)),
    )
    if (!visitor) {
      this.pushIn = 0
      return
    }
    if (visitor.kind === 'listener') this.pushIn = 0
    if (this.pushIn === 0) {
      play('knock', this.slab, this.pivot)
      if (visitor.kind === 'listener') {
        this.cooldown = 10
        return
      }
      this.pushIn = 1.25
    }
    this.pushIn = Math.max(0, this.pushIn - dt)
    if (!this.pushIn) {
      this.target = 1
      this.speed = 0.43
      this.save()
      this.cooldown = 12
      play('push', this.slab, this.pivot)
    }
  }

  tick(
    dt: number,
    p: Point,
    actors: readonly Actor[],
    play: DoorSound,
    allowVisitors: boolean,
    walls: readonly Rect[] = [],
  ) {
    if (allowVisitors) this.investigate(dt, actors, play, walls)
    else this.pushIn = 0
    if (this.knockIn > 0 && (this.knockIn -= dt) <= 0) play('knock', this.closed, this.pivot)
    if (!this.moving) return
    // Subdivide the swing so even a slow frame cannot sweep through a
    // player. Permit reversing away from an existing contact.
    this.blocked = false
    // Keep the travel gate open until both feet are clear of the seam.
    if (
      this.kind === 'passage' &&
      !this.target &&
      Math.abs(p.x - this.closed.x) < 0.96 &&
      Math.abs(p.z - (this.pivot.z - 0.302)) < 0.58
    ) {
      this.blocked = true
      return
    }
    const end = this.target
      ? Math.min(1, this.phase + dt * this.speed)
      : Math.max(0, this.phase - dt * this.speed)
    const from = this.phase
    while (this.phase !== end) {
      const t = this.target ? Math.min(end, this.phase + 0.012) : Math.max(end, this.phase - 0.012)
      const next = this.pose(t)
      const blocks = (q: Point, r: number) => {
        const after = distanceTo(q, next)
        return after < r && after < distanceTo(q, this.slab) - 1e-7
      }
      if (
        blocks(p, RADIUS + 0.008) ||
        actors.some((e) => e.enemy && blocks(e, Math.min(0.65, e.form.radius)))
      ) {
        this.blocked = true
        break
      }
      this.phase = t
      Object.assign(this.slab, next)
    }
    if (this.phase === from) return
    this.apply(this.pivot, this.angle(this.phase))
    this.save()
    if (!this.moving) {
      if (!this.open) play('latch', this.slab, this.pivot)
      else if (this.kind === 'false' && this.haunted) this.knockIn = 1.38
    }
  }
}

export function focusDoor(doors: readonly TimberDoor[], p: Eye, walls: readonly Rect[]) {
  let best: TimberDoor | undefined,
    score = Infinity
  for (const door of doors) {
    const d = door.focus(p, walls)
    if (d < score) {
      score = d
      best = door
    }
  }
  return best
}
