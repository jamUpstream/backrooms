import { room } from '../gen/room'
import { type Level, type Rect } from '../gen/types'
import type { Point } from '../ai/navigation'

// A 25 cm flood grid on a strip of actual generated rooms. Inflating
// oriented rectangles by 27 cm covers the 23.5 cm player between samples.
export function field(
  seed: number,
  level: Level,
  storey: number,
  a: Point,
  b: Point,
  wide = false,
) {
  const x0 = Math.floor(a.x / 12),
    z0 = Math.floor(a.z / 12),
    x1 = Math.floor(b.x / 12),
    z1 = Math.floor(b.z / 12)
  const l = Math.min(x0, x1),
    t = Math.min(z0, z1)
  const w = 48 * (Math.abs(x0 - x1) + 1),
    h = 48 * (Math.abs(z0 - z1) + 1)
  const stride = w + 2
  const grid = new Int32Array(stride * (h + 2)).fill(-1)
  const idx = (x: number, z: number) => (z + 1) * stride + x + 1
  const key = (p: Point) =>
    idx(Math.round((p.x - 12 * l) * 4 - 0.5), Math.round((p.z - 12 * t) * 4 - 0.5))
  const walls: Rect[] = []
  for (let i = l; i <= Math.max(x0, x1); i++)
    for (let j = t; j <= Math.max(z0, z1); j++) {
      if (!wide && i !== x0 && j !== z1) continue
      const r = room(seed, i, j, level, storey)
      for (let z = 0; z < 48; z++) {
        const k = idx(48 * (i - l), 48 * (j - t) + z)
        grid.fill(0, k, k + 48)
      }
      for (const v of r.solids) if (!v.supportOnly) walls.push(v)
      for (const v of r.cuts) if (!v.ceiling) walls.push({ ...v, a: 0 })
    }
  for (const o of walls) {
    const c = Math.cos(o.a),
      s = Math.sin(o.a),
      u = o.w / 2 + 0.27,
      v = o.d / 2 + 0.27
    const dx = Math.abs(c * u) + Math.abs(s * v),
      dz = Math.abs(c * v) + Math.abs(s * u)
    const cx = o.x - l * 12,
      cz = o.z - t * 12
    const left = Math.max(0, Math.ceil((cx - dx) * 4 - 0.5)),
      right = Math.min(w - 1, Math.floor((cx + dx) * 4 - 0.5))
    const top = Math.max(0, Math.ceil((cz - dz) * 4 - 0.5)),
      bottom = Math.min(h - 1, Math.floor((cz + dz) * 4 - 0.5))
    for (let z = top; z <= bottom; z++)
      for (let x = left; x <= right; x++) {
        const X = x * 0.25 + 0.125 - cx,
          Z = z * 0.25 + 0.125 - cz
        if (Math.abs(c * X - s * Z) <= u && Math.abs(s * X + c * Z) <= v) grid[idx(x, z)] = -1
      }
  }
  const queue = new Int32Array(grid.length)
  let tail = 0
  const start = key(a)
  if (grid[start] === 0) {
    queue[tail++] = start
    grid[start] = 1
  }
  const dirs = [1, -1, stride, -stride]
  for (let n = 0; n < tail; n++) {
    const k = queue[n]
    for (let j = 0; j < 4; j++) {
      const m = k + dirs[j]
      if (grid[m] === 0) {
        grid[m] = grid[k] + 1
        queue[tail++] = m
      }
    }
  }
  function clear(p: Point, r: number, depth = 0) {
    return walls.every((o) => {
      const c = Math.cos(o.a),
        s = Math.sin(o.a),
        x = p.x - o.x,
        z = p.z - o.z
      return (
        Math.abs(c * x - s * z) > o.w / 2 + r + Math.abs(s) * depth ||
        Math.abs(s * x + c * z) > o.d / 2 + r + Math.abs(c) * depth
      )
    })
  }
  function path(p: Point) {
    const points: Point[] = []
    let k = key(p)
    while (grid[k] > 0) {
      points.push({
        x: 12 * l + ((k % stride) - 0.5) * 0.25,
        z: 12 * t + (Math.floor(k / stride) - 0.5) * 0.25,
      })
      if (grid[k] === 1) break
      k = dirs.map((d) => k + d).find((i) => grid[i] === grid[k] - 1)!
    }
    return points.reverse()
  }
  return { clear, path, walk: (p: Point) => grid[key(p)] > 0, walls }
}
