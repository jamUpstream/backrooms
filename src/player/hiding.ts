import { bays, lockerBay, twoRows, ventHeight } from '../props/lockers/placement'
import type { Rect } from '../gen/types'
import { resolve, type Player, type Point } from './player'

type Pose = Point & { y: number; yaw: number; pitch: number; roll: number }
type Spot = {
  kind: 'desk' | 'locker'
  inside: Point
  pivot: Point
  wait: Point
  face: number
  rest: number
  sign: number
}
type Swing = (x: number, z: number, angle: number) => void
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function entrance(p: Point & { yaw: number; pitch?: number }, solids: Rect[]) {
  let best: Spot | undefined,
    score = Infinity
  for (const b of solids) {
    if (!b.shelter) continue
    const c = Math.cos(b.a),
      s = Math.sin(b.a)
    const world = (u: number, v: number) => ({ x: b.x + c * u + s * v, z: b.z - s * u + c * v })
    const u = (p.x - b.x) * c - (p.z - b.z) * s,
      v = (p.z - b.z) * c + (p.x - b.x) * s
    const door = b.shelter === 'locker'
    const sign = Math.sign(door ? u : v)
    const gap = door ? Math.abs(u) - b.w / 2 : Math.abs(v) - b.d / 2
    if (door && ((sign < 0 && !twoRows(b)) || Math.abs(v) > b.d / 2 || gap > 1.2)) continue
    if (gap < 0.14 || gap > 1.42 || (!door && b.deskFront && sign !== b.deskFront)) continue
    const side = door ? v : u
    if (Math.abs(side) > (door ? b.d : b.w) / 2 + 0.09) continue
    const face = b.a + (door ? (-sign * Math.PI) / 2 : sign > 0 ? Math.PI : 0)
    const facing = -Math.cos(face - p.yaw)
    if (door ? facing * Math.cos(p.pitch ?? 0) < 0.7 : gap > 0.64 && facing < 0.12) continue
    // Intersect the look direction with the front, in bank-local coordinates.
    // Near the sides a short sideways step is enough to reach the next handle.
    const aim = door && facing > 0.25 ? v - (gap * Math.cos(p.yaw - b.a)) / facing : v
    const count = bays(b),
      pitch = b.d / count
    const bay = lockerBay(
      b,
      Math.min(count - 1, Math.max(0, Math.floor((aim + b.d / 2) / pitch))),
      sign,
    )
    const limit = b.w / 2 - (b.deskFront ? 0.56 : 0.34)
    const at = door ? bay.center : Math.max(-limit, Math.min(limit, u))
    if (
      Math.abs(side - at) > (door ? 0.82 : 0.48) ||
      (door && (Math.abs(aim - at) > pitch / 2 + 0.025 || Math.hypot(gap, side - at) > 1.201))
    )
      continue
    const inside = door
      ? world(b.bank ? sign * (b.w / 2 - 0.268) : sign * 0.117, at)
      : world(at, sign * Math.max(0, b.d / 2 - 0.58))
    const wait = door
      ? world(sign * (b.w / 2 + pitch + 0.2), at)
      : world(at, sign * (b.d / 2 + 0.31))
    const cost = gap + Math.abs(at - side) * 0.32 - 0.23 * facing
    if (cost >= score) continue
    // Check the whole sweep including the step back to clear the opening leaf.
    let blocked = false
    for (const a of [p, inside]) {
      for (let j = 0; j <= 10; j++) {
        const q = { x: mix(a.x, wait.x, j / 10), z: mix(a.z, wait.z, j / 10) }
        if (solids.some((o) => o !== b && resolve(q, o, 0.2))) {
          blocked = true
          break
        }
      }
    }
    if (!blocked && door) {
      // An obstruction beside the player can be in the leaf's arc even when
      // the centre of the opening is clear.
      for (let j = 0; j <= 10 && !blocked; j++) {
        const a = (j * Math.PI) / 20
        for (let k = 1; k <= 6; k++) {
          const reach = (bay.width * k) / 6
          const q = world(bay.hingeX + sign * Math.sin(a) * reach, bay.hingeZ + Math.cos(a) * reach)
          if (solids.some((o) => o !== b && resolve(q, o, 0.08))) {
            blocked = true
            break
          }
        }
      }
    }
    if (blocked) continue
    score = cost
    best = {
      kind: b.shelter,
      sign,
      rest: bay.ajar,
      inside,
      wait,
      face,
      pivot: world(bay.hingeX, bay.hingeZ),
    }
  }
  return best
}

export class Hiding {
  private session?: { spot: Spot; origin: Pose; progress: number; leaving: boolean; hold: boolean }
  get origin() {
    return this.session?.origin ?? null
  }
  get shifting() {
    return !!this.session && (this.session.progress < 1 || this.session.leaving)
  }
  restore(origin: Pose, solids: Rect[], swing: Swing) {
    const spot = entrance(origin, solids)
    if (!spot) return false
    this.session = { spot, origin, progress: 1, leaving: false, hold: false }
    if (spot.kind === 'locker') swing(spot.pivot.x, spot.pivot.z, -spot.rest)
    return true
  }
  get locker() {
    return this.session?.spot.kind === 'locker' &&
      this.session.progress === 1 &&
      !this.session.leaving
      ? this.session.spot
      : undefined
  }
  forceExit() {
    if (this.session) this.session.leaving = true
  }
  get active() {
    return !!this.session
  }
  get hidden() {
    return (this.session?.progress ?? 0) > 0.69
  }
  reset(swing: Swing) {
    const pivot = this.session?.spot.pivot
    if (pivot && this.session?.spot.kind === 'locker') swing(pivot.x, pivot.z, 0)
    this.session = undefined
  }
  update(
    p: Player,
    pose: Pose,
    solids: Rect[],
    dt: number,
    tap: boolean,
    crouch: boolean,
    swing: Swing,
    sound: (opening: boolean, metal: boolean) => void,
  ) {
    if (!this.session) {
      const spot = entrance(p, solids)
      if (!spot) return ''
      const hold =
        crouch && !p.running && !['KeyW', 'KeyS', 'KeyA', 'KeyD'].some((k) => p.keys.has(k))
      if (!tap && !hold)
        return spot.kind === 'locker' ? 'Space  /  Enter locker' : 'Space  /  Hide under table'
      this.session = {
        spot,
        origin: { ...pose, x: p.x, z: p.z },
        progress: 0,
        leaving: false,
        hold: !tap,
      }
      p.torch = false
      sound(true, spot.kind === 'locker')
    } else if (!this.session.leaving && (tap || (this.session.hold && !crouch))) {
      this.session.leaving = true
      sound(true, this.session.spot.kind === 'locker')
    }
    const s = this.session,
      { spot, origin } = s
    const door = spot.kind === 'locker'
    const last = s.progress
    const t = (s.progress = Math.min(
      1,
      Math.max(0, last + (s.leaving ? -dt : dt) / (door ? 1.14 : 0.84)),
    ))
    const align = ease(t, 0, door ? 0.21 : 0.36),
      slide = ease(t, door ? 0.38 : 0.42, door ? 0.75 : 0.94)
    p.x = pose.x = mix(mix(origin.x, spot.wait.x, align), spot.inside.x, slide)
    p.z = pose.z = mix(mix(origin.z, spot.wait.z, align), spot.inside.z, slide)
    pose.y = mix(origin.y, door ? ventHeight : 0.41, ease(t, 0, door ? 0.57 : 0.42))
    pose.roll = 0
    p.torch = false
    if (door && (last !== t || t === 0)) {
      const open = ease(t, 0.17, 0.4) * (1 - ease(t, 0.75, 1))
      swing(
        spot.pivot.x,
        spot.pivot.z,
        (spot.sign * open * Math.PI) / 2 - spot.rest * ease(t, 0.17, 0.4),
      )
    }
    if (last < 1 && !s.leaving) {
      const turn = spot.face - origin.yaw
      pose.yaw = p.yaw =
        origin.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * ease(t, 0.37, 0.96)
      pose.pitch = p.pitch = mix(origin.pitch, door ? 0 : -0.05, ease(t, 0, 0.87))
    }
    if (door && t === 1) {
      const turn = p.yaw - spot.face
      pose.yaw = p.yaw =
        spot.face + Math.max(-0.31, Math.min(0.31, Math.atan2(Math.sin(turn), Math.cos(turn))))
      pose.pitch = p.pitch = Math.max(-0.29, Math.min(0.29, p.pitch))
    }
    if ((last < 1 && t === 1) || t === 0) sound(false, door)
    if (t === 0) {
      // Leaving with the interaction button must not immediately re-enter cover.
      p.crouchLatched = false
      this.reset(swing)
      return ''
    }
    if (t < 1) return s.leaving ? 'Leaving cover' : 'Taking cover'
    return s.hold ? 'Hidden  /  Release C to leave' : 'Hidden  /  Space to leave'
  }
}
