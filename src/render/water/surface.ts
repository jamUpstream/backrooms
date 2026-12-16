import { at } from '../../ai/navigation'
import { CeilingLeak } from './leak'
import type { LeakSite } from '../../water/leak'
import type { Pressure } from '../../audio/water/pressure'
import { tint } from '../shade'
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
  private leak = new CeilingLeak()
  private reflected = new T.Color()
  constructor() {
    this.underside.rotation.x = this.sheet.rotation.x = -Math.PI / 2
    this.sheet.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(1089 * 3), 3))
    this.group.add(this.sheet, this.underside, this.flecks, this.leak.group)
    this.flecks.frustumCulled = false
  }
  update(
    w: Waters,
    x: number,
    y: number,
    z: number,
    t: number,
    low: boolean,
    under: boolean,
    tiles: ReadonlyMap<string, { leak?: LeakSite }>,
    yaw: number,
    audio?: Pressure,
  ) {
    const s = w.sample(x, z, y),
      a = this.underside,
      b = this.sheet
    const f = w.floods.reduce<(typeof w.floods)[number] | undefined>(
      (near, f) =>
        f.level === w.level &&
        f.storey === w.storey &&
        inside(f, x, z) < (near ? inside(near, x, z) : 25) &&
        (f.time <= 14 + f.rise || rise(f) > 0.002)
          ? f
          : near,
      undefined,
    )
    a.visible = under && !s.air && (!f || inside(f, x, z) >= 6)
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
    const site = f && tiles.get(at(f.x, f.z))?.leak
    const light = tint.value
    this.reflected.setRGB(light.x, light.y, light.z)
    this.leak.update(f, site, low, this.reflected, () => {
      if (!site || !audio) return
      const dx = site.x - x,
        dz = site.z - z
      const distance = Math.hypot(dx, dz)
      audio.drip(site.code, distance, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (1 + distance))
    })
    const height = f ? rise(f) : 0
    if (f && b.visible) {
      b.material.opacity = Math.min(1, height / 0.06) * (0.32 + 0.33 * Math.min(1, height / 0.55))
      b.material.color.setHex(0x506e70).multiply(this.reflected)
      b.position.set(f.x, height + 0.006, f.z)
      const { position: p, color: c } = b.geometry.attributes
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i),
          v = p.getY(i),
          edge = Math.max(Math.abs(u), Math.abs(v)),
          d = Math.hypot(f.x + u - x, f.z - v - z)
        const wave =
          Math.sin(u * 2 + t) * Math.cos(v * 3 + t * 0.8) + Math.cos(d * 10 - t * 5) / (d + 1)
        const swell = site
          ? T.MathUtils.smoothstep(Math.hypot(f.x + u - site.x, f.z - v - site.z), 0.65, 1.5)
          : 1
        p.setZ(i, edge >= 6 ? -height : wave * Math.min(height * 0.4, low ? 0.014 : 0.025) * swell)
        const l = edge > 5.5 ? 1.72 : 1 + wave * (low ? 0.24 : 0.14)
        c.setXYZ(i, l, l, l)
      }
      p.needsUpdate = c.needsUpdate = true
    }
    const basin = s.w && !s.w.pool ? s.w : undefined
    const source = f ?? basin
    this.flecks.count = f ? Math.min(24, Math.floor(height * 42)) : 24
    this.flecks.visible = !!source && this.flecks.count > 0
    if (!source || !this.flecks.visible) return
    const rng = random(w.seed ^ source.x ^ source.z),
      o = new T.Object3D()
    for (let i = 0; i < this.flecks.count; i++) {
      o.position.set(
        source.x + rng() * 8 - 4 + 0.16 * Math.sin(t * 0.38 + i),
        height + 0.016 + 0.01 * Math.sin(t + i),
        source.z + rng() * 8 - 4 + 0.2 * Math.cos(t * 0.28 + i),
      )
      o.rotation.set(0.06 * Math.sin(t + i), rng() * 6 + t * 0.025, 0.04)
      o.updateMatrix()
      this.flecks.setMatrixAt(i, o.matrix)
    }
    this.flecks.instanceMatrix.needsUpdate = true
  }
}
