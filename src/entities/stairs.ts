import { distance, heading, type Point, type Navigation } from '../ai/navigation'
import { stairFloor, stairDrop, TURN, type Link } from '../gen/routes'
import { approaches, bodyRadius } from '../player/contacts'
import type { Entity, Observer } from './encounters'

// Signed path distance from the shared portal, positive on the upper flight.
// Walking around a divider must cost the full landing distance.
const turn = (TURN.back + TURN.end) / 2
export function length(l: Link) {
  return l.returns ? turn * 2 + TURN.x - TURN.entry : 2 * stairDrop
}
export function flight(l: Link, progress: number) {
  const side = Math.sign(progress) || l.side
  const s = Math.abs(progress)
  const dx = l.returns ? Math.min(TURN.x, Math.max(0, s - turn)) : 0
  const u = !l.returns || s <= turn ? s : turn - Math.max(0, s - turn - TURN.x)
  const local = l.returns ? stairFloor(side, dx, u) : -side * Math.max(0, stairDrop - u / 2)
  return { x: l.x + dx, z: l.z + side * u, y: local + (side - l.side) * stairDrop }
}

export function along(l: Link, p: Point) {
  const u = (p.z - l.z) * l.side,
    dx = p.x - l.x
  if (u < -0.01) return
  if (!l.returns) {
    if (Math.abs(dx) <= 1.175 && u <= length(l)) return u * l.side
  } else if (u <= TURN.back && dx >= -0.7 && dx <= TURN.x + 0.7) {
    if (u >= TURN.end) return (turn + Math.min(TURN.x, Math.max(0, dx))) * l.side
    if (dx <= 0.7) return u * l.side
    if (dx >= TURN.x - 0.7 && u >= TURN.entry) return (turn * 2 + TURN.x - u) * l.side
  }
}

export class StairChase {
  position: number
  y = 0
  constructor(public link: Link) {
    this.position = link.side * (length(link) + 0.72)
  }
  same(l?: Link) {
    return l?.kind === 'stairs' && l.x === this.link.x && l.z === this.link.z
  }
  cross() {
    const l = this.link
    this.y -= l.offset
    this.link = { ...l, side: -l.side, offset: -l.offset, level: l.to, to: l.level }
  }
  // The old and new cells have different elevation origins. Staying on the
  // same path coordinate lets a pursuer cross later, even if the player turns back.
  advance(e: Entity, p: Observer, dt: number, speed: number) {
    const l = this.link
    const target = along(l, p) ?? l.side * (length(l) + 0.72)
    const gap = target - this.position
    const next = this.position + Math.sign(gap) * Math.min(speed * dt, Math.abs(gap))
    const q = flight(l, next)
    const turn = heading(e, q) - e.yaw
    const delta = Math.atan2(Math.sin(turn), Math.cos(turn))
    e.yaw += Math.min(7 * dt, Math.max(-7 * dt, delta))
    if (Math.abs(delta) < 1.1 && !approaches(e, q, p, bodyRadius(e))) {
      e.stride += distance(e, q)
      e.x = q.x
      e.z = q.z
      this.position = next
      this.y = q.y
    }
    return Math.abs(target - this.position) < 0.01 && Math.abs(target) > length(l)
  }
}
export function eligible(e: Entity, l: Link) {
  return (
    l.kind === 'stairs' &&
    (e.kind === 'watcher' || e.kind === 'listener') &&
    !e.roof &&
    !e.climb &&
    !e.drop &&
    !e.form.large &&
    e.form.height < 2.39 &&
    e.form.radius <= (l.returns ? 0.59 : 1.04)
  )
}

export function approachStairs(n: Navigation, e: Entity, p: Observer, l: Link) {
  if (
    !eligible(e, l) ||
    p.hidden ||
    along(l, p) === undefined ||
    !['chase', 'investigate', 'stalk'].includes(e.state)
  )
    return
  const chase = new StairChase(l)
  const start = flight(l, chase.position)
  if (distance(start, e) > 9 || n.flooded(start) || !n.clear(start, start, e.form.radius)) return
  return { chase, start }
}

// The flat navigation grid treats the stair opening as a gate. Before the
// player steps onto it, count the flight itself as a way out of the landing.
export function stairEscape(n: Navigation, e: Entity, p: Observer, l?: Link) {
  if (!l || !eligible(e, l)) return
  const edge = flight(l, l.side * length(l))
  const ahead = (p.z - edge.z) * l.side * (l.returns ? -1 : 1)
  if (ahead < 0 || ahead > 2.25 || Math.abs(p.x - edge.x) > (l.returns ? 0.52 : 0.98)) return
  // Stop the grid query in front of the guard collider. The last part
  // is inside the stair's reserved entrance and uses player terrain.
  const start = flight(l, l.side * (length(l) + 0.72))
  if (ahead > 0.72 && !n.clear(p, start, 0.236)) return
  const exit = flight(l, l.side * (length(l) - 1.8))
  if (distance(e, exit) > distance(e, p) + 0.8) return exit
}
