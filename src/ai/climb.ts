import { distance, heading, point, type Navigation, type Point } from './navigation'
import type { Entity } from '../entities/encounters'

export type Climb = {
  pool?: boolean
  base?: number
  fromRoof?: boolean
  yaw: number
  wall: Point
  height: number
  radius: number
  approach: number
  length: number
  progress: number
  reverse: boolean
  aligned: boolean
}

// The floor anchor remains a valid route back into the walkable graph.
// Reserve the whole strip during the excursion so two hunters cannot
// enter the same shaft of space, even on opposing surfaces.
export function segmentDistance(q: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const f = Math.min(
    1,
    Math.max(0, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1)),
  )
  return Math.hypot(q.x - a.x - dx * f, q.z - a.z - dz * f)
}
export function occupied(e: Entity, q: Point, others: Entity[]) {
  if (!e.enemy) return false
  return others.some(
    (o) =>
      o !== e &&
      o.enemy &&
      (o.climb ? segmentDistance(q, o, o.climb.wall) : distance(o, q)) <
        o.form.radius + e.form.radius + 0.025,
  )
}

// Resolve pre-existing overlaps (e.g. after restoring actors) separately
// from normal steering. Never displace a frozen Watcher or a climber.
export function separate(nav: Navigation, e: Entity, others: Entity[]) {
  if (e.climb || e.roof || e.drop || !e.enemy || e.kind === 'watcher' || e.test === 'hold') return
  for (const o of others) {
    if (o === e || !o.enemy || o.climb) continue
    const apart = o.form.radius + e.form.radius + 0.025
    const d = distance(o, e)
    if (d >= apart) continue
    const away = d > 1e-6 ? heading(o, e) : e.yaw
    for (let i = 0; i < 16; i++) {
      const angle = away + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8
      const q = point(o, angle, apart + 0.001)
      if (
        occupied(e, q, others) ||
        !nav.clear(e, q, e.form.radius, 0, e.form.clearance) ||
        Math.abs(nav.ground(e) - nav.ground(q)) > 0.16 ||
        (e.kind === 'dark' && nav.light(q) > 0.13)
      )
        continue
      e.x = q.x
      e.z = q.z
      e.path = []
      e.repath = 0
      return
    }
  }
}
export function planClimb(nav: Navigation, e: Entity, others: Entity[]) {
  const tile = nav.tile(e)
  const pool = nav.space.level === 1
  const base = nav.ground(e)
  if (
    !tile ||
    e.kind !== 'listener' ||
    nav.space.level === 10 ||
    (nav.space.level === 6 && nav.space.storey === 1) ||
    tile.cuts.length ||
    (base !== 0 && (!pool || base > 0 || base < -0.501))
  )
    return
  const height = tile.h - (pool ? 0.04 : 0.075),
    radius = e.form.height + 0.085
  if (height - base < 2 * radius + 0.15) return
  const span = e.form.x * 0.49 + 0.035
  let best: Climb | undefined,
    score = Infinity
  for (const b of tile.solids) {
    if (b.guard || b.gate || b.duct || (b.h ?? 0) < height) continue
    const c = Math.cos(b.a),
      s = Math.sin(b.a)
    const u = (e.x - b.x) * c - (e.z - b.z) * s,
      v = (e.z - b.z) * c + (e.x - b.x) * s
    for (const along of [true, false]) {
      const side = along ? v : u
      if (Math.abs(along ? u : v) + span > (along ? b.w : b.d) * 0.5) continue
      const d = Math.abs(side) - (along ? b.d : b.w) * 0.5 - 0.023
      if (d < radius + 0.66 * e.form.z || d > 5.2) continue
      const yaw = b.a + (along ? 0 : Math.PI / 2) + (side < 0 ? Math.PI : 0)
      const wall = point(e, yaw, d)
      if (nav.tile(wall) !== tile) continue
      const clearance = point(e, yaw, d - span)
      if (!nav.clear(e, clearance, span, 0, height - 0.12)) continue
      // A submerged takeoff needs a continuous bottom, not a ledge or a staircase.
      if (
        pool &&
        [0.25, 0.5, 0.75, 1].some((f) => Math.abs(nav.ground(point(e, yaw, d * f)) - base) > 0.035)
      )
        continue
      const cost = d + 0.54 * (1 - Math.cos(e.yaw - yaw))
      if (cost >= score) continue
      let blocked = false
      for (let a = 0; a < d + 0.2; a += 0.2)
        if (occupied(e, point(e, yaw, Math.min(a, d)), others)) {
          blocked = true
          break
        }
      if (blocked) continue
      score = cost
      const approach = d - radius
      best = {
        pool,
        base,
        yaw,
        wall,
        height,
        radius,
        approach,
        length: approach * 2 + Math.PI * radius + height - base - radius * 2,
        progress: 0,
        aligned: false,
        reverse: false,
      }
    }
  }
  return best
}

// Two tangent quarter circles connect the floor, wall and ceiling.
// Sampling each vertex along the same curve lets the front feet reach
// the next surface while the hind feet are still on the previous one.
export function climbFrame(c: Climb, at = c.progress) {
  const r = c.radius,
    arc = Math.PI * r * 0.5,
    up = c.height - (c.base ?? 0) - 2 * r,
    u = at - c.approach
  let angle = 0,
    advance = at,
    y = 0
  if (u > 0 && u < arc) {
    angle = u / r
    advance = c.approach + r * Math.sin(angle)
    y = r * (1 - Math.cos(angle))
  } else if (u >= arc && u < arc + up) {
    angle = Math.PI / 2
    advance = c.approach + r
    y = r + u - arc
  } else if (u >= arc + up && u < arc * 2 + up) {
    angle = Math.PI / 2 + (u - arc - up) / r
    advance = c.approach + r * Math.sin(angle)
    y = c.height - (c.base ?? 0) - r * (1 + Math.cos(angle))
  } else if (u >= arc * 2 + up) {
    angle = Math.PI
    advance = c.length - at
    y = c.height - (c.base ?? 0)
  }
  return { advance, y: y + (c.base ?? 0), angle, cos: Math.cos(angle), sin: Math.sin(angle) }
}

export function surfacePoint(e: Entity, localX = 0, localY = 0, localZ = 0) {
  const c = e.climb!
  const f = climbFrame(c, c.progress - localZ)
  const q = point(e, e.yaw, f.advance - localY * f.sin)
  return {
    x: q.x + localX * Math.cos(e.yaw),
    z: q.z - localX * Math.sin(e.yaw),
    y: f.y + localY * f.cos,
    angle: f.angle,
  }
}
export function advanceClimb(e: Entity, dt: number, speed: number, alert: boolean) {
  const c = e.climb!
  if (!c.aligned) {
    const a = c.yaw - e.yaw,
      turn = Math.atan2(Math.sin(a), Math.cos(a))
    const step = dt * 4.3
    if (Math.abs(turn) > step) {
      e.yaw += Math.sign(turn) * step
      return
    }
    e.yaw = c.yaw
    c.aligned = true
  }
  const pool = c.pool
  if (pool) {
    // A ceiling patrol probes down a wall, then doubles back above the waterline.
    if (c.fromRoof && c.reverse && !alert && c.progress < c.length / 2) c.reverse = false
    if (alert) c.reverse = true
  } else if (alert || c.progress >= c.length) c.reverse = true
  const next = Math.max(0, Math.min(c.length, c.progress + speed * dt * (c.reverse ? -1 : 1)))
  e.stride += next - c.progress
  c.progress = next
  if (pool && !c.reverse && next === c.length) {
    e.roof = c.height
    e.yaw += Math.PI
    e.climb = undefined
    e.nextClimb = e.age + 3 + (e.seed % 5)
    e.path = []
    e.repath = 0
  } else if (c.reverse && next === 0) {
    if (pool) e.nextClimb = e.age + 0.45
    e.climb = undefined
    e.repath = 0
    e.path = []
  }
}
