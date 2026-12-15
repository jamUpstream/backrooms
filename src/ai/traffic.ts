import type { Entity } from '../entities/encounters'
import { distance, heading, point, type Navigation, type Point } from './navigation'
import { occupied, segmentDistance } from './climb'

export type Yield = { other: Entity; axis: Point; exit: Point; until: number }

// Back out of a pinch point until there is space to step aside. Commit to
// one side until the other Listener passes, even when the path is refreshed.
function giveWay(nav: Navigation, e: Entity, o: Entity, others: Entity[]) {
  if (e.test === 'hold' || e.climb || e.yielding) return false
  const away = heading(o, e)
  const r = e.form.radius
  for (let back = 0; back <= 4; back += 0.4) {
    const exit = point(e, away, back)
    if (!nav.clear(e, exit, r) || occupied(e, exit, others)) break
    for (const sign of [1, -1]) {
      const bay = point(exit, away + (sign * Math.PI) / 2, r + o.form.radius + 0.22)
      if (!nav.clear(exit, bay, r) || occupied(e, bay, others)) continue
      e.yielding = {
        other: o,
        axis: point({ x: 0, z: 0 }, away, 1),
        exit,
        until: e.age + 3.6 + back * 1.65,
      }
      e.path = back ? [exit, bay] : [bay]
      o.clearUntil = o.age + 1.8 + back * 0.65
      e.repath = 0
      return true
    }
  }
  return false
}

export function resolveTraffic(nav: Navigation, e: Entity, next: Point, others: Entity[]) {
  if (!e.enemy || others.length < 2) return false
  const r = e.form.radius
  const blocks = (a: Point, b: Point, o: Entity) => {
    if (o === e || !o.enemy) return false
    const gap = r + o.form.radius + 0.025
    if (segmentDistance(o, a, b) < gap) return true
    if (!o.climb) return false
    const wall = o.climb.wall
    return segmentDistance(b, o, wall) < gap || segmentDistance(wall, a, b) < gap
  }
  const o = others.find((o) => blocks(e, next, o))
  if (!o) return false
  if (e.yielding || o.yielding?.other === e) return true
  const goal = e.target!
  if (
    e.kind === 'listener' &&
    o.kind === 'listener' &&
    o.target &&
    !o.climb &&
    o.test !== 'hold' &&
    distance(goal, o) < distance(goal, e) &&
    distance(o.target, e) < distance(o.target, o)
  ) {
    // Prefer the chasing hunter. If one side has no space, try the other.
    const [first, second] = e.state === 'chase' && o.state !== 'chase' ? [o, e] : [e, o]
    if (giveWay(nav, first, second, others) || giveWay(nav, second, first, others)) return true
  }
  // Include the other bodies when searching and when pruning waypoints.
  // If a hunter already covers the sound, wait nearby for the next cue.
  const covered = occupied(e, goal, others)
  e.path =
    covered && distance(e, goal) < r + o.form.radius + 0.45
      ? []
      : nav.route(e, goal, r, covered ? 55 : 180, e.form.clearance, (a, b) =>
          others.some((h) => blocks(a, b, h)),
        )
  e.repath = e.path.length ? 0.65 : 0.18
  return true
}
