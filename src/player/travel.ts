import { threshold } from '../gen/elevator'
import { sublevel } from '../gen/sublevels'
import { poolDepth } from '../gen/pool'
import { type Level, type Rect } from '../gen/types'
import { type Link, terrain, duct, mouth, ladderFace, ladderShift } from '../gen/routes'
import type { Player } from './player'
export function eye(p: Player, seed: number, level: Level, storey = 0) {
  return {
    x: p.cameraX,
    y:
      p.eye +
      terrain(seed, level, p.x, p.z, storey) -
      (level === 1 ? poolDepth(seed, p.x, p.z, storey) : 0),
    z: p.cameraZ,
    yaw: p.yaw,
    pitch: p.pitch,
    roll: p.roll,
  }
}
export function opening(l: Link) {
  const { kind: k, side: s, offset } = l
  switch (k) {
    case 'ladder':
      return { axis: -s * 2, w: 0.78, h: 0.9, y: s === 1 ? offset : 0 }
    case 'drop':
      return { axis: s * 2, w: 0.78, h: 0.9, y: s === 1 ? 0 : offset }
    case 'vent':
      return { axis: s, w: 0.64, h: 0.615, y: 0.715 }
    case 'stairs':
      return { axis: s, w: l.returns ? 0.701 : 1.176, h: 1.315, y: 1.185 - 2.38 * s }
    default:
      return { axis: s, w: 0.751, h: 1.091, y: 1.09 }
  }
}
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
type Special = {
  l: Link
  pos: number
  startX: number
  startZ: number
  startY: number
  crossed: boolean
}
export class Traversal {
  private special?: Special
  private crawling = false
  private still = 0
  hint = ''
  step = false
  sound?: Link['kind']
  private lift?: Link
  private aperture = 0
  private hold = 0
  motor?: 'open' | 'close'
  get landing() {
    return this.lift
  }
  private blocks(b: Rect) {
    return (
      !b.liftDoor ||
      !(
        this.lift &&
        this.aperture >= 0.98 &&
        b.x === this.lift.x &&
        Math.abs(b.z - this.lift.z - threshold) < 0.01
      )
    )
  }
  private operate(p: Player, dt: number, l: Link, dx: number, dz: number, ready: boolean) {
    const gap = dz - threshold
    const inside = Math.abs(dx) < 1.12 && dz > 0 && gap < 0
    const doorway = Math.abs(dx) < 1.15 && Math.abs(gap) < 0.49
    const facing = Math.cos(p.yaw) * gap + Math.sin(p.yaw) * dx > 0.33 * Math.hypot(gap, dx)
    const outside = gap >= 0 && gap < 2.54 && Math.abs(dx) < 1.64 && facing
    if (this.lift?.x !== l.x || this.lift.z !== l.z) {
      this.lift = l
      this.aperture = inside ? 1 : 0
      this.hold = inside ? 4 : 0
    }
    const press = p.keys.has('Space')
    if (outside && this.aperture < 1 && this.hold <= 0) {
      this.hint = 'Space / Call elevator'
      if (press) {
        this.hold = 6
        this.motor = 'open'
      }
    }
    if (inside || (doorway && this.aperture > 0.05)) this.hold = 4
    const open = this.hold > 0
    this.hold = Math.max(0, this.hold - dt)
    if (!open && this.aperture === 1) this.motor = 'close'
    this.aperture = clamp(this.aperture + dt * (open ? 1.14 : -0.82))
    if (outside && open) this.hint = this.aperture < 0.98 ? 'Elevator opening' : 'Step inside'
    if (inside && gap < -0.46 && this.still === 0) {
      this.hint = ready ? 'Space / Ride elevator' : 'Elevator waiting'
      if (press && ready) {
        this.start(l, p)
        this.aperture = 1
      }
    }
  }
  get shutter() {
    const m = this.special
    return m?.l.kind === 'lift'
      ? ease(Math.min(m.pos, 1.5 - m.pos) / 0.49)
      : 1 - ease(this.aperture)
  }
  get active() {
    return !!this.special
  }
  get low() {
    return this.crawling
  }
  // A normal walk, including a duct bend, never takes camera control away.
  update(
    p: Player,
    dt: number,
    seed: number,
    level: Level,
    solids: Rect[],
    loaded: (x: number, z: number) => boolean,
    bob: boolean | number,
    l?: Link,
    ready = false,
    storey = 0,
    raisedWater = 0,
  ) {
    this.hint = ''
    this.motor = undefined
    if (!this.special && l?.kind !== 'lift') {
      this.lift = undefined
      this.aperture = 0
      this.hold = 0
    }
    this.sound = undefined
    this.step = false
    this.still = Math.max(0, this.still - dt)
    const key = (k: string) => p.keys.has(k)
    if (!this.special) {
      const low = key('KeyC') || key('ControlLeft') || key('ControlRight')
      let inDuct = false,
        open = false,
        gate = false
      if (l) {
        const { x, z, side: s, kind: k } = l,
          dx = p.x - x,
          dz = (p.z - z) * s
        if (k === 'vent') {
          const end = mouth(l)
          const inside = duct(l).some(
            (c) => Math.abs(c.x - p.x) < 0.71 && Math.abs(c.z - p.z) < 0.71,
          )
          const mouthDist = (p.z - end.z) * s - 0.66
          const near = Math.abs(p.x - end.x) < 0.86 && Math.abs(mouthDist) < 1.65
          inDuct =
            (inside && this.crawling) ||
            (near && mouthDist > -0.76 && (low || (this.crawling && mouthDist < 0.36)))
          if (near && !inDuct) this.hint = 'Hold C to enter the duct'
          open = inDuct && p.eye < 0.887
          gate = ready && open && Math.abs(dx) < 0.625 && dz >= -0.01 && dz < 1.24
          if (inDuct) this.hint = 'WASD to crawl  \u00b7  Mouse to turn'
        } else if (k === 'ladder') {
          const face = ladderFace(l),
            gap = (p.z - z) * face
          if (Math.abs(dx) < 0.57 && gap > 0.89 && gap < 2.31 && Math.cos(p.yaw) * face > 0.52) {
            this.hint = 'W  \u00b7  Climb ' + (s === 1 ? 'up' : 'down')
            if (key('KeyW') && !key('KeyS') && gap <= 1.46 && ready) this.start(l, p)
          }
        } else if (k === 'drop') {
          if (s === 1 && ready && Math.abs(dx) < 0.78 && Math.abs(p.z - z) < 0.91) {
            this.start(l, p)
          }
          gate = s === 1 && ready
        } else if (k === 'lift') {
          this.operate(p, dt, l, dx, dz, ready)
        } else {
          gate =
            ready && dz >= -0.01 && Math.abs(dx) < (l.returns ? 0.7 : k === 'stairs' ? 1.17 : 0.75)
          if (k === 'wall' && Math.abs(dx) < 0.96 && dz > 0 && dz < 1.42)
            this.hint = 'Walk through the seam'
        }
      }
      if (!this.special) {
        const oz = p.z
        this.crawling = inDuct
        const body =
          l?.kind === 'lift'
            ? solids.filter((b) => this.blocks(b))
            : gate || open
              ? solids.filter((b) => !((gate && b.gate) || (open && b.duct)))
              : solids
        const depth = raisedWater + (level === 1 ? poolDepth(seed, p.x, p.z, storey) : 0)
        this.step = p.update(
          dt,
          body,
          loaded,
          bob,
          inDuct,
          level === 9 && !sublevel(level, storey),
          depth,
        )
        if (l && gate && l.kind !== 'drop') {
          if ((oz - l.z) * l.side >= 0 && (p.z - l.z) * l.side < 0) {
            this.sound = l.kind
            return l.to
          }
        }
      }
    }
    const m = this.special
    if (!m) return
    const a = m.l,
      s = a.side
    let cross = false,
      done = false
    if (a.kind === 'ladder') {
      const before = m.pos,
        h = Math.abs(a.offset),
        total = h + 2.5
      const dir = Number(key('KeyW')) - Number(key('KeyS'))
      m.pos = Math.max(0, Math.min(total, m.pos + dir * dt * 1.32))
      const u = m.pos
      // The eye first moves onto the rungs, then vertically, then off the rim.
      const entry = ease(u / 1.25),
        exit = ease((u - h - 1.25) / 1.25)
      p.x = m.startX + (a.x - m.startX) * entry
      p.z = m.startZ + (a.z - m.startZ) * entry - ladderFace(a) * 1.41 * exit
      const y = m.startY + (1.7 - m.startY) * entry + s * h * clamp((u - 1.25) / h)
      const height = h * clamp((u - 1.25) / h)
      p.x += ladderShift(a, s === 1 ? height : h - height)
      const onOtherSide = s === 1 ? y >= h : y <= 0
      cross = onOtherSide !== m.crossed
      m.crossed = onOtherSide
      p.eye = y - (m.crossed ? a.offset : 0)
      this.hint = 'W to continue  \u00b7  S to reverse  \u00b7  Mouse to look'
      if (Math.floor(before / 0.293) !== Math.floor(u / 0.293)) this.sound = 'ladder'
      done = (u === 0 && dir < 0) || u === total
    } else if (a.kind === 'drop') {
      m.pos += dt
      const y = m.startY - 4.9 * m.pos ** 2
      const f = ease(m.pos / 0.39)
      p.x = m.startX + (a.x - m.startX) * f
      p.z = m.startZ + (a.z - m.startZ) * f
      cross = !m.crossed && y <= 0
      if (cross) m.crossed = true
      // The eye passes through the floor before it can hit the lower landing.
      p.eye = m.crossed ? Math.max(1.7, y - a.offset) : y
      done = m.crossed && p.eye <= 1.7
      if (done) this.sound = 'drop'
    } else {
      if (!m.pos) this.sound = 'lift'
      m.pos += dt
      p.eye = m.startY + 0.047 * Math.sin(m.pos * Math.PI * 2) * Math.sin((m.pos * Math.PI) / 1.5)
      cross = !m.crossed && m.pos >= 0.75
      if (cross) m.crossed = true
      done = m.pos >= 1.5
    }
    if (done) {
      this.special = undefined
      p.finishPassage(a.kind !== 'drop' && p.eye < 1.36)
      this.still = 0.55
    }
    if (cross) return m.crossed ? a.to : a.level
  }
  private start(l: Link, p: Player) {
    this.special = { l, pos: 0, startX: p.x, startZ: p.z, startY: p.eye, crossed: false }
    p.lean = p.roll = 0
  }
  pose(p: Player, seed: number, level: Level, l?: Link, storey = 0) {
    const pose = eye(p, seed, level, storey)
    if (
      l &&
      ['vent', 'stairs', 'door', 'wall'].includes(l.kind) &&
      (p.z - l.z) * l.side >= 0 &&
      Math.abs(p.z - l.z) < 0.42 &&
      Math.abs(p.x - l.x) < 1.3
    ) {
      pose.z = l.z + l.side * Math.max(0.00015, (pose.z - l.z) * l.side)
    }
    return pose
  }
}
