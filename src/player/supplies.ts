import { validMarks, type Stroke } from './ink'
import { hash, type Room } from '../gen/types'
import { poolDepth } from '../gen/pool'
import { terrain } from '../gen/routes'
export const notes = [
  'Maintenance / Leave a spare cell at the lift. The torch drains faster in unlit sections.',
  'Water service / The sealed almond tins are for recovery after exertion.',
  'Acoustics / Sound carries across the open floor. Keep footsteps light.',
  'Electrical / Spare batteries are kept at ground level, away from the flooded tiles.',
  'Floor plan / Face a numbered locker door to hide. If the latch rattles, get out.',
  'Inspection / The corridor beyond the north wall is longer on the return trip.',
]
export const names = ['Battery', 'Almond water', 'Maintenance slip', 'Permanent marker']
export type Supply = {
  x: number
  z: number
  y: number
  id: string
  kind: number
  page: number
  yaw?: number
}
export function supply(seed: number, r: Room): Supply | undefined {
  const { x: i, z: j, level = 0, storey = 0 } = r
  const n = hash(seed ^ 0xbc55 ^ level ^ Math.imul(storey, 301), i, j)
  if ((!i && !j) || r.cuts.length || n % (r.hall ? 23 : 6) !== 0) return
  return floorDrop(seed, r, n)
}
export function markerSupply(seed: number, r: Room, other = !!supply(seed, r)): Supply | undefined {
  const b = r.boxes.find((o) => o.profile === 'dryBoard')
  const tool = { kind: 3, id: 'marker', page: 0 }
  if (b)
    return {
      ...tool,
      x: b.x + Math.sin(b.a) * 0.096,
      y: b.y - 0.61,
      z: b.z + Math.cos(b.a) * 0.096,
      yaw: b.a,
    }
  const { x, z, level = 0, storey = 0 } = r
  const n = hash(seed ^ 0xad71 ^ level ^ Math.imul(storey, 301), x, z)
  if (other || (!x && !z) || r.cuts.length || n % 14) return
  const spot = floorDrop(seed, r, n)
  return spot && { ...spot, ...tool }
}
function floorDrop(seed: number, r: Room, n: number): Supply | undefined {
  const { x: i, z: j, level = 0, storey = 0 } = r
  for (let k = 0; k < 12; k++) {
    const x = 12 * i + (level === 1 ? 9.35 : 1.28 + (hash(n, k, 1) % 930) * 0.01)
    const z = 12 * j + 1.35 + (hash(n, k, 2) % 920) * 0.01
    if (
      terrain(seed, level, x, z, storey) !== 0 ||
      (level === 1 && poolDepth(seed, x, z, storey) > 0)
    )
      continue
    if (
      r.solids.some((b) => {
        const dx = x - b.x,
          dz = z - b.z,
          c = Math.cos(b.a),
          s = Math.sin(b.a)
        return (
          Math.abs(dx * c - dz * s) < b.w / 2 + 0.82 && Math.abs(dx * s + dz * c) < b.d / 2 + 0.82
        )
      })
    )
      continue
    return {
      x,
      z,
      y: level === 10 ? 0.021 : level === 5 ? 0.014 : 0.005,
      id: [level, storey, i, j].join('/'),
      kind: (n >>> 8) % 3,
      page: (n >>> 16) % notes.length,
    }
  }
}
export class Pack {
  taken = new Set<string>()
  pages = new Set<number>()
  marks: Stroke[] = []
  get marker() {
    return this.taken.has('marker')
  }
  count = [0, 0]
  take(item: Supply) {
    if (this.taken.has(item.id)) return false
    this.taken.add(item.id)
    if (item.kind === 2) this.pages.add(item.page)
    else if (item.kind < 2) this.count[item.kind]++
    return true
  }
  blocked(kind: number, p: { stamina: number; battery: number; hasTorch: boolean }) {
    if (!this.count[kind]) return kind ? 'No almond water' : 'No batteries'
    if (!kind && !p.hasTorch) return 'Flashlight missing'
    if (!kind && p.battery >= 1) return 'Fully charged'
    if (kind && p.stamina >= 1) return 'Stamina full'
    return ''
  }
  use(
    kind: number,
    p: { stamina: number; battery: number; exhausted: boolean; hasTorch: boolean },
  ) {
    if (this.blocked(kind, p)) return false
    if (kind === 0) {
      p.battery = Math.min(1, p.battery + 0.65)
    } else {
      p.stamina = 1
      p.exhausted = false
    }
    this.count[kind]--
    return true
  }
  save() {
    return JSON.stringify([
      [...this.taken],
      [...this.pages],
      this.count,
      ...(this.marks.length ? [this.marks] : []),
    ])
  }
  static load(raw: string) {
    const pack = new Pack()
    try {
      const [ids, pages, count, marks] = JSON.parse(raw)
      if (count.length === 2 && count.every((n: number) => Number.isSafeInteger(n) && n >= 0)) {
        pack.taken = new Set(ids)
        pack.pages = new Set(
          [...pages].filter((n) => Number.isInteger(n) && n >= 0 && n < notes.length),
        )
        pack.count = count
        if (pack.marker && validMarks(marks)) pack.marks = marks
      }
    } catch {}
    return pack
  }
}
