import * as T from 'three/webgpu'
import { skeleton } from '../../entities/water/rig'
import type { Aquatic } from '../../entities/water/tide'
// Five cross sections per segment in a single reusable dynamic batch.
// Adjacent sections share the bisector of the two joint axes.
const sides = 10,
  rings = 5,
  capacity = 720
export class Fauna {
  private geo = new T.BufferGeometry()
  private positions = new T.BufferAttribute(new Float32Array(capacity * sides * rings * 3), 3)
  private colors = new T.BufferAttribute(new Float32Array(capacity * sides * rings * 3), 3)
  mesh = new T.Mesh(this.geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  private tangent = new T.Vector3()
  private axis = new T.Vector3()
  private ortho = new T.Vector3()
  private radial = new T.Vector3()
  private tint = new T.Color()
  private from = new T.Vector3()
  private to = new T.Vector3()
  constructor() {
    const indices = []
    for (let i = 0; i < capacity; i++)
      for (let k = 0; k < rings - 1; k++)
        for (let j = 0; j < sides; j++) {
          const start = (i * rings + k) * sides,
            u = start + j,
            v = start + ((j + 1) % sides)
          indices.push(u, v, v + sides, u, v + sides, u + sides)
        }
    this.geo.setIndex(indices)
    this.geo.setAttribute('position', this.positions.setUsage(T.DynamicDrawUsage))
    this.geo.setAttribute('color', this.colors.setUsage(T.DynamicDrawUsage))
    this.geo.setDrawRange(0, 0)
    this.mesh.frustumCulled = false
  }
  draw(list: Aquatic[], x: number, y: number, z: number) {
    let count = 0
    for (const e of list) {
      const distance = Math.hypot(e.x - x, e.z - z, e.y - y)
      if (distance > 23) continue
      const c = Math.cos(e.yaw),
        s = Math.sin(e.yaw)
      const joints = skeleton(e)
      for (let i = 1; i < joints.length; i++) {
        const b = joints[i],
          a = joints[b.parent],
          past = joints[a.parent],
          next = joints[i + 1]
        const smooth = e.kind === 'undertow' || e.kind === 'lurker' || e.kind === 'drift'
        const start = smooth && past && b.parent === i - 1 && Math.abs(a.radius - b.radius) < 0.08
        const end = smooth && next?.parent === i && Math.abs(next.radius - b.radius) < 0.08
        const r0 = start ? (a.radius + b.radius) * 0.5 : 0,
          r1 = end ? (b.radius + next.radius) * 0.5 : 0
        const t0 = this.from.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize()
        const t1 = this.to.copy(t0)
        if (start) t0.set(b.x - past.x, b.y - past.y, b.z - past.z).normalize()
        if (end) t1.set(next.x - a.x, next.y - a.y, next.z - a.z).normalize()
        const eye = b.color === 0xd8e2ad || b.color === 0xa3d9c0
        this.tint
          .setHex(b.color)
          .multiplyScalar(eye ? 3 : e.kind === 'lurker' ? 0.36 : 0.63)
          .lerp(fog, 1 - Math.exp(-0.073 * distance))
        for (let k = 0; k < rings; k++) {
          const t = k / (rings - 1)
          const tangent = this.tangent.lerpVectors(t0, t1, t).normalize()
          const offset =
            t +
            ((k === 0 && !start ? -0.69 : k === rings - 1 && !end ? 0.79 : 0) * b.radius) / b.length
          const u = a.x + (b.x - a.x) * offset,
            v = a.y + (b.y - a.y) * offset,
            w = a.z + (b.z - a.z) * offset
          const axis = this.axis
            .crossVectors(tangent, Math.abs(tangent.z) > 0.92 ? east : north)
            .normalize()
          this.ortho.crossVectors(tangent, axis)
          const radius =
            k === 0
              ? r0
              : k === 4
                ? r1
                : b.radius * (k === 2 ? 1 : k === 1 ? (start ? 1 : 0.93) : end ? 0.94 : 0.83)
          for (let m = 0; m < sides; m++) {
            const h = (m * 2 * Math.PI) / sides
            const normal = this.radial
              .copy(axis)
              .multiplyScalar(Math.cos(h))
              .addScaledVector(this.ortho, Math.sin(h))
            const px = u + normal.x * radius,
              pz = w + normal.z * radius
            const flatten = e.kind === 'lurker' ? 0.58 : 1
            this.positions.setXYZ(
              count,
              e.x + c * px + s * pz,
              e.y + (v + normal.y * radius) * flatten,
              e.z + c * pz - s * px,
            )
            const lum = eye
              ? 1
              : 0.44 +
                0.31 * normal.y +
                0.1 * normal.x +
                0.033 * Math.sin(19 * px + e.age) +
                0.045 * Math.cos(31 * v + pz)
            this.colors.setXYZ(count++, this.tint.r * lum, this.tint.g * lum, this.tint.b * lum)
          }
        }
      }
    }
    this.mesh.visible = count > 0
    this.geo.setDrawRange(0, (count * (rings - 1) * 6) / rings)
    if (count)
      for (const a of [this.positions, this.colors]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * 3)
        a.needsUpdate = true
      }
  }
}
const north = new T.Vector3(0, 0, 1),
  east = new T.Vector3(1, 0, 0),
  fog = new T.Color(0x25525a)
