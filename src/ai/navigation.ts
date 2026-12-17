import { overhangs, type Overhang } from './headroom'
import { type Box, type Rect, type Level, type Lamp, type Cut, SIZE } from '../gen/types'
import { terrain } from '../gen/routes'
import { poolDepth } from '../gen/pool'
export type Point = { x: number; z: number }
export type Cell = Point & {
  boxes?: Box[]
  moving?: { props: { spec: import('../gen/loose').Loose }[] }
  overhead?: Overhang[]
  solids: Rect[]
  lamps: Lamp[]
  cuts: Cut[]
  h: number
}
export type Space = {
  water?: import('../water/volumes').Waters
  seed: number
  level: Level
  storey: number
  tiles: ReadonlyMap<string, Cell>
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const point = (a: Point, yaw: number, d: number) => ({
  x: a.x - Math.sin(yaw) * d,
  z: a.z - Math.cos(yaw) * d,
})
export const heading = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z)
export const at = (x: number, z: number) => Math.floor(x / SIZE) + ',' + Math.floor(z / SIZE)

// Sweep a disc conservatively against an oriented rectangle, including its corners.
export function intersects(a: Point, b: Point, w: Rect, r: number) {
  const c = Math.cos(w.a),
    s = Math.sin(w.a)
  const x = (a.x - w.x) * c - (a.z - w.z) * s,
    z = (a.x - w.x) * s + (a.z - w.z) * c
  const u = 1 / ((b.x - a.x) * c - (b.z - a.z) * s || 1e-10),
    v = 1 / ((b.x - a.x) * s + (b.z - a.z) * c || 1e-10)
  const dx = w.w / 2 + r,
    dz = w.d / 2 + r
  const x1 = (-dx - x) * u,
    x2 = (dx - x) * u,
    z1 = (-dz - z) * v,
    z2 = (dz - z) * v
  return (
    Math.max(0, Math.min(x1, x2), Math.min(z1, z2)) <=
    Math.min(1, Math.max(x1, x2), Math.max(z1, z2))
  )
}
type Node = Point & { g: number; score: number; parent?: Node }
export class Navigation {
  constructor(public space: Space) {}
  private bins = new Map<string, Rect[]>()
  private roofs = new Map<string, Overhang[]>()
  private last = new Map<string, Cell>()
  reset() {
    this.bins.clear()
    this.roofs.clear()
    this.last.clear()
  }
  sync() {
    const cells = this.space.tiles
    if (cells.size === this.last.size && [...cells].every(([k, c]) => this.last.get(k) === c))
      return
    this.bins.clear()
    this.roofs.clear()
    this.last = new Map(cells)
    for (const tile of cells.values()) {
      const above = tile.overhead ?? overhangs(tile.boxes ?? [])
      this.index(above, this.roofs)
      this.index(tile.solids, this.bins)
      this.index(
        tile.cuts.filter((c) => !c.ceiling).map((c) => ({ ...c, a: 0, guard: true })),
        this.bins,
      )
    }
  }
  private index<T extends Rect>(blocks: T[], bins: Map<string, T[]>) {
    for (const b of blocks) {
      const r = 1.65 + Math.hypot(b.w, b.d) / 2
      for (let i = Math.floor((b.x - r) / SIZE); i <= Math.floor((b.x + r) / SIZE); i++)
        for (let j = Math.floor((b.z - r) / SIZE); j <= Math.floor((b.z + r) / SIZE); j++) {
          const k = i + ',' + j
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k)!.push(b)
        }
    }
  }
  tile(a: Point) {
    return this.space.tiles.get(at(a.x, a.z))
  }
  flooded(p: Point) {
    return (this.space.water?.sample(p.x, p.z).depth ?? 0) > 0.93
  }
  ground(p: Point & { stairs?: { y: number } }) {
    if (p.stairs) return p.stairs.y
    if (this.space.water?.at(p.x, p.z)) return this.space.water.sample(p.x, p.z).floor
    const { seed, level, storey } = this.space
    return (
      terrain(seed, level, p.x, p.z, storey) - (level === 1 ? poolDepth(seed, p.x, p.z, storey) : 0)
    )
  }
  clear(a: Point, b: Point, r = 0.34, eye = 0, height = 0, except?: Rect) {
    const left = Math.min(a.x, b.x),
      right = Math.max(a.x, b.x),
      top = Math.min(a.z, b.z),
      bottom = Math.max(a.z, b.z)
    for (let i = Math.floor(left / SIZE); i <= Math.floor(right / SIZE); i++)
      for (let j = Math.floor(top / SIZE); j <= Math.floor(bottom / SIZE); j++) {
        const k = i + ',' + j
        if (!this.space.tiles.has(k)) {
          if (
            intersects(
              a,
              b,
              { x: (i + 0.5) * SIZE, z: (j + 0.5) * SIZE, w: SIZE, d: SIZE, a: 0 },
              0,
            )
          )
            return false
          continue
        }
        if (height) {
          if (this.space.level !== 10 && this.space.tiles.get(k)!.h < height) return false
          for (const w of this.roofs.get(k) ?? []) {
            if (w.bottom < height && intersects(a, b, w, r)) return false
          }
        }
        const walls = this.bins.get(k)
        if (!walls) continue
        for (const w of walls) {
          if (w === except) continue
          if (eye && (w.guard || ((w.h ?? 3) < eye && !w.gate && !w.duct))) continue
          const ext = (w.w + w.d) * 0.5 + r
          if (w.x < left - ext || w.x > right + ext || w.z < top - ext || w.z > bottom + ext)
            continue
          if (intersects(a, b, w, r)) return false
        }
      }
    return true
  }
  // Include neighbouring ceilings even while the root is in the taller room.
  fits(a: Point, b: Point, r: number, height: number, except?: Rect) {
    if (!this.clear(a, b, r, 0, height, except)) return false
    const left = Math.floor((Math.min(a.x, b.x) - r) / SIZE),
      right = Math.floor((Math.max(a.x, b.x) + r) / SIZE)
    const top = Math.floor((Math.min(a.z, b.z) - r) / SIZE),
      bottom = Math.floor((Math.max(a.z, b.z) + r) / SIZE)
    for (let i = left; i <= right; i++)
      for (let j = top; j <= bottom; j++) {
        const k = i + ',' + j,
          cell = this.space.tiles.get(k)
        if (!cell || (this.space.level !== 10 && cell.h < height)) {
          if (
            intersects(
              a,
              b,
              { x: (i + 0.5) * SIZE, z: (j + 0.5) * SIZE, w: SIZE, d: SIZE, a: 0 },
              r,
            )
          )
            return false
        }
        // The spatial index already includes a 1.65 m margin for narrower sweeps.
        if (r > 1.65) {
          for (const w of this.bins.get(k) ?? [])
            if (w !== except && intersects(a, b, w, r)) return false
          for (const w of this.roofs.get(k) ?? [])
            if (w.bottom < height && intersects(a, b, w, r)) return false
        }
      }
    return true
  }
  sight(a: Point, b: Point, height = 1.3) {
    return this.clear(a, b, 0, height)
  }
  light(p: Point) {
    if (this.space.level === 9 && this.space.storey !== 1) return 0
    let sum = 0
    const i = Math.floor(p.x / SIZE),
      j = Math.floor(p.z / SIZE)
    for (let x = i - 1; x <= i + 1; x++)
      for (let z = j - 1; z <= j + 1; z++) {
        const lamps = this.space.tiles.get(x + ',' + z)?.lamps
        if (!lamps) continue
        for (const l of lamps) {
          const d2 = (l.x - p.x) ** 2 + (l.z - p.z) ** 2
          if (l.power > 0 && d2 < 36 && this.sight(p, l, 1.65))
            sum += (l.power * (1 - d2 / 36)) / (3 + d2 + 0.2 * l.y * l.y)
        }
      }
    return sum
  }
  escape(p: Point, threat: Point) {
    const yaw = heading(threat, p)
    for (let j = 0; j < 13; j++) {
      const a = yaw + ((j % 2 ? 1 : -1) * Math.ceil(j / 2) * Math.PI) / 12
      const q = point(p, a, 1.45)
      if (!this.clear(p, q, 0.226)) continue
      for (const turn of [0, 1.39, -1.39]) {
        const exit = point(q, a + turn, 1.7)
        if (distance(exit, threat) > distance(p, threat) + 0.8 && this.clear(q, exit, 0.236))
          return exit
      }
    }
  }
  // Half-metre A* with swept edges. The search is bounded to prevent costly
  // floods when a player has entered a passage the creature cannot use.
  route(
    a: Point,
    b: Point,
    r = 0.34,
    budget = 850,
    height = 0,
    blocked?: (start: Point, end: Point) => boolean,
  ): Point[] {
    const clear = (start: Point, end: Point) =>
      !blocked?.(start, end) && this.clear(start, end, r, 0, height)
    if (clear(a, b)) return [{ x: b.x, z: b.z }]
    const root: Node = { x: a.x, z: a.z, score: 0, g: 0 }
    const queue = [root],
      cost = new Map<number, number>()
    let best = root,
      near = distance(a, b)
    while (queue.length && budget-- > 0) {
      let k = 0
      for (let i = 1; i < queue.length; i++) if (queue[i].score < queue[k].score) k = i
      const cur = queue[k]
      queue[k] = queue[queue.length - 1]
      queue.pop()
      const d = distance(cur, b)
      if (d < near) {
        best = cur
        near = d
      }
      if (d < 0.4) break
      if (d < 5 && clear(cur, b)) {
        best = { x: b.x, z: b.z, g: cur.g + d, score: 0, parent: cur }
        break
      }
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          if (!dx && !dz) continue
          const x = Math.round(cur.x * 2) + dx,
            z = Math.round(cur.z * 2) + dz
          const id = (x - Math.round(a.x * 2)) * 4096 + z - Math.round(a.z * 2)
          const g = cur.g + (dx && dz ? 0.70711 : 0.5)
          if ((cost.get(id) ?? Infinity) <= g) continue
          const next = { x: x / 2, z: z / 2 }
          if (!clear(cur, next)) continue
          cost.set(id, g)
          queue.push({ ...next, g, score: g + 1.19 * distance(next, b), parent: cur })
        }
    }
    const path: Point[] = []
    for (let n = best; n.parent; n = n.parent) path.push({ x: n.x, z: n.z })
    while (path.length > 1 && clear(a, path[path.length - 2])) path.pop()
    return path.reverse()
  }
}
