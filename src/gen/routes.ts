import { reserved } from './halls/layout'
import { sublevel, deckLabel, type Sublevel } from './sublevels'
import { hash, SIZE, SPAWN, random, type Level } from './types'
export const names = [
  'Yellow Rooms',
  'Pool Rooms',
  'Office Blocks',
  'Parking Garage',
  'Habitable Zone',
  'Pipe Dreams',
  'Electrical Station',
  'Abandoned Office',
  'Terror Hotel',
  'Lights Out',
  'Endless City',
]
export const kinds = ['vent', 'ladder', 'stairs', 'door', 'wall', 'drop', 'lift'] as const
export type Passage = (typeof kinds)[number]
export const STAIRS = { x: 9, z: 8.15, count: 14, run: 0.34, rise: 0.17, width: 2.35 }
// The upper deck has an 18 cm edge above the clear opening at mid-flight.
export const stairDrop = STAIRS.count * STAIRS.rise
export const stairHeadroom = stairDrop - 0.18
export const heights = [3.3, 3.65, 2.97, 2.65, 7.2, 2.54, 3.32, 3.37, 3.06, 2.83, 5.6]
export const wings = [
  'arcade',
  'atrium',
  'manila',
  'shafts',
  'colonnade',
  'shutters',
  'blackout',
  'showroom',
  'pitfield',
] as const
export type Wing = SpecialWing | 'classic'
export type SpecialWing = (typeof wings)[number]
export const wingNames: Record<SpecialWing, string> = {
  arcade: 'Arched counter',
  atrium: 'Atrium',
  manila: 'Manila room',
  shafts: 'Shaft hall',
  pitfield: 'Pit field',
  colonnade: 'Colonnade',
  shutters: 'Shuttered shops',
  blackout: 'Red corridor',
  showroom: 'Showroom',
}
const showcase: Record<SpecialWing, [number, number]> = {
  arcade: [-1, 0],
  atrium: [1, 0],
  manila: [0, 1],
  colonnade: [0, -2],
  shafts: [0, -3],
  showroom: [-1, -1],
  shutters: [1, -1],
  blackout: [0, -4],
  pitfield: [1, -5],
}
// Keep all traversal cells and existing pits on their original coordinates.
export function wing(seed: number, x: number, z: number): Wing {
  if (reserved(seed, x, z)) return 'classic'
  if (internalSlot(x, z) || pit(seed, x, z) || junction(seed, x, z)) return 'classic'
  if (seed === 2417 && x >= -1 && x <= 1 && z >= -4 && z <= 1) {
    const featured = wings.find((id) => showcase[id][0] === x && showcase[id][1] === z)
    if (featured) return featured
  }
  if (seed === 2417 && x === 1 && z === -5) return 'pitfield'
  if (!x && !z) return 'classic'
  const n = hash(seed ^ 0x5e76, x, z)
  if (n % 100 >= 42) {
    if (x && !((x + z) & 1) && n % 100 < 48 && Math.hypot(x * SIZE, z * SIZE) > 66)
      return 'pitfield'
    return 'classic'
  }
  // Adjacent cells never select the same special layout.
  return wings[2 * ((n >>> 12) % 4) + ((x + z) & 1)]
}
// The offset counters and table can face either side. Share their orientation with the jump camera.
export function featureSide(seed: number, x: number, z: number, area: 'arcade' | 'manila') {
  const roll = random(hash(seed ^ 0x6b3e, x, z))()
  return (area === 'arcade' ? roll < 0.5 : roll > 0.5) ? -1 : 1
}
// Find a real instance in the active seed without generating terrain or changing the layout.
export function wingLocation(seed: number, id: SpecialWing) {
  const spot = (cx: number, cz: number) => ({ x: cx * SIZE + SPAWN.x, z: cz * SIZE + SPAWN.z })
  if (seed === 2417) return spot(...showcase[id])
  for (let r = 1; r <= 32; r++) {
    for (let i = -r; i < r; i++) {
      if (wing(seed, i, -r) === id) return spot(i, -r)
      if (wing(seed, r, i) === id) return spot(r, i)
      if (wing(seed, -i, r) === id) return spot(-i, r)
      if (wing(seed, -r, -i) === id) return spot(-r, -i)
    }
  }
  return undefined
}
// Nearby environments share infrastructure. An entry equal to the source
// represents a fall to a lower storey of that same environment.
const below: Level[][] = [
  [1, 1, 3, 4, 7, 0],
  [1, 5, 4, 3],
  [7, 4, 3, 2],
  [4, 5, 6, 1, 3],
  [3, 6, 5, 4],
  [6, 1, 4, 5],
  [5, 3, 4, 6],
  [2, 0, 4, 7],
  [7, 0, 1, 8],
  [4, 5, 6, 9],
  [3, 5, 6, 4, 10],
]
export function landing(
  seed: number,
  i: number,
  j: number,
  code: number,
  source: Level,
  storey: number,
) {
  const options = below[source]
  const level =
    seed === 2417 && !source && !i && j === -5
      ? 1
      : options[hash(code, source, 183) % options.length]
  return {
    level,
    storey: storey - Number(level === source),
    x: 6,
    z: SIZE * (((code >>> 7) % 17) - 8) + 7 + ((code >>> 16) % 300) / 100,
  }
}
export function shaftOpening(seed: number, i: number, j: number, storey = 0) {
  const code = hash(seed ^ 495, i, j)
  const x = code % 4 < 2 ? 3.13 : 8.87,
    z = code % 2 ? 8.88 : 3.12
  if (Math.hypot(i * SIZE + x - SPAWN.x, j * SIZE + z - SPAWN.z) < 53) return
  return {
    x,
    z,
    landing: landing(seed, i, j, code, 0, storey),
  }
}
export function openPit(root: number, i: number, j: number, level: Level, storey = 0) {
  if (reserved(root, i, j)) return
  const seed = floorSeed(root, storey)
  if (!level) return wing(seed, i, j) === 'shafts' ? shaftOpening(seed, i, j, storey) : undefined
  const code = hash(seed ^ (0x414d + level * 173), i, j)
  if (
    code % 29 !== 0 ||
    !i ||
    passageAt(root, i, j, level, storey) ||
    (level < 4 && pit(seed, i, j))
  )
    return
  const x = code & 256 ? 3 : 9,
    z = 5.7
  if (Math.hypot(i * SIZE + x - SPAWN.x, j * SIZE + z - SPAWN.z) < 55) return
  return { x, z, fatal: (code >>> 9) % 5 === 0, landing: landing(seed, i, j, code, level, storey) }
}
export function ceiling(seed: number, x: number, z: number, l: Level) {
  const n = hash(seed ^ 31, x, z)
  if (!l) {
    switch (wing(seed, x, z)) {
      case 'atrium':
        return 9.35
      case 'colonnade':
        return 4.98
      case 'arcade':
        return 3.08
      case 'showroom':
        return 2.73
      case 'manila':
        return 2.81
      case 'shutters':
        return 3.65
      case 'pitfield':
        return 4.18
      case 'shafts':
        return 3.75
      case 'blackout':
        return 2.52
      default:
        return !x && !z ? 3.44 : [2.48, 2.66, 2.96, 3.24, 3.39, 3.62, 3.85, 4.35][n % 8]
    }
  }
  return heights[l] + (l === 4 || l === 10 ? 0 : (n % 4) * (l === 3 || l === 5 ? 0.07 : 0.16))
}
export function district(seed: number, u: number, v: number) {
  const n = hash(seed ^ 826, u, v)
  return { x: 5 * u + (u === 0 ? 0 : (n % 3) - 1), z: 5 * v + (v === 0 ? 0 : ((n >>> 6) % 3) - 1) }
}
export function junction(seed: number, x: number, z: number) {
  const spot = district(seed, Math.round(x / 5), Math.round(z / 5))
  // Measure to the closest point of the entire cell, including its near edge.
  return (
    x === spot.x &&
    z === spot.z &&
    Math.hypot(Math.max(0, Math.abs(x * SIZE) - 6), Math.max(0, Math.abs(z * SIZE - 4.95) - 6)) >=
      50
  )
}
export const pit = (seed: number, x: number, z: number) =>
  !junction(seed, x, z) && ((x === 0 && z === -1) || hash(seed ^ 42, x, z) % 16 === 0)
export interface Link {
  kind: Passage
  level: Level
  to: Level
  x: number
  z: number
  side: number
  code: number
  offset: number
  storey?: number
  // Additional shaft length belongs to the lower cell, above its ceiling.
  extension?: number
  returns?: boolean
}
export const ladderFoot = 0.24
export const rungSpacing = 0.292
export const rungDepth = 0.611

// Offset the long runs in their service shaft. A straight grip zone at each
// end keeps both mounting positions centred on the opening.
export function ladderShift(l: Link, y: number) {
  if (!l.extension || l.extension < 4) return 0
  const h = Math.abs(l.offset)
  return (
    Math.max(0, Math.min(1, (y - 0.92) / 1.4, (h - 0.92 - y) / 1.4)) * (l.code & 1 ? 0.31 : -0.31)
  )
}
export function ladderFace(l: Link) {
  if (l.storey === undefined) return l.level < l.to ? 1 : -1
  return Math.abs(l.storey) > Math.abs(l.storey - l.side) ? 1 : -1
}
// Both sides derive the same profile from the shared pair. Keep the north/south
// and east/west demonstration routes as short, straight connectors.
function routeShape(l: Link, i: number, j: number): Link {
  if (!i || !j) return l
  const n = hash(
    l.code,
    Math.min(l.level, l.to),
    l.storey === undefined ? 678 : Math.min(l.storey, l.storey - Math.sign(l.offset)),
  )
  if (l.kind === 'stairs' && n % 5 < 2) l.returns = true
  if (l.kind === 'ladder' && n % 5 < 3) {
    l.extension = [2.92, 4.38, 5.84][(n >>> 5) % 3]
    l.offset += l.side * l.extension
  }
  return l
}
export const TURN = { x: 1.6, width: 1.4, entry: 1.02, end: 3.4, back: 5.04, rise: 0.14, run: 0.34 }
export function stairFloor(side: number, dx: number, u: number) {
  if (u < -0.1 || u > TURN.back || dx < -0.7 || dx > TURN.x + 0.7) return 0
  const steps =
    dx > TURN.x / 2
      ? Math.max(0, Math.min(7, (u - TURN.entry) / TURN.run))
      : 17 - Math.min(10, Math.max(0, u / TURN.run))
  return steps === 0 ? 0 : -side * TURN.rise * steps
}
// At a given spot split the eleven floors into five pairs and one uninterrupted room.
// Prime modulus ensures every non-zero stride permutes the full set.
export function link(
  seed: number,
  i: number,
  j: number,
  level: Level,
  root = seed,
): Link | undefined {
  if (reserved(root, i, j)) return
  if (!junction(seed, i, j)) return
  const code = hash(seed ^ 0x785b, i, j),
    stride = 1 + ((code >>> 8) % 10)
  const floor = (k: number) => (((code % 10) + 1 + ((k + 1) % 11) * stride) % 11) as Level
  let rank = 0
  while (floor(rank) !== level) rank++
  if (rank === 10) return
  const pair = rank >> 1
  const kind = kinds[(hash(code, pair, 44) >>> 3) % 7]
  const side = kind === 'lift' ? 1 : rank % 2 ? -1 : 1
  const to = floor(rank ^ 1)
  const delta =
    kind === 'ladder'
      ? ceiling(seed, i, j, side === 1 ? level : to)
      : kind === 'drop'
        ? -ceiling(seed, i, j, side === 1 ? to : level)
        : kind === 'stairs'
          ? -4.76
          : 0
  return routeShape(
    { x: i * SIZE + 3, z: j * SIZE + 6, kind, to, level, side, offset: delta * side, code },
    i,
    j,
  )
}
// Storeys share a level identity. Adjacent ones differ in geometry and in the
// render tag used for portal clipping. The seed entered by the player stays fixed.
export const floorSeed = (seed: number, storey: number) =>
  storey === 0 ? seed : hash(seed ^ 0x1e09, storey, 731)
export const layerTag = (level: number, storey: number) => level + (storey & 1) * 16
export function floorName(level: Level, storey: number) {
  const area = sublevel(level, storey)
  return names[level] + (storey ? ' / ' + deckLabel(storey) : '') + (area ? ' / ' + area.name : '')
}
// Keep these slots outside the 3x3 region used by the district permutation.
function internalSlot(i: number, j: number) {
  return (
    (i === 0 && j === 2) ||
    (Math.abs(i) === 2 && j === 0) ||
    ((i - 2) % 5 === 0 && (j - 2) % 5 === 0)
  )
}
function internal(
  seed: number,
  i: number,
  j: number,
  level: Level,
  storey: number,
): Link | undefined {
  const first = i === 0 && j === -1 && level !== 0
  if (!first && !internalSlot(i, j)) return
  const code = hash(seed ^ (level * 0x599), i, j)
  // Each shaft pairs disjoint even/odd storeys, and other shafts pair the opposite way.
  const upAtGround = first
    ? level !== 3 && (level === 7 || !!(code & 8))
    : i === 0 || (j === 0 ? i > 0 : !!(code & 1))
  const up = upAtGround !== !!(storey & 1)
  const next = storey + (up ? 1 : -1)
  const kind = first
    ? level === 3 || level === 7 || code & 2
      ? 'stairs'
      : 'ladder'
    : i === 0
      ? 'ladder'
      : j === 0
        ? 'stairs'
        : hash(code, Math.min(storey, next), 84) % 5 < 3
          ? 'stairs'
          : 'ladder'
  const side = (kind === 'ladder') === up ? 1 : -1
  const rise =
    kind === 'stairs' ? 4.76 : ceiling(floorSeed(seed, Math.min(storey, next)), i, j, level)
  return routeShape(
    {
      x: i * SIZE + 3,
      z: j * SIZE + 6,
      level,
      to: level,
      kind,
      side,
      code,
      offset: up ? rise : -rise,
      storey: next,
    },
    i,
    j,
  )
}
export function passageAt(
  seed: number,
  i: number,
  j: number,
  level: Level,
  storey = 0,
): Link | undefined {
  if (reserved(seed, i, j)) return
  return internal(seed, i, j, level, storey) ?? link(floorSeed(seed, storey), i, j, level, seed)
}
export function sectionPattern(area: Sublevel, seed: number, x: number, z: number) {
  return (
    (!x && !z) ||
    area.key === 'electro' ||
    area.key === 'snack' ||
    hash(seed ^ 0x72a, x, z) % 5 !== 0
  )
}
export function bathPlan(seed: number, x: number, z: number) {
  return !x && !z ? 0 : hash(seed ^ 0x301, x, z) % 4
}
// A reserved stair pit can occupy the origin on some seeds. Find a
// representative room along the same traversable axis without altering it.
export function sectionLanding(root: number, area: Sublevel) {
  const { level, storey } = area
  const seed = floorSeed(root, storey)
  for (let i = 0; i < 96; i++) {
    const z = i % 2 === 0 ? i / 2 : -(i + 1) / 2
    if (passageAt(root, 0, z, level, storey) || (level < 4 && pit(seed, 0, z))) continue
    if (level === 0 && wing(seed, 0, z) !== 'classic') continue
    if (level === 1 && bathPlan(seed, 0, z) !== 0) continue
    if (sectionPattern(area, seed, 0, z)) return { x: SPAWN.x, z: SPAWN.z + SIZE * z }
  }
  return SPAWN
}
export function nearest(seed: number, x: number, z: number, level: Level, max = 25, storey = 0) {
  let best: Link | undefined
  const cx = Math.floor(x / SIZE),
    cz = Math.floor(z / SIZE)
  const range = Math.ceil(max / SIZE)
  for (let i = cx - range; i <= cx + range; i++)
    for (let j = cz - range; j <= cz + range; j++) {
      if (reserved(seed, i, j)) continue
      const candidate = internal(seed, i, j, level, storey)
      if (!candidate) continue
      const d = Math.hypot(candidate.x - x, candidate.z - z)
      if (d < max) {
        best = candidate
        max = d
      }
    }
  const pattern = floorSeed(seed, storey)
  const u = Math.round(x / 60),
    v = Math.round(z / 60)
  for (let i = u - 1; i <= u + 1; i++)
    for (let j = v - 1; j <= v + 1; j++) {
      const pos = district(pattern, i, j),
        l = link(pattern, pos.x, pos.z, level, seed)
      if (!l || reserved(seed, pos.x, pos.z)) continue
      const d = Math.hypot(l.x - x, l.z - z)
      if (d < max) {
        best = l
        max = d
      }
    }
  return best
}
export function terrain(seed: number, level: Level, x: number, z: number, storey = 0) {
  const i = Math.floor(x / SIZE),
    j = Math.floor(z / SIZE)
  if (reserved(seed, i, j)) return 0
  const dx = x - i * SIZE - 3,
    local = z - j * SIZE
  if (dx < -STAIRS.width / 2 || dx > TURN.x + 0.7) return 0
  const l = passageAt(seed, i, j, level, storey)
  if (l?.returns) return stairFloor(l.side, dx, (local - 6) * l.side)
  if (Math.abs(dx) > STAIRS.width / 2) return 0
  if (l?.kind === 'stairs' && (local - 6) * l.side >= -0.12)
    return -l.side * Math.max(0, Math.min(2.38, 2.38 - (local - 6) * l.side * 0.5))
  if (l || level >= 4 || !pit(floorSeed(seed, storey), i, j) || local < 1.9) return 0
  return 0 - Math.min(STAIRS.count, Math.max(0, (STAIRS.z - local) / STAIRS.run)) * STAIRS.rise
}
export function duct(l: Link) {
  const n = hash(l.code, l.side, 25),
    bend = (n % 3) - 1
  const cells = [
    [0, 0],
    [0, 1],
  ]
  if ((n >>> 7) % 3 === 0) {
    // Keep a solid cell between parallel runs so no corner can be cut.
    const b = bend || 1
    cells.splice(1, 1, [b, 0], [b, 1], [b, 2], [0, 2], [-b, 2])
  } else {
    if (bend) cells.push([bend, 1])
    if (bend || n & 16) cells.push([bend, 2])
  }
  return cells.map(([a, b]) => ({ x: l.x + a * 1.32, z: l.z + l.side * (b + 0.5) * 1.32 }))
}
export function mouth(l: Link) {
  if (l.returns) return { x: l.x + TURN.x, z: l.z + l.side * TURN.entry }
  if (l.kind === 'vent') {
    const cells = duct(l)
    return cells[cells.length - 1]
  }
  return { x: l.x, z: l.z + l.side * (l.kind === 'stairs' ? 4.76 : 1) }
}
