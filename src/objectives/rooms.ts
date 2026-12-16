import { at, distance, type Navigation, type Point } from '../ai/navigation'
import { terrain } from '../gen/routes'
import { hash, SIZE } from '../gen/types'
import type { Floor, Task } from '../save/schema'
import { lead, type Lead } from './lead'
import type { Plan } from './plan'
import type { survey } from './survey'

// A four-room block has one clue room on Subtle and two on Clear.
export function clueRoom(seed: number, p: Floor, mode: string) {
  const x = Math.floor(p.x / SIZE),
    z = Math.floor(p.z / SIZE)
  if (mode === 'None' || (!p.level && !p.storey && !x && !z)) return false
  const roll = hash(hash(seed, p.level, p.storey), Math.floor(x / 2), Math.floor(z / 2))
  const position = (x & 1) + 2 * (z & 1)
  return ((position + roll) & 3) < (mode === 'Clear' ? 2 : 1)
}

// Steer toward the next crossing or search area. Keep the printed fragment
// short, on the reachable side of obstacles and well short of the destination.
export function fragment(nav: Navigation, p: Floor, goal: Point, clear: boolean) {
  const d = distance(p, goal)
  if (d < 10) return []
  nav.sync()
  const scale = Math.min(1, 17 / d)
  const end = { x: p.x + (goal.x - p.x) * scale, z: p.z + (goal.z - p.z) * scale }
  const route = nav.route(p, end, 0.25, 320, 0, (_, b) => nav.flooded(b))
  if (!route.length || distance(route.at(-1)!, goal) > d - 4) return []
  const spots: Point[] = []
  let a: Point = p,
    walked = 0,
    next = 4
  for (const b of route) {
    const length = distance(a, b)
    if (!length) continue
    for (; next <= walked + length; next += 0.5) {
      if (next > 11) return spots
      const t = (next - walked) / length
      const q = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
      if (
        distance(q, goal) < 6.6 ||
        distance(p, q) < 3.6 ||
        !nav.clear(q, q, 0.49) ||
        nav.space.water?.sample(q.x, q.z).depth ||
        terrain(nav.space.seed, p.level, q.x, q.z, p.storey) !== 0
      )
        continue
      spots.push(q)
      if (!clear || spots.length === 2) return spots
      next += 4
    }
    walked += length
    a = b
  }
  return spots
}

export class RoomHints {
  current?: Lead
  spots: Point[] = []
  private last = ''
  private room = ''
  private seen = new Set<string>()
  private nextCue = 0

  update(
    nav: Navigation,
    plan: Plan,
    task: Task,
    p: Floor,
    status: ReturnType<typeof survey>,
    mode: string,
    seconds: number,
    active: boolean,
  ) {
    const seed = nav.space.seed,
      step = plan.steps[task.step]
    const state = [
      seed,
      p.level,
      p.storey,
      task.kind,
      task.difficulty,
      task.step,
      mode,
      step?.door ? status.left : 0,
    ].join('/')
    const key = at(p.x, p.z)
    if (state !== this.last) {
      this.last = state
      this.spots = []
      this.seen.clear()
      this.room = ''
    }
    if (this.room !== key) {
      this.room = key
      const old = this.current?.goal
      this.current = lead(seed, plan, task, p, status, mode)
      const goal = this.current?.goal
      if (old && (!goal || distance(old, goal) > 1)) {
        this.spots = []
        this.seen.clear()
      }
    }
    const focus = this.current
    if (!focus || !active || this.seen.has(key) || !nav.tile(p)) return
    this.seen.add(key)
    if (this.seen.size > 128) this.seen.delete(this.seen.values().next().value!)
    if (!clueRoom(seed, p, mode)) return
    if (focus.goal) {
      const marks = fragment(nav, p, focus.goal, mode === 'Clear').filter((q) =>
        this.spots.every((b) => distance(b, q) > 3),
      )
      if (marks.length)
        this.spots = [...this.spots, ...marks].filter((b) => distance(p, b) < 32).slice(-8)
    }
    if (seconds < this.nextCue || seconds < 14 || (focus.goal && distance(p, focus.goal) < 7))
      return
    this.nextCue = seconds + (mode === 'Clear' ? 28 : 52)
    return mode === 'Clear' ? focus.action + ' ' + focus.clue : focus.clue
  }
}
