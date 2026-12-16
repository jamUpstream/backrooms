import { distance, type Point } from '../ai/navigation'
import { hash, SPAWN, type Level } from '../gen/types'
import { floorName, ladderFace, mouth, passageAt, terrain, type Link } from '../gen/routes'
import { sublevel } from '../gen/sublevels'
import { kinds, type Kind, type Floor } from '../save/schema'
import { field } from './route'
export type Stop = Floor & {
  label: string
  path: Point[]
  link?: Link
  approach?: Point
  door: boolean
  passage?: Point[]
  via?: { link: Link; approach: Point; path: Point[] }
}
export type Plan = { kind: Kind; steps: Stop[] }
export const pick = (seed: number) => kinds[hash(seed, 602, 113) % 3]
export const approach = (l: Link) => {
  if (l.kind === 'ladder') return { x: l.x, z: l.z + ladderFace(l) * 1.41 }
  const m = mouth(l)
  return { x: m.x, z: m.z + (l.returns ? -0.82 : l.kind === 'stairs' ? 0.57 : 0.36) * l.side }
}
function candidates(
  seed: number,
  level: Level,
  from: Point,
  deep: boolean,
  minimum: number,
  radius: number,
) {
  const cx = Math.floor(from.x / 12),
    cz = Math.floor(from.z / 12)
  const links: Link[] = []
  for (let i = cx - radius; i <= cx + radius; i++)
    for (let j = cz - radius; j <= cz + radius; j++) {
      const l = passageAt(seed, i, j, level)
      if (!l || l.kind === 'drop' || l.kind === 'vent' || l.returns || distance(from, l) < minimum)
        continue
      if (deep ? !l.storey || !sublevel(level, l.storey) : l.storey !== undefined || l.to < 2)
        continue
      const back = passageAt(seed, i, j, l.to, l.storey)
      if (back?.to !== level || back.kind !== l.kind) continue
      links.push(l)
    }
  return links.sort((a, b) => distance(from, a) - distance(from, b))
}
function item(
  n: ReturnType<typeof field>,
  seed: number,
  level: Level,
  storey: number,
  near: Point,
) {
  const x = Math.floor(near.x / 12) * 12,
    z = Math.floor(near.z / 12) * 12
  for (let i = 0; i < 100; i++) {
    const k = (i * 37 + (hash(seed, level, storey) % 100)) % 100
    const q = { x: x + 1.125 + (k % 10), z: z + 1.125 + Math.floor(k / 10) }
    if (
      distance(q, SPAWN) > 61 &&
      distance(q, near) > 1.6 &&
      n.walk(q) &&
      n.clear(q, 0.52) &&
      terrain(seed, level, q.x, q.z, storey) === 0
    )
      return q
  }
}
function doorway(
  n: ReturnType<typeof field>,
  level: Level,
  storey: number,
  seed: number,
  anchor: Point,
) {
  for (const b of n.walls) {
    if (b.a || b.w < 1.64 || (b.h ?? 0) < 2.18 || b.shelter || b.gate || b.prop) continue
    for (let i = 0; i < 12; i++) {
      const x = b.x + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.67,
        z = b.z + b.d / 2 + 0.042
      if (
        Math.abs(x - b.x) > b.w / 2 - 0.78 ||
        distance({ x, z }, anchor) > 12 ||
        distance({ x, z }, SPAWN) < 61
      )
        continue
      const q = { x, z: z + 1.08 }
      if (!n.walk(q) || !n.clear(q, 0.74, 0.24) || terrain(seed, level, x, z + 1, storey) !== 0)
        continue
      return { x, z, level, storey, label: 'Exit door', door: true, path: n.path(q) }
    }
  }
}
export function generate(seed: number, kind: Kind = pick(seed), difficulty = 1): Plan {
  const deep = kind === 'Deep descent'
  function leg(level: Level, storey: number, from: Point, stage: number): Stop[] | undefined {
    const label = deep
      ? 'Service keycard'
      : (kind === 'Signal' ? 'Telephone ' : 'Fuse ') + (stage + 1)
    if (stage === 2) {
      for (const [i, j] of [
        [0, 0],
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
        [0, 2],
        [0, -2],
      ]) {
        const at = { x: from.x + i * 12, z: from.z + j * 12 }
        const n = field(seed, level, storey, from, at)
        const door = doorway(n, level, storey, seed, at)
        if (!door) continue
        if (deep) return [door]
        const q = item(n, seed, level, storey, at)
        if (q && distance(q, door) > 2)
          return [{ ...q, level, storey, label, path: n.path(q), door: false }, door]
      }
      return
    }
    for (const radius of [12, 20, 32]) {
      const list = candidates(
        seed,
        level,
        from,
        deep && stage === 1,
        stage === 0 ? 64 + 12 * difficulty : deep ? 0 : 26 + 10 * difficulty,
        radius,
      )
      for (const l of list) {
        if (distance(l, SPAWN) < 61) continue
        const to = approach(l)
        const n = field(seed, level, storey, from, to)
        if (!n.walk(to) || !n.clear(to, 0.237)) continue
        const q = deep && stage === 1 ? undefined : item(n, seed, level, storey, to)
        if (!q && !(deep && stage === 1)) continue
        const back = passageAt(seed, Math.floor(l.x / 12), Math.floor(l.z / 12), l.to, l.storey)!
        const next = leg(l.to, l.storey ?? 0, approach(back), stage + 1)
        if (!next) continue
        const route = { link: l, approach: to }
        if (!q) {
          next[0].via = { ...route, path: n.path(to) }
          return next
        }
        return [
          {
            ...q,
            label,
            level,
            storey,
            door: false,
            path: n.path(q),
            ...route,
            passage: n.path(to),
          },
          ...next,
        ]
      }
    }
  }
  const steps = leg(0, 0, SPAWN, 0)
  if (!steps) throw Error('No checked passage for world ' + seed)
  return { kind, steps }
}
export function validate(seed: number, kind: Kind = pick(seed), difficulty = 1) {
  const { steps } = generate(seed, kind, difficulty)
  const links = steps.flatMap((s) => [s.link, s.via?.link]).filter((l): l is Link => !!l)
  return (
    steps.length === (kind === 'Deep descent' ? 2 : 4) &&
    steps.at(-1)!.door &&
    links.length === 2 &&
    links.every(
      (l) =>
        l.kind !== 'drop' &&
        passageAt(seed, Math.floor(l.x / 12), Math.floor(l.z / 12), l.level)?.to === l.to,
    ) &&
    steps.every(
      (s) =>
        distance(s, SPAWN) > 60 &&
        s.path.length &&
        (!s.passage || s.passage.length) &&
        (!s.via || s.via.path.length),
    ) &&
    (kind === 'Deep descent'
      ? !!sublevel(steps[1].level, steps[1].storey)
      : new Set(steps.slice(0, 3).map((s) => s.level)).size === 3)
  )
}
export const place = (s: Stop) => floorName(s.level, s.storey)
