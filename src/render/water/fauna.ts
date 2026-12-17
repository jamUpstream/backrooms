import * as T from 'three/webgpu'
import { vigil } from '../glitch/faces'
import { species, type XYZ } from '../../entities/water/tide'
import { skeleton } from '../../entities/water/rig'
import type { Aquatic } from '../../entities/water/tide'
// Closed, rounded ends on a shared dynamic surface. Allow five complete colonies.
// Adjacent sections share the bisector of the two joint axes.
const sides = 18,
  rings = 9,
  capacity = 5 * 264
const turns = Array.from({ length: sides }, (_, m) => {
  const h = (m * 2 * Math.PI) / sides
  return { c: Math.cos(h), s: Math.sin(h), ridge: Math.cos(6 * h) }
})
const maxHeads = 5
const headVertices = maxHeads * Math.max(...species.map((k) => vigil[k].p.count))
const headIndices = maxHeads * Math.max(...species.map((k) => vigil[k].indices.length))
export class Fauna {
  private heads = new T.BufferGeometry()
  private points = new T.BufferAttribute(new Float32Array(headVertices * 3), 3)
  private paint = new T.BufferAttribute(new Float32Array(headVertices * 3), 3)
  private triangles = new T.BufferAttribute(new Uint16Array(headIndices), 1)
  private vertex = 0
  private index = 0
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
    const indices = new Uint32Array(capacity * (rings - 1) * sides * 6)
    let cursor = 0
    for (let i = 0; i < capacity; i++)
      for (let k = 0; k < rings - 1; k++)
        for (let j = 0; j < sides; j++) {
          const start = (i * rings + k) * sides,
            u = start + j,
            v = start + ((j + 1) % sides)
          indices[cursor++] = u
          indices[cursor++] = v
          indices[cursor++] = v + sides
          indices[cursor++] = u
          indices[cursor++] = v + sides
          indices[cursor++] = u + sides
        }
    this.geo.setIndex(new T.BufferAttribute(indices, 1))
    this.geo.setAttribute('position', this.positions.setUsage(T.DynamicDrawUsage))
    this.geo.setAttribute('color', this.colors.setUsage(T.DynamicDrawUsage))
    this.geo.setDrawRange(0, 0)
    this.mesh.frustumCulled = false
    this.heads.setAttribute('position', this.points.setUsage(T.DynamicDrawUsage))
    this.heads.setAttribute('color', this.paint.setUsage(T.DynamicDrawUsage))
    this.heads.setIndex(this.triangles.setUsage(T.DynamicDrawUsage))
    this.heads.setDrawRange(0, 0)
    const detail = new T.Mesh(this.heads, this.mesh.material)
    detail.frustumCulled = false
    this.mesh.add(detail)
    this.geo.addEventListener('dispose', () => this.heads.dispose())
  }
  private attach(e: Aquatic, origin: XYZ, c: number, s: number, distance: number) {
    const k = e.kind,
      cast = vigil[k],
      sink = k === 'undertow',
      lurk = k === 'lurker'
    const r = (sink ? 0.268 : lurk ? 0.61 : k === 'swimmer' ? 0.166 : 0.171) * e.scale
    const phase = e.age * (e.state === 'chase' ? 5 : 1.36)
    const wave = Math.sin(phase)
    const haze = 1 - Math.exp(-0.073 * distance)
    for (const id of cast.indices) this.triangles.array[this.index++] = id + this.vertex
    for (let i = 0; i < cast.p.count; i++) {
      const x = cast.p.getX(i) * 10,
        y = cast.p.getY(i) * 10,
        z = cast.p.getZ(i) * 10
      const fan = Math.max(0, Math.abs(x) - 0.81)
      const pulse = Math.sin(phase - z * 1.7 - Math.abs(x) * 0.86)
      const breath = 1 + 0.047 * wave * Math.max(0, -y)
      const rim = sink ? 1 + 0.081 * Math.sin(phase + 1.9 * z) * Math.max(0, 0.7 - z) : 1
      // The colony opens vertically over the drain. Swimmers look along local +Z.
      const u = origin.x - x * r * rim
      const v = origin.y + r * (sink ? 1.43 - z : y * breath + fan * pulse * 0.17)
      const w = origin.z + r * (sink ? -y * rim : 0.32 - z - fan * pulse * 0.084)
      this.points.setXYZ(
        this.vertex,
        e.x + c * u + s * w,
        e.y + v * (lurk ? 0.58 : 1),
        e.z + c * w - s * u,
      )
      const normal = sink ? -cast.n.getZ(i) : cast.n.getY(i)
      const gain =
        cast.finish.getX(i) > 0
          ? lurk
            ? 0.21
            : 0.49
          : (lurk ? 0.13 : k === 'swimmer' ? 0.18 : 0.26) *
            Math.max(0.17, 0.61 + 0.36 * normal - 0.15 * cast.n.getX(i))
      this.tint
        .setRGB(cast.paint.getX(i) ** 2, cast.paint.getY(i) ** 2, cast.paint.getZ(i) ** 2)
        .multiplyScalar(gain)
        .lerp(fog, haze)
      this.paint.setXYZ(this.vertex++, this.tint.r, this.tint.g, this.tint.b)
    }
  }
  draw(list: Aquatic[], x: number, y: number, z: number) {
    this.index = this.vertex = 0
    let count = 0,
      visible = 0
    for (const e of list) {
      const distance = Math.hypot(e.x - x, e.z - z, e.y - y)
      if (distance > 23) continue
      if (visible++ === maxHeads) break
      const c = Math.cos(e.yaw),
        s = Math.sin(e.yaw)
      const joints = skeleton(e)
      this.attach(
        e,
        joints[e.kind === 'swimmer' ? 3 : e.kind === 'drift' ? 2 : e.kind === 'lurker' ? 1 : 0],
        c,
        s,
        distance,
      )
      for (let i = 1; i < joints.length; i++) {
        const b = joints[i],
          a = joints[b.parent],
          past = joints[a.parent],
          next = joints[i + 1]
        const smooth = b.length > b.radius * 1.6 && b.color !== 0xd8e2ad && b.color !== 0xcabe96
        const start = smooth && past && b.parent === i - 1 && Math.abs(a.radius - b.radius) < 0.08
        const end =
          smooth &&
          next?.parent === i &&
          next.length > next.radius * 1.6 &&
          Math.abs(next.radius - b.radius) < 0.08
        const r0 = start ? (a.radius + b.radius) * 0.5 : 0,
          r1 = end ? (b.radius + next.radius) * 0.5 : 0
        const t0 = this.from.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize()
        const t1 = this.to.copy(t0)
        if (start) t0.set(b.x - past.x, b.y - past.y, b.z - past.z).normalize()
        if (end) t1.set(next.x - a.x, next.y - a.y, next.z - a.z).normalize()
        const eye = b.color === 0xd8e2ad || b.color === 0xa3d9c0
        this.tint
          .setHex(b.color)
          .multiplyScalar(
            eye
              ? e.kind === 'lurker'
                ? 0.2
                : 0.86
              : e.kind === 'lurker'
                ? 0.13
                : e.kind === 'swimmer'
                  ? 0.19
                  : 0.25,
          )
          .lerp(fog, 1 - Math.exp(-0.073 * distance))
        for (let k = 0; k < rings; k++) {
          const t = k / (rings - 1)
          const tangent = this.tangent.lerpVectors(t0, t1, t).normalize()
          const cap = t < 0.5 ? !start : !end
          const offset = t + (cap ? ((2 * t - 1) ** 5 * 0.76 * b.radius) / b.length : 0)
          // Cubic Hermite centreline joins each pair of bones with a continuous tangent.
          const l = t * (1 - t) * (1 - t),
            r = t * t * (t - 1),
            blend = offset - l - r
          const u = a.x + (b.x - a.x) * blend + (l * t0.x + r * t1.x) * b.length,
            v = a.y + (b.y - a.y) * blend + (l * t0.y + r * t1.y) * b.length,
            w = a.z + (b.z - a.z) * blend + (l * t0.z + r * t1.z) * b.length
          const axis = this.axis
            .crossVectors(tangent, Math.abs(tangent.z) > 0.92 ? east : north)
            .normalize()
          this.ortho.crossVectors(tangent, axis)
          const core = cap
            ? b.radius * Math.sqrt(1 - (2 * t - 1) ** 4)
            : b.radius + ((t < 0.5 ? r0 : r1) - b.radius) * (2 * t - 1) ** 2
          const profile = b.color === 0xcabe96 ? 1.22 - t : 1
          const mottling = 0.09 * Math.sin(41 * v + 27 * w) + 0.072 * Math.cos(63 * v + 21 * u)
          const flatten = e.kind === 'lurker' ? 0.58 : 1
          const vane = b.color === 0x496458 || b.color === 0x738679
          const thorax = e.kind === 'swimmer' && i === 1
          const sail = e.kind === 'drift' && b.color === 0x759794
          const scallop = e.kind === 'undertow' && b.radius < 0.08
          const spread = thorax ? 1 + 0.42 * Math.sin(Math.PI * t) : sail ? 1.51 : vane ? 1.37 : 1
          const thin = vane ? 0.27 : sail ? 0.35 : thorax ? 0.78 : 1
          for (let m = 0; m < sides; m++) {
            const h = turns[m]
            const radius =
              core * profile * (1 + (scallop ? 0.139 : 0.043) * h.ridge * Math.sin(Math.PI * t))
            const normal = this.radial
              .copy(axis)
              .multiplyScalar(h.c)
              .addScaledVector(this.ortho, h.s)
            const px = u + normal.x * radius * spread,
              pz = w + normal.z * radius
            this.positions.setXYZ(
              count,
              e.x + c * px + s * pz,
              e.y + (v + normal.y * radius * thin) * flatten,
              e.z + c * pz - s * px,
            )
            const lum = eye
              ? 1
              : Math.max(
                  0.09,
                  0.5 +
                    0.34 * normal.y +
                    0.13 * normal.x +
                    0.063 * h.ridge +
                    mottling +
                    0.52 * Math.max(0, 0.74 * normal.y + 0.67 * normal.x) ** 12,
                )
            this.colors.setXYZ(count++, this.tint.r * lum, this.tint.g * lum, this.tint.b * lum)
          }
        }
      }
    }
    this.heads.setDrawRange(0, this.index)
    if (this.vertex)
      for (const a of [this.points, this.paint, this.triangles]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, a === this.triangles ? this.index : this.vertex * 3)
        a.needsUpdate = true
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
  fog = new T.Color(0x14393f)
