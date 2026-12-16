import * as T from 'three/webgpu'
import { basinRadius } from '../../water/layout'
import { inside, rise, type Waters } from '../../water/volumes'
import { random } from '../../gen/types'
export class Surface {
  group = new T.Group()
  private underside = new T.Mesh(
    new T.PlaneGeometry(12, 12, 24, 24),
    new T.MeshBasicMaterial({
      color: 0x4c9194,
      transparent: true,
      opacity: 0.43,
      side: T.BackSide,
    }),
  )
  private sheet = new T.Mesh(
    new T.PlaneGeometry(12, 12, 32, 32),
    new T.MeshBasicMaterial({
      color: 0x367071,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  private flecks = new T.InstancedMesh(
    new T.BoxGeometry(0.182, 0.008, 0.27),
    new T.MeshBasicMaterial({ color: 0xaca583 }),
    24,
  )
  private drip = new T.InstancedMesh(
    new T.BoxGeometry(0.012, 0.34, 0.012),
    new T.MeshBasicMaterial({ color: 0x93c6c6, transparent: true, opacity: 0.57 }),
    38,
  )
  constructor() {
    this.underside.rotation.x = this.sheet.rotation.x = -Math.PI / 2
    this.sheet.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(1089 * 3), 3))
    this.group.add(this.sheet, this.underside, this.flecks, this.drip)
    this.flecks.frustumCulled = this.drip.frustumCulled = false
  }
  update(w: Waters, x: number, y: number, z: number, t: number, low: boolean, under: boolean) {
    const s = w.sample(x, z, y),
      a = this.underside,
      b = this.sheet
    const f = w.floods.reduce<(typeof w.floods)[number] | undefined>(
      (near, f) =>
        f.level === w.level &&
        f.storey === w.storey &&
        inside(f, x, z) < (near ? inside(near, x, z) : 25) &&
        (f.time < 14 || rise(f) > 0.002)
          ? f
          : near,
      undefined,
    )
    a.visible = under && !s.air && !f
    if (a.visible) {
      a.position.set(Math.floor(x / 12) * 12 + 6, s.top - 0.008, Math.floor(z / 12) * 12 + 6)
      const span = s.w && !s.w.pool ? basinRadius / 6 : 1
      a.scale.set(span, span, 1)
      a.material.opacity = 0.27 + 0.045 * Math.sin(t * 0.68)
      const p = a.geometry.attributes.position
      for (let i = 0; i < p.count; i++)
        p.setZ(
          i,
          low ? 0 : 0.019 * Math.sin(p.getX(i) * 2 + t * 1.5) * Math.cos(p.getY(i) * 3 + t * 0.85),
        )
      p.needsUpdate = true
    }
    b.visible = !!f && f.time >= 14
    this.drip.visible = !!f && f.time < 14 + f.rise
    if (f) {
      const height = rise(f)
      b.position.set(f.x, height + 0.006, f.z)
      const { position: p, color: c } = b.geometry.attributes
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i),
          v = p.getY(i),
          edge = Math.max(Math.abs(u), Math.abs(v)),
          d = Math.hypot(f.x + u - x, f.z - v - z)
        const wave =
          Math.sin(u * 2 + t) * Math.cos(v * 3 + t * 0.8) + Math.cos(d * 10 - t * 5) / (d + 1)
        p.setZ(i, edge >= 6 ? -height : low ? 0 : wave * 0.025)
        const l = edge > 5.5 ? 1.72 : 1 + wave * 0.14 + (low ? (i % 2) * 0.08 : 0)
        c.setXYZ(i, l, l, l)
      }
      p.needsUpdate = c.needsUpdate = true
    }
    const basin = s.w && !s.w.pool ? s.w : undefined
    const source = f ?? basin
    this.flecks.visible = !!source && (!f || f.time > 14)
    if (!source) return
    const rng = random(w.seed ^ source.x ^ source.z),
      rain = random(w.seed ^ source.x ^ 0xa041),
      o = new T.Object3D()
    if (f && this.drip.visible)
      for (let i = 0; i < 38; i++) {
        o.position.set(
          f.x + 2 + rain() * 0.4,
          2.7 - ((t * 3 + rain() * 3) % 2.7),
          f.z + rain() * 0.57,
        )
        o.updateMatrix()
        this.drip.setMatrixAt(i, o.matrix)
      }
    this.drip.instanceMatrix.needsUpdate = true
    for (let i = 0; i < 24; i++) {
      o.position.set(
        source.x + rng() * 8 - 4 + 0.16 * Math.sin(t * 0.38 + i),
        (f ? rise(f) : 0) + 0.016 + 0.01 * Math.sin(t + i),
        source.z + rng() * 8 - 4 + 0.2 * Math.cos(t * 0.28 + i),
      )
      o.rotation.set(0.06 * Math.sin(t + i), rng() * 6 + t * 0.025, 0.04)
      o.updateMatrix()
      this.flecks.setMatrixAt(i, o.matrix)
    }
    this.flecks.instanceMatrix.needsUpdate = true
  }
}
