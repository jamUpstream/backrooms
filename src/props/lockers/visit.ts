import { distance, heading, point, type Navigation, type Point } from '../../ai/navigation'
import type { Entity, Observer } from '../../entities/encounters'
import { hash } from '../../gen/types'

type Locker = NonNullable<Observer['locker']>
type Visit = {
  actor: Entity
  stand: Point
  away: Point
  phase: 'approach' | 'wait' | 'leave'
  time: number
  duration: number
}

// Only borrow an existing hunter. One chance per occupancy, independent
// of frame rate and of the director's normal spawn stream.
export class LockerVisits {
  private spot?: Locker
  private sequence = 0
  private roll = 0
  private scan = 0
  private cooldown = 0
  active?: Visit

  update(nav: Navigation, list: Entity[], locker: Locker | undefined, dt: number) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    if (this.spot !== locker) {
      if (this.active) {
        const e = this.active.actor
        e.forget()
        e.frozen = false
        e.lockerGrace = e.age + 1.65
        this.active = undefined
      }
      this.spot = locker
      if (!locker) return
      this.roll = hash(
        nav.space.seed ^ 0x1f047,
        ++this.sequence,
        Math.round(100 * locker.inside.x + 47 * locker.inside.z),
      )
      this.scan = this.roll % 100 < 60 && !this.cooldown ? 0 : Infinity
    }
    if (!locker) return
    if (this.active && !list.includes(this.active.actor)) this.active = undefined
    if (this.active || (this.scan -= dt) > 0) return
    this.scan = 0.5
    const nearby = list
      .filter(
        (e) =>
          (e.kind === 'watcher' || e.kind === 'bell' || e.kind === 'listener') &&
          !e.roof &&
          !e.climb &&
          !e.drop &&
          !e.yielding &&
          e.test !== 'hold' &&
          e.age >= e.lockerGrace &&
          distance(e, locker.wait) < 15 &&
          nav.tile(e),
      )
      .sort((a, b) => distance(a, locker.wait) - distance(b, locker.wait))
    for (const e of nearby) {
      const r = e.form.radius
      const height = e.form.height
      const stand = point(
        locker.wait,
        locker.face,
        Math.max(r + 0.19, e.kind === 'listener' ? 1.8 : 1.05),
      )
      if (!nav.sight(stand, locker.wait) || !nav.fits(e, stand, r, height)) continue
      // Also reserve a clear retreat for visitors that walk away.
      const away = [0, 1.2, -1.2, 0.65, -0.65]
        .map((offset) => point(stand, locker.face + offset, 4.5))
        .find((q) => nav.fits(stand, q, r, height))
      if (!away && e.kind !== 'watcher') continue
      e.forget()
      e.set('investigate')
      e.aim(stand)
      e.frozen = false
      this.active = {
        actor: e,
        phase: 'approach',
        stand,
        away: away ?? stand,
        time: 0,
        duration: 3 + ((this.roll >>> 8) % 31) / 10,
      }
      this.scan = Infinity
      this.cooldown = 22
      return
    }
  }

  advance(e: Entity, dt: number, walk: (speed: number) => void) {
    const v = this.active
    if (!v || v.actor !== e || !this.spot) return
    v.time += dt
    e.lock = 0
    if (v.phase === 'approach') {
      if (distance(e, v.stand) > 0.08 && v.time < 12) {
        walk(1.7)
        return 'busy'
      }
      if (distance(e, v.stand) > 0.08) {
        this.active = undefined
        e.forget()
        return 'busy'
      }
      v.phase = 'wait'
      v.time = 0
      e.path = []
      e.sound = 0
    }
    if (v.phase === 'wait') {
      const delta = heading(e, this.spot.inside) - e.yaw
      e.yaw += Math.max(-dt * 5, Math.min(dt * 5, Math.atan2(Math.sin(delta), Math.cos(delta))))
      e.frozen = e.kind === 'watcher'
      if (e.frozen) e.ventLook = Math.min(1, v.time / 0.86)
      if (v.time < v.duration) return 'busy'
      if (e.kind === 'watcher') {
        this.active = undefined
        return 'vanish'
      }
      v.phase = 'leave'
      v.time = 0
      e.set('retreat')
      e.aim(v.away)
    }
    if (distance(e, v.away) > 0.13 && v.time < 6) walk(1.65)
    else {
      this.active = undefined
      e.forget()
    }
    return 'busy'
  }
}
