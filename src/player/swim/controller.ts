import { move, type Player } from '../player'
import { WATER_DEPTH } from '../../gen/pool'
import type { Rect } from '../../gen/types'
import { clearWater, type Waters, roof } from '../../water/volumes'

export class Swim {
  y: number | undefined
  vx = 0
  vz = 0
  vy = 0
  diving = false
  active = false
  wet = 0
  passage = false
  pull = { x: 0, z: 0 }
  reset() {
    this.y = undefined
    this.vx = this.vy = this.vz = this.wet = 0
    this.active = this.diving = this.passage = false
    this.pull = { x: 0, z: 0 }
  }
  update(
    dt: number,
    p: Player,
    water: Waters,
    solids: Rect[],
    loaded: (x: number, z: number) => boolean,
  ) {
    const s = water.sample(p.x, p.z, this.y, 0.24)
    const deckEye = p.eye - (s.w?.pool ? WATER_DEPTH : 0)
    this.active = s.depth > (this.active ? 0.91 : 1.03)
    if (!this.active) {
      if (s.depth > 0 && (this.pull.x || this.pull.z))
        move(p, dt * this.pull.x, dt * this.pull.z, solids, loaded)
      this.diving = false
      this.passage = false
      this.vx = this.vz = this.vy = 0
      // Walking runs after this check. A foot can cross the rim while the
      // body is still on the deck. Never use the bed under that foot as the
      // camera floor. Only shallow treads need a persistent height offset.
      if (s.deep) this.y ??= deckEye
      if (this.y !== undefined) {
        const target = s.floor + p.eye
        this.y += Math.max(-3 * dt, Math.min(3 * dt, target - this.y))
        if (!s.deep && Math.abs(target - this.y) < 0.01) this.y = undefined
      }
      return false
    }
    p.crouchLatched = false
    this.y ??= s.top + (s.deep ? deckEye : Math.max(0.21, p.eye - s.depth))
    const k = (a: string) => Number(p.keys.has(a)),
      f = k('KeyW') - k('KeyS'),
      r = k('KeyD') - k('KeyA'),
      down = k('ControlLeft') || k('KeyC') || k('ControlRight'),
      up = Number(p.swimUp || k('Space')),
      len = Math.max(1, Math.hypot(f, r)),
      fast = !!((f || r || down || up) && !p.exhausted && (k('ShiftLeft') || k('ShiftRight')))
    const speed = (fast ? 2.82 : 1.52) / len,
      c = Math.cos(p.yaw),
      a = Math.sin(p.yaw),
      blend = -Math.expm1(-dt * 3.7)
    this.vx += ((r * c - f * a) * speed - this.vx) * blend
    this.vz += ((-f * c - r * a) * speed - this.vz) * blend
    const x = p.x,
      z = p.z
    const allowed = (u: number, v: number) => {
      if (!loaded(u, v)) return false
      const n = water.sample(u, v, this.y, 0.24)
      if (n.w && n.deep && !clearWater(n.w, u, this.y!, v)) return false
      if (n.air && this.y! > n.ceiling - 0.16) return false
      if (!n.air && s.air && this.y! > s.top - 0.04) return false
      return this.y! >= n.floor + 0.18 && this.y! <= n.ceiling - 0.15
    }
    move(
      p,
      dt * (this.vx + s.dx + this.pull.x),
      dt * (this.vz + s.dz + this.pull.z),
      solids,
      allowed,
    )
    const n = water.sample(p.x, p.z, this.y, 0.24)
    const ladder = n.w && Math.abs(p.x - n.w.x + 3) < 0.82 && p.z < n.w.z - 3.5
    const rest = n.top + (ladder && up ? 0.77 : 0.205),
      ascent = ladder && up ? 2.64 : fast ? 2.4 : 1.7
    const target = down
      ? -ascent
      : up
        ? ascent
        : this.pull.x || this.pull.z
          ? -0.34
          : this.y < n.top - 0.1
            ? 0.09
            : Math.max(-2.3, Math.min(1.4, (rest - this.y) * 6))
    this.vy += (target - this.vy) * -Math.expm1(-dt * 6.3)
    if (this.y > rest) this.vy = Math.min(this.vy, -Math.min(2.3, (this.y - rest) * 6))
    const nextY = Math.min(
      n.ceiling - 0.16,
      Math.max(n.floor + 0.26, Math.min(Math.max(this.y, rest), this.y + this.vy * dt)),
    )
    if (
      (!n.w || clearWater(n.w, p.x, nextY, p.z)) &&
      (p.contacts?.vertical(p, this.y, nextY) ?? true)
    )
      this.y = nextY
    else this.vy = 0
    this.diving = this.y < n.top + (this.diving ? 0.045 : -0.045)
    const w = n.w
    if (!w || !roof(w, p.x, p.z, 0.38) || this.y > -w.depth + 2.12) this.passage = false
    else if (p.z > w.z + 2.44) this.passage = true
    const d = Math.hypot(p.x - x, p.z - z)
    p.running = fast
    p.lean = p.roll = 0
    p.immersion = 1
    p.quietStep = true
    p.wakeStrength = Math.min(1.5, d / Math.max(0.001, dt))
    this.wet += d
    p.displacement = this.wet > 0.42 && !this.diving ? p.wakeStrength : 0
    if (this.wet > 0.42) this.wet = 0
    if (!p.developer) {
      p.stamina = Math.min(
        1,
        Math.max(0, p.stamina + dt * (fast ? -1.45 / p.sprintSeconds : 1 / 13)),
      )
      p.exhausted = p.stamina === 0 || (p.exhausted && p.stamina < 0.3)
      p.battery = Math.min(1, Math.max(0, p.battery + dt * (p.torch ? -1 / 95 : 1 / 145)))
      if (!p.battery) p.torch = false
    }
    return true
  }
}
