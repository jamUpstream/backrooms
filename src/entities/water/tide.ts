import { RADIUS } from '../../player/player'
import type { Mode, State } from '../encounters'
import { hash } from '../../gen/types'
import { shallowDrain, inside, roof, type Waters, type Well } from '../../water/volumes'

export const species = ['drift', 'lurker', 'undertow', 'swimmer'] as const
export type Species = (typeof species)[number]
export type Diver = {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  moving: boolean
  torch: boolean
  swimming: boolean
}
export type XYZ = { x: number; y: number; z: number }
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
export class Aquatic {
  x: number
  y: number
  z: number
  scale: number
  yaw = 0
  age = 0
  wait = 0
  lock = 0
  quiet = 0
  escape = 0
  seen = false
  grip?: XYZ
  state: State = 'idle'
  get enemy() {
    return this.kind === 'swimmer' || this.kind === 'undertow'
  }
  constructor(
    public kind: Species,
    public home: Well,
    public preview = false,
  ) {
    const w = home
    this.scale = 0.78 + (hash(w.code, 17, species.indexOf(kind)) % 22) / 100
    this.x = w.x + (kind === 'undertow' ? 2.8 : kind === 'swimmer' ? -2.7 : 2.5)
    this.z = w.z + (kind === 'drift' ? 2.7 : 0)
    this.y = kind === 'undertow' ? -w.depth + 0.055 : kind === 'lurker' ? -w.depth + 1.05 : -0.72
  }
}
export function candidate(w: Well) {
  const e = new Aquatic(
    species[(w.code >>> 12) % 4] === 'lurker' && w.depth < 6
      ? 'drift'
      : species[(w.code >>> 12) % 4],
    w,
  )
  if (e.kind === 'undertow' && shallowDrain(w)) {
    e.z = w.z - 5.26
    e.y = -0.46
  }
  return e
}
export function legal(e: Aquatic, p: Diver, mercy: boolean) {
  const dx = e.x - p.x,
    dz = e.z - p.z,
    d = Math.hypot(dx, dz)
  return (
    d >= (e.enemy ? 25 : 10) &&
    (!e.enemy || !mercy) &&
    -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz < -0.08 * d
  )
}
export const toward = (p: Diver, e: XYZ) => {
  const x = e.x - p.x,
    y = e.y - p.y,
    z = e.z - p.z
  return (
    ((-Math.sin(p.yaw) * x - Math.cos(p.yaw) * z) * Math.cos(p.pitch) + Math.sin(p.pitch) * y) /
    Math.max(0.01, Math.hypot(x, y, z))
  )
}
export class Tide {
  list: Aquatic[] = []
  pull = { x: 0, z: 0 }
  next = 0
  private mode: Mode = 'off'
  get chasing() {
    return this.list.some((e) => e.enemy && !e.preview && e.state === 'chase')
  }
  preview(kind: Species, w: Well) {
    this.list = [new Aquatic(kind, w, true)]
  }
  tick(
    dt: number,
    water: Waters,
    p: Diver,
    mode: Mode,
    mercy: boolean,
    hostile: boolean,
    warning: (k: Species) => void,
    allowSpawns = true,
  ) {
    this.pull = { x: 0, z: 0 }
    if (mode === 'off') {
      this.mode = mode
      this.list = []
      return
    }
    if (this.mode !== mode) this.next = 0
    this.mode = mode
    if (allowSpawns) this.next -= dt
    if (allowSpawns && this.next <= 0 && !this.list.length) {
      this.next = mode === 'rare' ? 9 : mode === 'normal' ? 3 : 1
      let nearest: Aquatic | undefined
      let range = 45
      const i = Math.floor(p.x / 12),
        j = Math.floor(p.z / 12)
      for (let a = -3; a <= 3; a++)
        for (let b = -3; b <= 3; b++) {
          const w = water.at((i + a) * 12 + 6, (j + b) * 12 + 6)
          if (!w) continue
          const e = candidate(w)
          if (
            legal(e, p, mercy) &&
            (!e.enemy || hostile) &&
            Math.hypot(e.x - p.x, e.z - p.z) < range
          ) {
            nearest = e
            range = Math.hypot(e.x - p.x, e.z - p.z)
          }
        }
      if (nearest) {
        this.list.push(nearest)
        this.next = mode === 'rare' ? 45 : mode === 'normal' ? 26 : 15
      }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i],
        w = e.home,
        dx = p.x - e.x,
        dz = p.z - e.z,
        d = Math.hypot(dx, dz),
        distance = Math.hypot(d, p.y - e.y)
      e.age += dt
      if (
        d > 51 ||
        (!e.preview && e.age > 18 && d > 14 && e.state !== 'chase') ||
        (e.enemy && !e.preview && (mercy || !hostile))
      ) {
        this.list.splice(i, 1)
        continue
      }
      const t = e.age,
        near = inside(w, p.x, p.z) < 4.8
      if (e.kind === 'drift') {
        if (d < 8.25 && !e.preview) {
          this.list.splice(i, 1)
          continue
        }
        if (d < 11 && p.moving) e.state = 'retreat'
        e.y =
          e.state === 'retreat'
            ? Math.max(-w.depth + 0.57, e.y - dt * 0.85)
            : -0.65 + 0.17 * Math.sin(t * 0.84)
        e.x = w.x + 2.62 + 0.61 * Math.sin(t * 0.3)
      } else if (e.kind === 'lurker') {
        if (d < 10 || e.preview) e.wait += dt
        e.z = w.z + 1.77 * Math.sin(0.32 * e.wait - 1.57)
        e.x = w.x + 2.65
        e.y = -w.depth + 1.03 + 0.14 * Math.sin(t)
        if (e.wait > 10 && !e.preview) this.list.splice(i, 1)
      } else if (e.kind === 'undertow') {
        e.grip = undefined
        if (e.preview) continue
        const shallow = e.y > -0.5
        const clear =
          (shallow
            ? inside(w, p.x, p.z) < 5.94 && water.sample(p.x, p.z).depth > 0.16
            : near && !roof(w, p.x, p.z, 0.12) && p.swimming) && distance < 3.32
        if (!clear || e.escape > 0) {
          e.state = 'idle'
          e.escape -= dt
          e.wait = e.lock = 0
          continue
        }
        if (!e.wait) warning(e.kind)
        e.wait += dt
        e.state = 'investigate'
        if (e.wait < 1.85) continue
        e.state = 'chase'
        e.grip = { x: dx, y: Math.max(0.11, p.y - e.y - 0.56), z: dz }
        const force = 0.67 / Math.max(0.3, d)
        this.pull = { x: -dx * force, z: -dz * force }
        if (distance > 3 || e.wait > 7) {
          e.escape = 14
          e.grip = undefined
          this.pull = { x: 0, z: 0 }
          continue
        }
        e.lock = (shallow ? d : distance) < 1.54 ? e.lock + dt : 0
        if (e.lock > 3.4) return e
      } else {
        if (e.preview) {
          e.yaw = 0.48 * Math.sin(t * 0.65)
          continue
        }
        const beam = p.torch && toward(p, e) > 0.89
        e.quiet = p.moving ? 0 : e.quiet + dt
        const lost =
          !p.swimming ||
          !near ||
          e.quiet > 1.26 ||
          (roof(w, p.x, p.z, 0.35) && p.y < -w.depth + 2.48)
        if (beam || lost) {
          e.state = beam ? 'retreat' : 'lost'
          e.wait = e.lock = 0
        } else if (p.moving || e.wait) {
          if (!e.wait) warning(e.kind)
          e.wait += dt
          e.state = e.wait > 0.98 ? 'chase' : 'investigate'
        }
        // Follow the last splash up the steps, then flop back instead of hunting on dry land.
        const ramp = Math.abs(e.x - w.x) < 1.4 && e.z > w.z + 3.15
        const stranded = ramp && e.z > w.z + 4.44
        const hunting = e.state === 'chase',
          speed = (ramp ? 0.41 : hunting ? 3.15 : beam ? 1.37 : 0.38) * dt
        const tx = beam ? -dx : hunting ? dx : ramp ? 0 : w.x - 2.7 - e.x,
          tz = beam ? -dz : hunting ? dz : w.z - e.z
        const ty = (hunting ? p.y - 0.26 : -0.74) - e.y,
          v = speed / Math.max(speed, 0.01, Math.hypot(tx, tz, ty))
        e.yaw = Math.atan2(tx, tz)
        // Leave room for the head extending ahead of the swimmer's root.
        const advance = hunting
          ? Math.min(v, Math.max(0, d - 0.87 * e.scale - RADIUS) / Math.max(d, 0.01))
          : v
        const u = clamp(e.x + tx * advance, w.x - 3.55, w.x + 3.55),
          b = clamp(e.z + tz * advance, w.z - 3.55, w.z + (Math.abs(u - w.x) < 1.36 ? 4.71 : 3.55))
        const bed = water.sample(u, b, e.y, 1.05)
        if (bed.ceiling === Infinity && (e.y > bed.floor + 0.46 || ramp)) {
          e.x = u
          e.z = b
        }
        e.y = clamp(
          e.y + ty * v,
          water.sample(e.x, e.z, e.y, 1.04).floor + 0.46,
          stranded ? 0.42 : -0.36,
        )
        if (stranded) e.y += Math.abs(Math.sin(e.age * 6)) * 0.048
        e.lock = hunting && distance < 1.16 ? e.lock + dt : 0
        if (e.lock > 0.84) return e
      }
    }
  }
}
