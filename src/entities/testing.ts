import { attach } from '../ai/poolListener'
import { distance, heading, point, type Point } from '../ai/navigation'
import { hash } from '../gen/types'
import { Entity, type Kind, type Encounters } from './encounters'
import { occupied, planClimb } from '../ai/climb'
import { listenerForm, standard } from './scale'

export const specimens: Record<Kind, string> = {
  witness: 'The Witness',
  watcher: 'The Watcher',
  listener: 'The Listener',
  dark: 'The Dark Thing',
  standing: 'Standing Room',
  sitter: 'The Sitter',
  passerby: 'The Passerby',
  drifter: 'Lantern Drifter',
  crawler: 'Ceiling Crawler',
  echo: 'The Echo',
  wick: 'The Wick',
  bell: 'The Bell',
}

export function clearTest(system: Encounters) {
  system.list = system.list.filter((e) => !e.test)
}

// Manual tests intentionally bypass the natural off-camera and rarity rules.
// Search in a narrow fan, preferring the requested distance and centre line.
export function spawnTest(
  system: Encounters,
  from: Point & { yaw: number },
  kind: Kind,
  range: number,
  hold: boolean,
  size = 1,
  climb = false,
  pair = false,
) {
  if (system.mode === 'off') return
  const { nav, space } = system
  nav.sync()
  const seed = hash(
    space.seed ^ 0xd270,
    space.level + space.storey * 41,
    Object.keys(specimens).indexOf(kind),
  )
  const form = kind === 'listener' && size !== 1 ? listenerForm(seed, size) : standard(kind, seed)
  const others = system.list.filter((o) => !o.test)
  const closeUp = hold && range === 3 && !pair && !climb && kind !== 'crawler'
  const minRange = closeUp ? 3 : 5
  const candidates: Point[] = []
  if (kind === 'crawler') {
    for (const tile of space.tiles.values())
      for (const lamp of tile.lamps) {
        if (lamp.power > 0.15 && lamp.y > 2.1 && Math.cos(heading(from, lamp) - from.yaw) > 0.91)
          candidates.push(lamp)
      }
    candidates.sort(
      (a, b) => Math.abs(distance(from, a) - range) - Math.abs(distance(from, b) - range),
    )
  } else {
    for (let i = 0; i <= 22; i++) {
      const d = range + (i % 2 ? 1 : -1) * Math.ceil(i / 2)
      if (d < minRange || d > 16) continue
      for (const off of [0, 0.065, -0.065, 0.14, -0.14, 0.24, -0.24, 0.32, -0.32])
        candidates.push(point(from, from.yaw + off, d))
    }
  }
  function clearSpot(q: Point) {
    const d = distance(from, q)
    const eye = kind === 'listener' ? 0.38 : kind === 'sitter' ? 0.95 : 1.35
    return !(
      d < minRange - 0.01 ||
      d > 16.01 ||
      !nav.clear(q, q, form.radius, 0, form.height) ||
      Math.abs(nav.ground(q)) > 0.51 ||
      !nav.clear(from, q, 0.09, eye) ||
      system.list.some((e) => !e.test && distance(q, e) < form.radius + e.form.radius + 0.24)
    )
  }
  for (const middle of candidates) {
    if (pair && kind === 'listener' && !climb) {
      const axis = heading(from, middle) + Math.PI / 2
      const offset = form.radius + 0.26
      const left = point(middle, axis, -offset),
        right = point(middle, axis, offset)
      if (!clearSpot(left) || !clearSpot(right)) continue
      const a = new Entity(kind, left, seed, form)
      const b = new Entity(kind, right, hash(seed, 1, 2), { ...form })
      if (occupied(a, a, others) || occupied(b, b, others)) continue
      for (const actor of [a, b]) {
        attach(nav, actor)
        actor.yaw = heading(actor, from)
        actor.test = hold ? 'hold' : 'live'
      }
      clearTest(system)
      system.list.push(a, b)
      return a
    }
    const q = middle
    if (!clearSpot(q)) continue
    const e = new Entity(kind, q, seed, form)
    e.yaw = heading(q, from)
    if (occupied(e, q, others)) continue
    if (kind === 'listener' && climb) {
      const run = planClimb(nav, e, others)
      if (!run || distance(from, run.wall) < 4.99 || !nav.sight(from, run.wall, 1.47)) continue
      e.climb = run
      e.nextClimb = 24
      e.yaw = run.yaw
      run.aligned = true
      if (hold) run.progress = run.length / 2
    }
    if (!climb) attach(nav, e)
    if (kind === 'standing' && !closeUp) e.yaw += Math.PI
    if (!hold && (kind === 'passerby' || kind === 'crawler' || kind === 'drifter')) {
      const cross = heading(from, q) + Math.PI / 2
      const dest = [cross, cross - Math.PI, cross + 1.3, cross - 4.44]
        .map((a) => point(q, a, kind === 'passerby' ? 3.7 : 2.1))
        .find((p) => nav.clear(q, p, form.radius, 0, form.height))
      if (!dest) continue
      e.aim(dest)
      e.yaw = heading(q, dest)
    }
    e.test = hold ? 'hold' : 'live'
    clearTest(system)
    system.list.push(e)
    return e
  }
}
