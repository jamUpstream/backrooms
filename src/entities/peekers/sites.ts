import { distance, heading, point, type Navigation, type Point } from '../../ai/navigation'
import type { Observer } from '../encounters'
import { hash, random, type Box, type Rect } from '../../gen/types'
import { nearest } from '../../gen/routes'
import type { Loose } from '../../gen/loose'
import { earth, type Piece } from '../../levels/motion/layout'

export const names = {
  smiler: 'Watcher Smiler',
  follower: 'Following Smiler',
  hunter: 'Hunting Smiler',
  spindle: 'Bacteria',
  heavy: 'The Heavy',
  leaning: 'The Leaning One',
  peeker: 'The Peeker',
  gripper: 'The Gripper',
  under: 'The Underneath',
  stretch: 'The Stretch',
  skipper: 'The Skipper',
  static: 'Static Walker',
  duplicate: 'The Duplicate',
  patch: 'Missing Patch',
}
export type Species = keyof typeof names
export const smile = (k: Species) => k === 'smiler' || k === 'hunter' || k === 'follower'
export const creature = (k: Species) => k === 'spindle' || k === 'heavy'
export const dangerous = (k: Species) =>
  k === 'skipper' || k === 'stretch' || k === 'hunter' || creature(k)
export const darkEnough = (f: Field, q: Point) => ambient(f, q) < 0.11
export const glitching = (k: Species) => ['static', 'duplicate', 'patch', 'skipper'].includes(k)
export const fixed = (k: Species) => ['peeker', 'gripper', 'under'].includes(k)
export type Site = Point & {
  y: number
  yaw: number
  wall?: Rect
  base?: number
  slit?: boolean
  source?: Loose | Piece
  escape?: Point
}
export type Field = { nav: Navigation; night?: number; exit?: Point }
export function ambient(f: Field, q: Point) {
  if (f.night === undefined) return f.nav.light(q)
  const lamp =
    Math.abs(Math.abs(q.x) - 3.88) < 3.35 &&
    [4, -4, -12, -20].some((z) => Math.hypot(Math.abs(q.x) - 3.88, q.z - z) < 3.35)
  return lamp ? 0.65 : 1 - f.night
}
export const floor = (f: Field, q: Point) =>
  f.night === undefined ? f.nav.ground(q) : earth(f.nav.space.seed, q.x, q.z)
export function sizeFor(seed: number) {
  const n = hash(seed, 17, 56) % 1000
  return n < 150
    ? 0.4 + n / 500
    : n >= 880
      ? 1.51 + ((n - 880) * 1.49) / 119
      : 0.7 + (n - 150) * 0.00081
}
export function dimensions(k: Species, s: number) {
  if (smile(k)) return { height: 1.46 + 0.48 * s, radius: 0.32 * s }
  if (k === 'heavy') return { height: 2.18 * s, radius: 0.79 * s }
  if (k === 'spindle') return { height: 2.79 * s, radius: 1.08 * s }
  if (k === 'duplicate') return { height: 0.92, radius: 0.8 }
  const h = k === 'under' ? 0.21 : k === 'patch' ? 0.04 : fixed(k) ? 0.96 : 2.5
  const r = k === 'under' ? 0.45 : k === 'patch' ? 1.1 : fixed(k) ? 0.79 : 0.62
  return { height: h * s, radius: r * s }
}
export function local(o: Point, a: number, x: number, z: number) {
  return { x: o.x + Math.cos(a) * x + Math.sin(a) * z, z: o.z - Math.sin(a) * x + Math.cos(a) * z }
}
export function inView(p: Observer, q: Point, r: number) {
  const c = p.camera ?? p
  return (
    (c.x - q.x) * Math.sin(p.yaw) + (c.z - q.z) * Math.cos(p.yaw) >=
    distance(c, q) * Math.cos(p.half + 0.12) - r
  )
}
export function reserved(f: Field, q: Point) {
  const { level, seed, storey } = f.nav.space
  if (f.exit && distance(f.exit, q) < 5) return true
  if (f.night !== undefined)
    return (Math.abs(q.x) < 3 && q.z < -26) || (Math.abs(q.x) < 22 && Math.abs(q.z + 60) < 17)
  const cell = f.nav.tile(q)
  if (!cell || cell.cuts.length || cell.solids.some((b) => b.duct || b.gate || b.fatal || b.plunge))
    return true
  return !!nearest(seed, q.x, q.z, level, 4.5, storey)
}

export function anchors(f: Field, k: Species, s: number, b: Rect) {
  const sites: Site[] = []
  const low = k === 'under',
    motion = f.night !== undefined
  const { kind, y } = b as Piece
  if (b.mobile !== undefined || b.guard || b.gate || b.duct || b.plunge || b.fatal) return sites
  const high = b.h ?? 0
  const box = b as Box
  const slit =
    low &&
    !motion &&
    y !== undefined &&
    b.d < 0.065 &&
    high > 1.9 &&
    y - high / 2 >= 0.019 &&
    y - high / 2 < 0.04 &&
    s <= 0.68
  if (
    !motion &&
    (box.pitch ||
      box.round ||
      box.arch ||
      box.sphere ||
      (box.profile && box.profile !== 'woodLeaf') ||
      box.swing)
  )
    return sites
  if (low) {
    if (
      !slit &&
      (motion
        ? !((kind === 'car' && s <= 1.5) || (kind === 'sofa' && s <= 0.52))
        : b.shelter !== 'desk' || s > 2.5)
    )
      return sites
    if (b.w < 0.94 * s + 0.22 || (!slit && b.d < 0.35 * s)) return sites
  } else {
    if (
      motion ? !['wall', 'flat'].includes(kind) : y === undefined || Math.abs(y - high / 2) > 0.07
    )
      return sites
    if (high < 1.31 * s || high < 1.06) return sites
  }
  for (let i = 0; i < 4; i++) {
    if (
      low &&
      (i % 2 || (b.deskFront && b.deskFront !== (i === 0 ? -1 : 1)) || (kind === 'sofa' && i === 0))
    )
      continue
    const w = i % 2 ? b.d : b.w,
      d = i % 2 ? b.w : b.d
    if (!low && (w < (k === 'gripper' ? 0.32 : 0.22) * s || d < 0.118 * s)) continue
    const yaw = b.a + (i * Math.PI) / 2
    const q = local(b, yaw, low ? 0 : -w / 2, -d / 2)
    const base = motion ? y : floor(f, q)
    if (!motion && Math.abs(base) > 0.06) continue
    if (motion && (y === 10 || Math.abs(floor(f, q) - base) > 0.07)) continue
    const upper =
      k === 'gripper' &&
      high > 2.7 * s &&
      hash(f.nav.space.seed, Math.round(q.x * 10), Math.round(q.z * 10)) % 5 === 0
    const height = low ? 0 : upper ? high - 0.54 * s : Math.min(high - 0.51 * s, 1.51 * s)
    const probe = local(q, yaw, low ? 0 : -0.27 * s, 0.18 * s)
    const r = (low ? 0.48 : 0.56) * s
    if (!f.nav.fits(probe, probe, r, base + height + (low ? 0.215 : 0.51) * s, b)) continue
    sites.push({ ...q, y: base + height, yaw, wall: b, base, slit })
  }
  return sites
}
export function ceiling(f: Field, q: Point, s: number) {
  const tile = f.nav.tile(q)
  if (
    !tile ||
    tile.cuts.some((c) => c.ceiling) ||
    tile.h > 10 ||
    tile.h < 2.79 * s ||
    !f.nav.fits(q, q, 1.08 * s, tile.h)
  )
    return
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      const other = f.nav.tile({ x: q.x + dx * 0.75 * s, z: q.z + dz * 0.75 * s })
      if (other?.h !== tile.h || other.cuts.some((c) => c.ceiling)) return
    }
  return tile.h
}
export type Support = 'ground' | 'ceiling'
export function findSite(
  f: Field,
  k: Species,
  p: Observer,
  seed: number,
  s: number,
  inspect = false,
  support: Support = 'ceiling',
): Site | undefined {
  const { nav } = f,
    rng = random(seed)
  const { height, radius } = dimensions(k, s)
  const hard = dangerous(k)
  const behind = (q: Point) => inspect || !inView(p, q, radius)
  if (fixed(k)) {
    let best = Infinity,
      selected: Site | undefined
    const cells = [...nav.space.tiles.values()].sort((a, b) => a.x - b.x || a.z - b.z)
    for (const tile of cells)
      for (const b of tile.solids) {
        const d = distance(p, b)
        if (d > 20 + Math.max(b.d, b.w) / 2) continue
        for (const q of anchors(f, k, s, b)) {
          const range = distance(p, q)
          if (k === 'peeker' && distance(p.camera ?? p, q) < 4 + radius) continue
          if (
            range < (k === 'peeker' ? 4 : k === 'gripper' ? 3.25 : 1.6) + radius ||
            range > 18 ||
            !behind(q)
          )
            continue
          const cam = local(q, q.yaw, 0, -1)
          const facing = ((p.x - q.x) * (cam.x - q.x) + (p.z - q.z) * (cam.z - q.z)) / range
          if (
            facing < 0.32 ||
            (k !== 'under' &&
              (p.x - q.x) * Math.cos(q.yaw) - (p.z - q.z) * Math.sin(q.yaw) < 0.14 * range)
          )
            continue
          const test = local(q, q.yaw, k === 'under' ? 0 : -0.1 * s, -0.09 * s)
          const score = range + rng() * 3
          if (score >= best || !nav.sight(p, test, Math.min(1.48, q.y + 0.1)) || reserved(f, q))
            continue
          best = score
          selected = q
        }
      }
    return selected
  }
  let source: Site['source']
  if (k === 'duplicate') {
    const choices: (Loose | Piece)[] = []
    for (const tile of nav.space.tiles.values()) {
      for (const { spec } of tile.moving?.props ?? [])
        if (
          distance(p, spec) < 19 &&
          (!spec.dimensions ||
            (Math.hypot(spec.dimensions[0], spec.dimensions[2]) < 1.54 &&
              spec.dimensions[1] < 1.68)) &&
          [
            'chair',
            'visitor',
            'carton',
            'case',
            'telephone',
            'bucket',
            'cone',
            'television',
          ].includes(spec.kind)
        )
          choices.push(spec)
      if (f.night !== undefined)
        for (const b of tile.solids)
          if ((b as Piece).kind === 'lamp' && distance(b, p) < 19) choices.push(b as Piece)
    }
    choices.sort((a, b) => distance(p, a) - distance(p, b) || a.x - b.x || a.z - b.z)
    if (!choices.length) return
    source = choices[hash(seed, 9, 27) % Math.min(choices.length, 4)]
  }
  let searches = 0
  for (let i = 0; i < 48; i++) {
    const d = hard
      ? 25.25 + radius + rng() * 2
      : smile(k)
        ? 9 + radius + rng() * 5
        : k === 'leaning'
          ? 15 + radius + rng() * 9
          : k === 'static'
            ? 10 + radius + rng() * 7
            : 4.4 + radius + rng() * 5
    const a = inspect
      ? p.yaw + (i % 2 ? -1 : 1) * i * 0.051
      : p.yaw + Math.PI + (rng() - 0.5) * 3.64
    const q = point(p, a, d)
    if (!behind(q) || !nav.tile(q) || distance(p.camera ?? p, q) < (hard ? 25 : 4) + radius)
      continue
    const base = floor(f, q)
    const y = base + (source?.kind === 'lamp' ? 4.65 : source ? 1.07 : 0.0)
    if (
      Math.abs(base) > (f.night === undefined ? 0.08 : 1.5) ||
      !nav.fits(q, q, radius, y + (source?.kind === 'lamp' ? 0.04 : height) + 0.04) ||
      reserved(f, q)
    )
      continue
    if (smile(k) && !darkEnough(f, q)) continue
    if (
      k === 'spindle' &&
      support === 'ceiling' &&
      (!darkEnough(f, q) || nav.space.level === 10 || !ceiling(f, q, s))
    )
      continue
    if (!nav.sight(p, q, 1.36) && ((k !== 'skipper' && k !== 'heavy') || inspect)) continue
    if (
      k === 'stretch' &&
      (ambient(f, q) > 0.045 || !nav.fits(q, point(q, heading(q, p), 12), radius, height))
    )
      continue
    if (k === 'static' && !nav.fits(q, point(q, heading(q, p), 2 * s), radius, height)) continue
    const escape = hard ? nav.escape(p, q) : undefined
    if (hard) {
      if (!escape) continue
      // Avoid repeated full searches for a spot behind an impassable wall.
      if (!nav.clear(q, p, radius, 0, height) && ++searches > 2) continue
      const route = nav.route(q, p, radius, 260, height)
      if (!route.length || distance(route[route.length - 1], p) > 1.45) continue
    }
    return { ...q, y, yaw: heading(q, p), source, escape }
  }
}
