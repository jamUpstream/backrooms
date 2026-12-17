import type { Box, Rect } from '../gen/types'

type Point = { x: number; y: number; z: number }
export type Hit = Point & { yaw: number; margin: number }
export type Stroke = Point & {
  level: number
  storey: number
  yaw: number
  // Positive radius is a quick cross. Otherwise store a polyline in wall-local millimetres.
  radius: number
  points: number[]
}
export const maxMarks = 512
const maxCoords = 384
export function validMarks(value: unknown): value is Stroke[] {
  return (
    Array.isArray(value) &&
    value.length <= maxMarks &&
    value.every(
      (m: Stroke) =>
        m &&
        Number.isInteger(m.level) &&
        m.level >= 0 &&
        m.level <= 10 &&
        Number.isSafeInteger(m.storey) &&
        [m.x, m.y, m.z, m.yaw, m.radius].every(Number.isFinite) &&
        Math.max(Math.abs(m.x), Math.abs(m.z), Math.abs(m.y)) < 1e8 &&
        m.radius >= 0 &&
        m.radius <= 0.108 &&
        Array.isArray(m.points) &&
        m.points.length <= maxCoords &&
        m.points.length % 2 === 0 &&
        (m.radius > 0
          ? !m.points.length
          : m.points.length >= 4 && m.points[0] === 0 && m.points[1] === 0) &&
        m.points.every(
          (n: number, i: number) =>
            Number.isInteger(n) &&
            Math.abs(n) < 30000 &&
            (i < 2 || Math.abs(n - m.points[i - 2]) <= 450),
        ),
    )
  )
}

// Only intersect the sides facing the camera. The nearest solid wins even if
// it is a door or furniture, so a pen cannot reach through it to a wall.
export function aimInk(
  solids: readonly Rect[],
  boards: readonly Box[],
  eye: Point,
  dir: Point,
): Hit | undefined {
  let nearest = 1.85,
    hit: Hit | undefined
  function test(b: Partial<Box> & Rect, board: boolean) {
    const c = Math.cos(b.a),
      s = Math.sin(b.a)
    const dx = eye.x - b.x,
      dz = eye.z - b.z
    const x = dx * c - dz * s,
      z = dx * s + dz * c
    const vx = dir.x * c - dir.z * s,
      vz = dir.x * s + dir.z * c
    const w = b.w / 2,
      d = board ? 0.0575 : b.d / 2,
      h = (b.h ?? 3) / 2
    const y = eye.y - (b.y ?? h)
    // Slab test includes the top and bottom for occlusion.
    function interval(p: number, v: number, r: number) {
      if (Math.abs(v) < 1e-8)
        return Math.abs(p) <= r ? [-Infinity, Infinity] : [Infinity, -Infinity]
      const near = v > 0 ? -r : r
      return [(near - p) / v, (-near - p) / v]
    }
    if (Math.abs(x) > w + nearest || Math.abs(z) > d + nearest) return
    const [tx, ex] = interval(x, vx, w),
      [tz, ez] = interval(z, vz, d),
      [ty, ey] = interval(y, dir.y, h)
    const t = Math.max(tx, tz, ty)
    if (t < 0 || t > nearest || t > Math.min(ex, ez, ey)) return
    nearest = t
    hit = undefined
    if (
      t === ty ||
      (board
        ? t !== tz || vz >= 0
        : b.y === undefined ||
          h < 0.69 ||
          b.detail ||
          b.profile ||
          b.arch ||
          b.panel ||
          b.sphere ||
          b.soffitSlope ||
          b.guard ||
          b.gate ||
          b.prop ||
          b.round ||
          b.pitch ||
          b.mobile !== undefined ||
          b.timber)
    )
      return
    const side = t === tx
    const yaw = b.a + (side ? (vx < 0 ? Math.PI / 2 : -Math.PI / 2) : vz < 0 ? 0 : Math.PI)
    const u = side ? z + t * vz : x + t * vx,
      v = y + t * dir.y
    let margin = Math.min((side ? d : w) - Math.abs(u), h - Math.abs(v) - 0.05)
    if (board) {
      margin = Math.min(1.25 - Math.abs(u), 0.568 - Math.abs(v))
      // Keep the paper and magnets clear.
      if (u < -0.984) margin = Math.min(margin, 0.23 - v)
      if (u > 1.14) margin = Math.min(margin, 0.495 - v)
    } else margin = Math.min(margin, v + h - 0.14)
    if (margin < 0.022) return
    hit = { x: eye.x + dir.x * t, y: eye.y + dir.y * t, z: eye.z + dir.z * t, yaw, margin }
  }
  for (const b of solids) test(b, false)
  for (const b of boards) test(b, true)
  return hit
}

export function cross(hit: Hit, level: number, storey: number): Stroke {
  const { x, y, z, yaw, margin } = hit
  return { level, storey, x, y, z, yaw, radius: Math.min(0.108, margin - 0.014), points: [] }
}

export function extend(m: Stroke, hit: Hit) {
  const s = Math.sin(m.yaw),
    c = Math.cos(m.yaw),
    dx = hit.x - m.x,
    dz = hit.z - m.z
  if (
    Math.abs(m.yaw - hit.yaw) > 0.001 ||
    Math.abs(s * dx + c * dz) > 0.002 ||
    m.points.length >= maxCoords
  )
    return 'end'
  const u = Math.round((c * dx - s * dz) * 1000),
    v = Math.round((hit.y - m.y) * 1000)
  const distance = Math.hypot(u - (m.points.at(-2) ?? 0), v - (m.points.at(-1) ?? 0))
  if (distance > 450 || Math.max(Math.abs(u), Math.abs(v)) >= 30000) return 'end'
  if (distance < (m.radius ? 28 : 10)) return 'wait'
  if (m.radius) {
    m.radius = 0
    m.points.push(0, 0)
  }
  m.points.push(u, v)
  return 'draw'
}
