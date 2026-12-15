import type { Kind } from './encounters'
import type { Navigation, Point } from '../ai/navigation'
import { hash } from '../gen/types'

// The radius encloses the animated silhouette in plan, including swinging feet.
// Height is a conservative bound in metres. Normal Watchers can stoop under headers.
export const radius = (k: Kind) =>
  k === 'wick'
    ? 0.79
    : k === 'bell'
      ? 0.57
      : k === 'listener'
        ? 0.685
        : k === 'sitter'
          ? 0.59
          : k === 'dark'
            ? 0.495
            : k === 'watcher' || k === 'passerby'
              ? 0.515
              : 0.41
export function standard(k: Kind, seed: number) {
  const y = 0.972 + (seed % 95) * 0.00045
  const height =
    k === 'watcher'
      ? 2.28
      : k === 'listener'
        ? 0.64
        : k === 'dark'
          ? 1.93
          : k === 'sitter'
            ? 1.5
            : 1.91
  return { x: 1, y, z: 1, height: height * y, clearance: 0, radius: radius(k), large: false }
}
export type Form = ReturnType<typeof standard>

export function listenerForm(seed: number, x: number, y = x, z = x): Form {
  const radius = Math.max(
    0.685 * Math.min(x, z),
    Math.hypot(0.49 * x, 0.33 * z),
    Math.hypot(0.37 * x, 0.63 * z),
  )
  return { ...standard('listener', seed), x, y, z, radius, height: 0.64 * y, large: x > 1.3 }
}

// Independent hash channel. Choosing a build must not advance either the room
// stream or an actor's decisions. Once chosen, the form stays fixed for life.
export function buildFor(nav: Navigation, q: Point, k: Kind, seed: number): Form {
  const ordinary = standard(k, seed)
  const city = nav.space.level === 10
  const ceiling = city ? 13 : (nav.tile(q)?.h ?? 0)
  const roll = hash(seed, 81, 117) / 4294967296
  const u = hash(seed, 82, 117) / 4294967296
  if (k === 'listener') {
    if (roll >= 0.73) return listenerForm(seed, 0.61 + 0.25 * u)
    if (roll >= 0.36) return ordinary
    const x = 1.65 + 0.88 * u,
      y = 1.31 + 0.65 * u,
      z = 1.16 + 0.29 * u
    const form = listenerForm(seed, x, y, z)
    return nav.clear(q, q, form.radius) ? form : ordinary
  }
  const statue = k === 'standing'
  if (!statue && k !== 'dark' && k !== 'watcher') return ordinary
  if (roll >= (statue && ceiling >= 5 ? 0.61 : 0.39)) return ordinary
  const base = statue ? 1.91 : k === 'watcher' ? 2.28 : 1.93
  const limit = statue
    ? city
      ? 8.3 + u * 4.4
      : 5 + u * 3.75
    : k === 'dark'
      ? 3.1 + u * 2.3
      : 3.28 + u * 1.22
  const desired = Math.min(limit, ceiling - 0.24 - 0.18 * u)
  for (const height of [desired, 10.6, 9.2, 7.6, 5.8, 4.37, 3.05, 2.65]) {
    if (height > desired || height < (k === 'watcher' ? 2.61 : 2.42)) continue
    const y = height / base
    const x = Math.pow(y, statue ? 0.555 : k === 'dark' ? 0.91 : 0.58)
    const z = Math.pow(y, 0.54)
    const radius = k === 'watcher' ? 0.61 * x : statue ? 0.46 * x : ordinary.radius * x
    const clearance = height + 0.06
    if (nav.clear(q, q, radius, 0, clearance))
      return { x, y, z, radius, height, clearance, large: true }
  }
  return ordinary
}
