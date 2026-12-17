import type { Entity } from '../entities/encounters'
import type { Appearance } from '../entities/peekers/family'
import type { Aquatic } from '../entities/water/tide'
import { RADIUS as playerRadius, type Point } from './player'
import { surfacePoint } from '../ai/climb'
import { inversion } from '../ai/poolListener'

// Navigation includes swinging limbs. Use the torso for contact so that
// a creature can still get close enough for its existing capture check.
export function bodyRadius(e: Entity) {
  const size = Math.max(e.form.x, e.form.z)
  const core = e.kind === 'listener' ? 0.46 : e.kind === 'wick' || e.kind === 'bell' ? 0.27 : 0.36
  return Math.min(0.66, core * size)
}
export function creatureRadius(e: Appearance) {
  return e.scale * (e.species === 'heavy' ? 0.5 : e.species === 'spindle' ? 0.38 : 0.31)
}

// The other half of player collision. Stop a walking actor before its next
// step enters the player. Always allow a retreat from an existing overlap.
export function approaches(from: Point, to: Point, p: Point, r: number) {
  const x = to.x - p.x,
    z = to.z - p.z
  const d = x * x + z * z
  return d < (r + playerRadius) ** 2 && d < (from.x - p.x) ** 2 + (from.z - p.z) ** 2
}

type Hull = Point & { radius: number; bottom: number; top: number }

// Reuse a small set of nearby cylinders. Never write moving actors into
// world solids, which would also obstruct their own navigation and vision.
export class Contacts {
  private hulls: Hull[] = []
  private count = 0
  private bottom = 0
  private top = 0
  reset(bottom: number, top: number) {
    this.count = 0
    this.bottom = bottom
    this.top = top
  }
  add(p: Point, radius: number, bottom: number, top: number) {
    const h = (this.hulls[this.count++] ??= { x: 0, z: 0, radius: 0, bottom: 0, top: 0 })
    h.x = p.x
    h.z = p.z
    h.radius = radius
    h.bottom = bottom
    h.top = top
  }
  overlaps(bottom: number, top: number) {
    return this.top > bottom && this.bottom < top
  }
  actor(e: Entity, ground: number) {
    if (e.kind === 'echo' || e.kind === 'crawler' || e.alpha <= 0.05) return
    if (e.climb) {
      const q = surfacePoint(e, 0, e.form.height * 0.45)
      const r = bodyRadius(e)
      this.add(q, r, q.y - r, q.y + r)
      return
    }
    const pose = inversion(e, ground)
    const end = pose.y + Math.cos(pose.roll) * e.form.height
    this.add(e, bodyRadius(e), Math.min(pose.y, end), Math.max(pose.y, end))
  }
  appearance(e: Appearance) {
    // Harmless peeks, environmental glitches and invisible Stretch poses
    // must never erect an invisible wall across an escape route.
    if (!e.enemy || e.reveal < 0.12) return
    const r = creatureRadius(e)
    if (e.species === 'hunter') {
      const y = e.site.y + 1.4
      this.add(e, r, y - r, y + r)
      return
    }
    const top = e.roof ?? e.site.y + e.form.height
    this.add(e, r, top - e.form.height, top)
  }
  aquatic(e: Aquatic) {
    const s = e.scale
    if (e.kind === 'undertow') {
      this.add(e, 0.29 * s, e.y, e.y + 0.56 * s)
    } else if (e.kind === 'swimmer') {
      this.add(e, 0.23 * s, e.y - 0.21 * s, e.y + 0.21 * s)
      this.add(
        { x: e.x + 0.68 * s * Math.sin(e.yaw), z: e.z + 0.68 * s * Math.cos(e.yaw) },
        0.19 * s,
        e.y - 0.22 * s,
        e.y + 0.21 * s,
      )
    } else this.add(e, (e.kind === 'lurker' ? 0.68 : 0.23) * s, e.y - 0.24 * s, e.y + 0.24 * s)
  }
  // Project each substep onto the boundary. Wall resolution and character
  // resolution alternate, with a final validity check in narrow corners.
  resolve(p: Point, fromX: number, fromZ: number, radius = playerRadius, check = false) {
    let hit = false
    for (let i = 0; i < this.count; i++) {
      const h = this.hulls[i]
      if (!this.overlaps(h.bottom, h.top)) continue
      const x = p.x - h.x,
        z = p.z - h.z,
        d2 = x * x + z * z
      const limit = h.radius + radius
      if (d2 >= limit * limit - 1e-8) continue
      const u = fromX - h.x,
        v = fromZ - h.z
      // If a drop or animation has already put a body over the player,
      // don't snap the camera to the opposite edge or pin it in a corner.
      const start2 = u * u + v * v
      if (start2 < limit * limit - 1e-8) {
        if (x * u + z * v >= start2 - 1e-10) continue
        if (check) return true
        p.x = fromX
        p.z = fromZ
        return true
      }
      if (check) return true
      const k = limit / Math.sqrt(d2 || start2)
      p.x = h.x + (d2 ? x : u) * k
      p.z = h.z + (d2 ? z : v) * k
      hit = true
    }
    return hit
  }
  // Check the leading end of the swimmer, without preventing an ascent
  // or descent away from a creature already touching the player.
  vertical(p: Point, y: number, next: number) {
    for (let i = 0; i < this.count; i++) {
      const h = this.hulls[i]
      if ((p.x - h.x) ** 2 + (p.z - h.z) ** 2 >= (h.radius + playerRadius) ** 2) continue
      if (next > y && y + 0.12 <= h.bottom && next + 0.12 > h.bottom) return false
      if (next < y && y - 0.61 >= h.top && next - 0.61 < h.top) return false
    }
    return true
  }
}
