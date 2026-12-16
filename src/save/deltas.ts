import type { Change } from './schema'
import type { Rect } from '../gen/types'
export const address = (level: number, storey: number, x: number, z: number) =>
  [level, storey, x, z].join('/')
export function validPose(v: number[], walls: Rect[], h: number, bottom = 0) {
  const [x, y, z, ...q] = v.slice(0, 7)
  return (
    (v.length === 7 || v.length === 8) &&
    v.every(Number.isFinite) &&
    Math.abs(Math.hypot(...q) - 1) < 0.005 &&
    y > bottom &&
    y < h &&
    !walls.some((b) => {
      if ((b.h ?? h) < y || b.supportOnly) return false
      const c = Math.cos(b.a),
        s = Math.sin(b.a),
        u = x - b.x,
        w = z - b.z
      return Math.abs(c * u - s * w) < b.w / 2 + 0.045 && Math.abs(s * u + c * w) < b.d / 2 + 0.045
    })
  )
}
export class Deltas {
  chunks = new Map<string, Map<string, Change>>()
  private serial = 0
  private count = 0
  constructor(
    rows: Change[] = [],
    private per = 64,
    private total = 2048,
  ) {
    for (const r of rows) this.put(r.chunk, r.id, r.v)
  }
  put(chunk: string, id: string, v: number[]) {
    let rows = this.chunks.get(chunk)
    if (!rows) this.chunks.set(chunk, (rows = new Map()))
    if (!rows.delete(id)) this.count++
    rows.set(id, { chunk, id, v, t: ++this.serial })
    if (rows.size > this.per) this.evict(chunk)
    if (this.count > this.total) {
      const [l, s, x, z] = chunk.split('/').map(Number)
      let far = '',
        max = -1
      for (const [k, a] of this.chunks) {
        const [m, t, u, w] = k.split('/').map(Number)
        const d =
          (m !== l || s !== t ? 1e7 : 0) +
          Math.hypot(u - x, w - z) +
          1 -
          a.values().next().value!.t / this.serial
        if (d > max) {
          max = d
          far = k
        }
      }
      this.evict(far)
    }
  }
  private evict(k: string) {
    const a = this.chunks.get(k)!
    a.delete(a.keys().next().value!)
    this.count--
    if (!a.size) this.chunks.delete(k)
  }
  replay(
    chunk: string,
    walls: Rect[],
    h: number,
    move: (id: string, v: number[]) => void,
    door: (x: number, z: number, angle: number) => void,
  ) {
    const rows = this.chunks.get(chunk)
    if (!rows) return
    for (const { id, v } of rows.values()) {
      if (id.startsWith('door:')) {
        const [, x, z] = id.split(':').map(Number)
        if (Number.isFinite(x) && Number.isFinite(z) && v.length === 1) door(x, z, v[0])
      } else if (validPose(v, walls, h, -10)) move(id, v)
    }
  }
  snapshot() {
    return Array.from(this.chunks.values())
      .flatMap((a) => Array.from(a.values()))
      .sort((a, b) => a.t - b.t)
  }
}
