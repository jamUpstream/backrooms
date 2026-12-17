import * as T from 'three/webgpu'
import { aimInk, cross, extend, maxMarks, type Stroke } from '../player/ink'
import type { Player } from '../player/player'
import type { Box } from '../gen/types'
import type { Supplies } from './supplies'
import type { World } from './world'

// Batch the dry ink separately from the line under the nib. Only the latter
// changes while drawing. Multiplication keeps the wall texture and lighting.
const ink = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  blending: T.MultiplyBlending,
  premultipliedAlpha: true,
  depthWrite: false,
  side: T.DoubleSide,
})
ink.forceSinglePass = true

function geometry(strokes: Stroke[]) {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  for (const m of strokes) {
    const c = Math.cos(m.yaw),
      s = Math.sin(m.yaw)
    function vertex(u: number, v: number, coverage: number) {
      // White leaves the underlying surface untouched in multiply mode.
      colors.push(1 - 0.965 * coverage, 1 - 0.942 * coverage, 1 - 0.52 * coverage)
      positions.push(m.x + c * u + s * 0.005, m.y + v, m.z - s * u + c * 0.005)
    }
    function line(points: number[]) {
      for (let i = 0; i < points.length; i += 2) {
        const u = points[i],
          v = points[i + 1]
        const next = Math.min(points.length - 2, i + 2),
          prev = Math.max(0, i - 2)
        const angle = Math.atan2(points[next + 1] - points[prev + 1], points[next] - points[prev])
        // Worn chisel tip. Two faint margins and a dry fibre run down the nib.
        const edge = Math.sin(127 * u + 93 * v)
        const width = 0.0083 + 0.0011 * Math.sin(57 * u + 83 * v)
        const a = Math.sin(angle) * width,
          b = Math.cos(angle) * width
        const k = positions.length / 3
        const cut = i === 0 || i === points.length - 2 ? 0.34 : 0
        function band(at: number, coverage: number) {
          vertex(u - at * (a - cut * b), v + at * (b + cut * a), coverage)
        }
        band(-1.19 + edge * 0.08, 0)
        band(-0.91, 0.9)
        band(-0.61, 0.96)
        band(-0.5, 0.72 + edge * 0.12)
        band(-0.38, 0.94)
        band(0.84, 0.98 - edge * 0.018)
        band(1.08 + edge * 0.13, 0)
        if (i) for (let j = k; j < k + 6; j++) indices.push(j - 7, j - 6, j, j, j - 6, j + 1)
      }
    }
    const r = m.radius
    if (r) {
      line([-r, -r * 0.78, -r * 0.4, -r * 0.26, r * 0.4, r * 0.37, r, r])
      line([-r * 0.81, r * 0.94, 0, 0, r * 0.75, -r])
    } else line(m.points.map((n) => n * 0.001))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  return g
}

export class WallInk {
  private dry = new T.Mesh(new T.BufferGeometry(), ink)
  private wet = new T.Mesh(new T.BufferGeometry(), ink)
  private dir = new T.Vector3()
  private boards: Box[] = []
  private marks?: Stroke[]
  private stroke?: Stroke
  private last = ''
  private point = document.getElementById('inkPoint')!
  private pen = document.querySelector<HTMLButtonElement>('[data-touch="KeyM"]')!

  private batch(mesh: T.Mesh, strokes: Stroke[]) {
    mesh.geometry.dispose()
    mesh.geometry = geometry(strokes)
    mesh.visible = strokes.length > 0
  }

  update(w: World, p: Player, cam: T.Camera, items: Supplies, active: boolean) {
    const marks = items.pack.marks
    const tap = p.markTap
    p.markTap = false
    const held = p.keys.has('KeyM') || p.keys.has('MouseLeft') || p.keys.has('PadTake')
    const can = active && items.canMark && !p.photo && !p.rearAngle
    this.boards.length = 0
    if (can) for (const t of w.tiles.values()) for (const b of t.boards) this.boards.push(b)
    const hit = can
      ? aimInk(w.solids, this.boards, cam.position, cam.getWorldDirection(this.dir))
      : undefined
    if (this.point.hidden === !!hit) this.point.hidden = !hit
    const hide = !hit && !this.pen.classList.contains('held')
    if (this.pen.hidden !== hide) this.pen.hidden = hide
    if (this.marks !== marks) {
      this.marks = marks
      this.stroke = undefined
      this.last = ''
    }
    if (!items.pack.marker || !active) {
      this.wet.removeFromParent()
      this.dry.removeFromParent()
      this.last = ''
    }
    if (
      this.stroke &&
      (!held || !hit || tap || this.stroke.level !== w.level || this.stroke.storey !== w.storey)
    ) {
      this.finish(items)
    }
    if (!items.pack.marker || !active) return
    if (this.dry.parent !== w.layer) w.layer.add(this.dry, this.wet)
    if (tap && hit) {
      if (marks.length >= maxMarks) {
        items.inkFull()
      } else {
        this.stroke = cross(hit, w.level, w.storey)
        marks.push(this.stroke)
        if (!held) this.finish(items)
        else this.batch(this.wet, [{ ...this.stroke, radius: 0.009 }])
      }
    } else if (this.stroke && hit) {
      const result = extend(this.stroke, hit)
      if (result === 'end') this.finish(items)
      else if (result === 'draw') this.batch(this.wet, [this.stroke])
    }
    this.wet.visible = !!this.stroke
    const cell = [w.level, w.storey, Math.floor(p.x / 12), Math.floor(p.z / 12)].join('/')
    if (this.last !== cell) {
      this.last = cell
      this.batch(
        this.dry,
        marks.filter(
          (m) =>
            m !== this.stroke &&
            m.level === w.level &&
            m.storey === w.storey &&
            Math.hypot(p.x - m.x, p.z - m.z) < 36,
        ),
      )
    }
  }

  private finish(items: Supplies) {
    this.stroke = undefined
    this.last = ''
    items.onChange?.(items.pack.save())
  }
}
