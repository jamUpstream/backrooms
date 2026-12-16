import type { Entity } from '../entities/encounters'
import { advanceClimb, planClimb } from './climb'
import type { Navigation, Point } from './navigation'
import { SIZE } from '../gen/types'

// Keep the entire footprint on one continuous plane. Adjacent baths often
// have different ceiling heights, even across a completely open threshold.
export function supported(n: Navigation, p: Point, r: number, roof: number) {
  for (const dx of [-r, r])
    for (const dz of [-r, r]) {
      const tile = n.tile({ x: p.x + dx, z: p.z + dz })
      if (
        !tile ||
        Math.abs(tile.h - 0.04 - roof) > 0.001 ||
        tile.cuts.some(
          (c) =>
            c.ceiling && Math.abs(p.x - c.x) < c.w / 2 + r && Math.abs(p.z - c.z) < c.d / 2 + r,
        )
      )
        return false
    }
  return true
}

export function ceilingEdge(n: Navigation, a: Point, b: Point, e: Entity) {
  const count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (SIZE / 8))
  for (let i = 1; i <= count; i++) {
    if (
      !supported(
        n,
        { x: a.x + ((b.x - a.x) * i) / count, z: a.z + ((b.z - a.z) * i) / count },
        e.form.radius,
        e.roof!,
      )
    )
      return false
  }
  return true
}

export function attach(n: Navigation, e: Entity) {
  if (e.kind !== 'listener' || n.space.level !== 1) return
  const roof = (n.tile(e)?.h ?? 0) - 0.04
  if (
    roof < e.form.height + 1 ||
    !supported(n, e, e.form.radius, roof) ||
    !n.clear(e, e, e.form.radius, 0, roof - 0.12)
  )
    return
  e.roof = roof
}

export function poolMovement(
  n: Navigation,
  e: Entity,
  others: Entity[],
  dt: number,
  speed: number,
  d: number,
) {
  const alert = e.state === 'chase' || e.state === 'investigate'
  if (e.drop) {
    const height = e.drop.start
    const water = Math.sqrt((2 * (height - e.form.height * 0.35)) / 9.81)
    if (e.drop.time < water && e.drop.time + dt >= water && n.ground(e) < -0.18) {
      e.splash = true
      e.sound = 0
    }
    e.drop.time += dt
    if (e.drop.time >= e.drop.duration) {
      e.drop = undefined
      e.nextClimb = e.age + 0.6
    }
    return true
  }
  if (e.climb) {
    advanceClimb(e, dt, speed * (alert ? 3.1 : 1.65), alert && d < 5)
    return true
  }
  const obstructed = e.wait > 1 && !e.path.length && e.repath > 0
  if (e.roof && alert && ((!e.blocked && d < 2.75) || obstructed)) {
    // Release only over a clear landing zone. Keep contact disabled until
    // the body has turned upright and reached the bottom of the bath.
    const floor = n.ground(e)
    if (
      !n.flooded(e) &&
      floor <= 0 &&
      floor >= -0.501 &&
      n.clear(e, e, e.form.radius, 0, e.roof - 0.12)
    ) {
      e.drop = { start: e.roof, time: 0, duration: Math.sqrt((2 * (e.roof - floor)) / 9.81) }
      e.roof = undefined
      e.path = []
      e.repath = 0
      e.yielding = undefined
      e.sound = 0
      return true
    }
  }
  if (
    !alert &&
    !e.yielding &&
    e.age >= e.nextClimb &&
    supported(n, e, e.form.radius, (n.tile(e)?.h ?? 0) - 0.04)
  ) {
    const c = planClimb(n, e, others)
    e.nextClimb = e.age + 0.62
    if (c) {
      if (e.roof) {
        c.progress = c.length
        c.fromRoof = c.reverse = true
        e.yaw -= Math.PI
        e.roof = undefined
      }
      e.climb = c
      e.path = []
      e.repath = 0
      return true
    }
  }
  return false
}

// Delay the roll until gravity has pulled the claws clear of the tiles.
export function inversion(e: Entity, ground: number) {
  if (!e.drop) return { y: e.roof ?? ground, roll: e.roof ? Math.PI : 0 }
  const t = e.drop.time / e.drop.duration
  const turn = Math.max(0, Math.min(1, (t - 0.18) / 0.66))
  const roll = Math.PI * (1 - turn * turn * (3 - 2 * turn))
  return { y: e.drop.start + (ground - e.drop.start) * t * t, roll }
}
