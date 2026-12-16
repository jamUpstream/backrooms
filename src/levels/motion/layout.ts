import { bankHeight, bayWidth } from '../../props/lockers/placement'
import { hallAt, borders, fixture } from '../../gen/halls/layout'
import { hash, random, SIZE, type Rect } from '../../gen/types'
import { Navigation, type Cell, type Point } from '../../ai/navigation'
import { ease } from '../../player/opening'

export const start = { x: 0, z: 4.53 }
export const tileSize = 24
export const tick = (t: number) => Math.floor(t * 12) / 12
export function nightAt(t: number) {
  const u = t % 180
  return ease(u, 76, 99) * (1 - ease(u, 154, 180))
}
export function earth(seed: number, x: number, z: number) {
  const cx = Math.floor(x / 12),
    cz = Math.floor(z / 12)
  let grade = 1
  const stage =
    hallAt(seed, cx, cz) ??
    hallAt(seed, cx + (x - cx * 12 > 6 ? 1 : -1), cz) ??
    hallAt(seed, cx, cz + (z - cz * 12 > 6 ? 1 : -1))
  if (stage)
    grade = ease(
      Math.max(
        12 * stage.x - x,
        x - 12 * (stage.x + stage.w),
        12 * stage.z - z,
        z - 12 * (stage.z + stage.d),
      ),
      1,
      6,
    )
  const u = Math.floor(x / 24),
    v = Math.floor(z / 24)
  const r = random(hash(seed, u, v))
  const dx = x - (u * 24 + 7.5 + r() * 9),
    dz = z - (v * 24 + 7.5 + r() * 9)
  const blend = 1 - ease(Math.max(Math.abs(dx), Math.abs(dz - 1)), 3.4, 6.35)
  x -= blend * dx
  z -= blend * dz
  const routeDistance = z + 392 + (hash(seed, 805, 12) % 41)
  const basin =
    1 - (1 - ease(Math.abs(x), 24, 36)) * (1 - ease(Math.abs(routeDistance - 22), 35, 52))
  const a = (seed % 421) * 0.17,
    fade = ease(Math.max(Math.abs(x) - 14, Math.abs(z + 9) - 18), 0, 17)
  return (
    grade *
    fade *
    basin *
    (1.8 * Math.sin(0.119 * x + a) * Math.cos(0.124 * z - a) +
      0.86 * Math.sin(0.183 * z + 0.05 * x) -
      0.32)
  )
}
// A glass mound is traversable from every direction. The felt landscape continues underneath.
export function ground(seed: number, x: number, z: number) {
  const base = earth(seed, x, z)
  return base + (10 - base) * (1 - ease(Math.max(Math.abs(x) - 14, Math.abs(z + 60) - 8), 0, 23))
}
type Kind =
  | 'stage'
  | 'flat'
  | 'crate'
  | 'shop'
  | 'clock'
  | 'lamp'
  | 'fountain'
  | 'castle'
  | 'tower'
  | 'pit'
  | 'slide'
  | 'swing'
  | 'model'
  | 'camera'
  | 'wall'
  | 'sofa'
  | 'car'
  | 'water'
  | 'pine'
export type Piece = Rect & { kind: Kind; seed: number; h: number; y: number }
function builder(seed: number, field = false) {
  const items: Piece[] = []
  const add = (kind: Kind, x: number, z: number, w: number, d: number, h: number) => {
    const y = (field ? earth : ground)(seed, x, z)
    items.push({
      kind,
      x,
      z,
      w,
      d,
      h,
      y,
      a: 0,
      seed: hash(seed, items.length, Math.round(x * 21 + z * 101)),
    })
  }
  return { add, items }
}
export function town(seed: number) {
  const { add, items } = builder(seed)
  const r = random(seed ^ 719)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = 4 - i * 5.5
      if (i === 3) add(side < 0 ? 'clock' : 'shop', side * 10, z, 4.9, 5, side < 0 ? 10 : 4)
      else add('shop', side * (7.6 + r()), z, 5, 4.6 + r() * 0.65, 3.7 + r() * 3)
    }
    for (let i = 0; i < 4; i++) add('lamp', side * 3.88, 4 - i * 8, 0.49, 0.49, 3.27)
  }
  add('fountain', 0, -12, 3.2, 3.2, 1.6)
  // Three bays. The side partitions leave a common aisle through the middle.
  add('castle', 0, -66, 26, 0.42, 5.7)
  for (const s of [-1, 1]) {
    add('castle', s * 7.45, -54, 11.1, 0.42, 5.7)
    add('castle', 13 * s, -60, 0.42, 12, 5.7)
    for (const z of [-64, -56]) add('castle', 4.35 * s, z, 0.32, 4, 5.6)
    for (const z of [-54, -66]) add('tower', 13 * s, z, 2.42, 2.42, 7.9 + r() * 2.2)
  }
  add('pit', -8.8, -63, 5.2, 3.4, 0.58)
  add('swing', -8.6, -56.5, 4.3, 1.9, 2.7)
  add('slide', -2.43, -63.2, 1.8, 3.5, 2.1)
  add('model', 8.7, -63.3, 4.6, 2.5, 1.1)
  add('camera', 6.3, -57.2, 1.63, 1.56, 1.87)
  const door = { x: 8 + r() * 2, z: -54.23 }
  return { items, door }
}
export function patch(seed: number, i: number, j: number) {
  const { add, items } = builder(seed, true)
  for (const u of [2 * i, 2 * i + 1])
    for (const v of [2 * j, 2 * j + 1]) {
      const a = hallAt(seed, u, v)
      if (!a) continue
      const place = (kind: Kind, x: number, z: number, w: number, d: number, h: number) => {
        const b: Piece = {
          kind,
          x: x + 12 * u,
          z: z + 12 * v,
          w,
          d,
          h,
          y: 0,
          a: 0,
          seed: hash(seed, u, v),
        }
        items.push(b)
        return b
      }
      place('stage', 6, 6, 12, 12, a.h)
      for (const { side, gap } of borders(a, u, v)) {
        const end = side === 1 || side === 2 ? 12 : 0,
          len = gap ? (12 - gap) / 2 : 12
        for (const t of gap ? [len / 2, 12 - len / 2] : [6])
          if (side % 2) place('flat', end, t, 0.24, len, a.h)
          else place('flat', t, end, len, 0.24, a.h)
      }
      if (fixture(a, u, v).shelter) {
        const bank = place('crate', 9, 9, 0.94, 4 * bayWidth, bankHeight)
        bank.shelter = 'locker'
        bank.bank = { count: 4, double: true, seed: bank.seed }
      }
    }
  if (items.length) return items
  const r = random(hash(seed, i, j))
  const x = i * tileSize + 12 + r() * 9 - 4.5,
    z = j * tileSize + 12 + r() * 9 - 4.5
  if ((Math.abs(x) < 20 && z > -96 && z < 14) || (Math.abs(x) < 37 && Math.abs(z + 60) < 30))
    return items
  const choice = Math.floor(r() * 7)
  if (choice === 0) add('water', x, z, 3.7, 3.7, 8)
  if (choice === 1 || choice === 2) add('car', x, z, 4.12, 2, 1.8)
  if (choice === 3 || choice === 4) {
    add('wall', x, z, 5, 0.2, 3.3)
    if (choice === 3) {
      for (const sign of [-1, 1]) add('wall', x + sign * 2.4, z + 1.9, 0.2, 3.8, 3.3)
    }
    add('sofa', x, z + 0.89, 2.92, 1.28, 1.3)
  }
  for (let k = 0; k < 3; k++)
    add('pine', x + 5 + k * 1.75, z + r() * 8 - 4, 0.79, 0.79, 2 + r() * 5)
  return items
}
export class Plan {
  readonly core
  readonly cells = new Map<string, Cell>()
  readonly nav: Navigation
  readonly patches = new Map<string, Piece[]>()
  solids: Piece[] = []
  private center?: Point
  constructor(
    readonly seed: number,
    readonly offset = 0,
  ) {
    this.core = town(seed)
    this.nav = new Navigation({ seed, level: 0, storey: 0, tiles: this.cells })
    this.stream(start)
  }
  floor: Piece[] = []
  deck: Piece[] = []
  stream(p: Point) {
    const i = Math.floor(p.x / tileSize),
      j = Math.floor(p.z / tileSize)
    if (this.center && Math.abs(p.x - this.center.x) <= 16 && Math.abs(p.z - this.center.z) <= 16)
      return false
    this.center = { x: (i + 0.5) * tileSize, z: (j + 0.5) * tileSize }
    const keep = new Set<string>()
    for (let x = i - 4; x <= i + 4; x++)
      for (let z = j - 4; z <= j + 4; z++) {
        const key = x + ',' + z
        keep.add(key)
        if (!this.patches.has(key)) {
          const items = patch(this.seed, x, z)
          this.patches.set(
            key,
            items.some(
              (b) =>
                (Math.abs(b.x) < 25 && b.z > this.offset - 72 && b.z < this.offset + 20) ||
                (Math.abs(b.x) < 3 && b.z < -20 && b.z > this.offset),
            )
              ? []
              : items,
          )
        }
      }
    for (const k of this.patches.keys()) if (!keep.has(k)) this.patches.delete(k)
    this.solids = this.core.items
      .map((o) =>
        o.kind === 'shop'
          ? { ...o, w: o.w + 0.68, d: o.d + 0.08 }
          : o.kind === 'clock'
            ? { ...o, w: o.w + 0.39, d: o.d + 0.39 }
            : o,
      )
      .concat(...this.patches.values())
      .filter((o) => o.kind !== 'stage')
    this.solids.push({
      ...this.core.door,
      a: 0,
      kind: 'wall',
      w: 1.62,
      d: 0.78,
      y: 10,
      h: 2.48,
      seed: this.seed,
    })
    this.deck = this.solids.filter((o) => o.y === 10).map((o) => ({ ...o, z: o.z + this.offset }))
    this.floor = this.solids.filter((o) => o.y !== 10)
    if (this.offset) this.solids = this.floor
    this.cells.clear()
    for (let x = i * 2 - 8; x < i * 2 + 10; x++)
      for (let z = j * 2 - 8; z < j * 2 + 10; z++) {
        this.cells.set(x + ',' + z, {
          x: x * SIZE,
          z: z * SIZE,
          h: 30,
          cuts: [],
          lamps: [],
          solids: [],
        })
      }
    for (const items of this.patches.values())
      for (const b of items)
        if (b.kind === 'stage') {
          const cell = this.cells.get(Math.floor(b.x / SIZE) + ',' + Math.floor(b.z / SIZE))
          if (cell) cell.h = b.h
        }
    this.cells.get(i * 2 + ',' + j * 2)!.solids = this.solids
    this.nav.sync()
    return true
  }
}
