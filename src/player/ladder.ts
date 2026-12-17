import {
  ladderFace,
  ladderFoot,
  ladderShift,
  rungDepth,
  rungSpacing,
  type Link,
} from '../gen/routes'
import type { Rect } from '../gen/types'
import type { Player } from './player'

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))

// The lower opening is in the ceiling. Keep the streaming barrier until the
// other room is ready, then collide with the metalwork instead of empty floor.
export function ladderFloor(l: Link, solids: Rect[]) {
  const index = solids.findIndex((b) => b.guard && b.x === l.x && b.z === l.z)
  if (index < 0) return solids
  const floor = solids.slice()
  floor[index] = { ...floor[index], w: 0.82, d: 0.095, z: l.z - ladderFace(l) * rungDepth }
  return floor
}

export function ladderApproach(l: Link, p: Player) {
  const face = ladderFace(l)
  const gap = (p.z - l.z) * face
  const above = l.side < 0
  const dx = Math.abs(p.x - l.x)
  const facing = Math.cos(p.yaw) * face
  const back = above && facing < -0.8
  if (
    dx > 0.5 ||
    gap > (above ? 1.94 : 1.14) ||
    gap < (above ? 0.9 : -0.34) ||
    (!back && facing < 0.8)
  )
    return
  const close = gap <= (above ? 1.28 : 0.075)
  const aligned = dx <= 0.202
  const press = p.keys.has('Space')
  const towards = back ? 'KeyS' : 'KeyW'
  const away = back ? 'KeyW' : 'KeyS'
  const movingIn = p.keys.has(towards) && !p.keys.has(away)
  const strafe = p.keys.has('KeyA') || p.keys.has('KeyD')
  const grab = close && aligned && (press || (movingIn && !strafe))
  const hint = !aligned
    ? 'Line up with the rungs'
    : close
      ? 'Space / Grip ladder'
      : back
        ? 'S / Back onto ladder'
        : above
          ? 'W / Climb down'
          : 'W / Climb up'
  return { grab, back, hint }
}

// Work in the lower room's coordinates in both directions, including when
// the camera has crossed into the upper room but the feet are still below.
export class LadderClimb {
  private readonly height: number
  private readonly face: number
  private readonly upKey: boolean
  private readonly startEye: number
  private readonly startGap: number
  private readonly landing: number
  private offset: number
  private progress: number
  private upper: boolean
  private velocity = 0
  sway = 0
  hint = ''
  rung?: number
  done = false

  constructor(
    private l: Link,
    p: Player,
    back: boolean,
  ) {
    this.height = Math.abs(l.offset)
    this.upper = l.side < 0
    // Forward carries on in the direction of entry even when looking around.
    this.upKey = !this.upper || back
    this.face = ladderFace(l) * l.side
    this.startGap = (p.z - l.z) * this.face
    this.landing = this.upper ? -this.startGap : 1.41
    this.progress = this.upper ? this.height + this.landing : 0
    this.offset = p.x - l.x
    this.startEye = p.eye
    p.lean = p.roll = 0
    p.running = false
  }

  advance(p: Player, dt: number, bob: number) {
    const key = (name: string) => Number(p.keys.has(name))
    const dir = (key('KeyW') - key('KeyS')) * (this.upKey ? 1 : -1)
    const side = key('KeyD') - key('KeyA')
    const fast = key('ShiftLeft') || key('ShiftRight')
    const prev = this.progress
    const h = this.height
    const deck = prev > h || prev < 0
    const speed = deck ? 1.94 : fast ? 1.56 : 1.08
    // A short push from rest, with immediate braking when the key comes up.
    if (this.velocity * dir <= 0) this.velocity = 0
    this.velocity += (speed * dir - this.velocity) * -Math.expm1(-dt * 17)
    this.progress = clamp(prev + dt * this.velocity, -1.41, h + this.landing)
    const u = this.progress
    const climb = clamp(u, 0, h)
    const load = Math.min(1, climb / 0.27, (h - climb) / 0.27)
    const phase = ((climb - ladderFoot) / rungSpacing) * Math.PI
    // Slow at each foothold, lift through the middle. Reversing retraces
    // the same contacts without starting a second animation.
    const rise = climb - Math.sin(phase * 2) * 0.013 * load
    const lateral = Math.cos(p.yaw)
    this.offset = clamp(this.offset + side * lateral * dt * 0.52, -0.202, 0.202)
    this.sway = Math.sin(phase) * load * 0.018 * bob
    p.x = this.l.x + ladderShift(this.l, rise) + this.offset
    const settle = this.l.side > 0 ? Math.max(0, 1 - climb / 0.42) : 0
    const base = this.startGap * settle
    const away = u < 0 ? base - u * (1 - base / 1.41) : h < u ? h - u : base
    p.z = this.l.z + this.face * (away - load * (0.085 + 0.014 * bob * Math.cos(phase * 2)))
    // Bend at the waist when passing between the upper grips. Stand back
    // up on the deck without pitching or turning the player's view.
    const lip = Math.max(0, (u - h) / this.landing)
    const mount = this.l.side > 0 ? settle : lip
    const brace = Math.max(0, 1 - (h - rise) / 0.72) * (1 - lip)
    const eye = 1.7 + rise + (this.startEye - 1.7) * mount - 0.26 * brace * brace * (3 - 2 * brace)
    const upper = eye >= h
    const cross = this.upper !== upper
    this.upper = upper
    p.eye = eye - (upper ? h : 0)
    this.hint = this.upKey ? 'W up / S down' : 'W down / S up'
    const index = (v: number) => Math.floor((v - ladderFoot) / rungSpacing)
    const contact = index(Math.max(prev, u))
    this.rung =
      index(prev) !== index(u) && contact >= 0 && ladderFoot + contact * rungSpacing < h - 0.05
        ? contact
        : undefined
    // The bottom has solid floor. Release there on stopping or stepping
    // sideways. At the open hatch keep hold until both feet clear the rim.
    this.done =
      u <= -1.41 ||
      (u <= 0 && (side !== 0 || (!dir && prev < 0))) ||
      (u >= h + this.landing && dir > 0)
    const destinationAbove = this.l.side > 0
    if (cross) return upper === destinationAbove ? this.l.to : this.l.level
  }
}
