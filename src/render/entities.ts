import { surfacePoint } from '../ai/climb'
import * as T from 'three/webgpu'
import { apparition, vigil } from './glitch/faces'
import { Body, pad, seatedFoot, visitorStride } from './bodies'
import type { Encounters, Entity } from '../entities/encounters'
import { distance, type Point } from '../ai/navigation'
import type { View } from './view'

export function falloff() {
  const a = new Uint8Array(64 * 64 * 4)
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const d = Math.hypot(i - 31.5, j - 31.5) / 32
      a.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - d * d) ** 3)], (j * 64 + i) * 4)
    }
  const texture = new T.DataTexture(a, 64, 64)
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}
class Figure {
  body?: Body
  private shape?: ReturnType<typeof apparition>
  planes: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = []
  group = new T.Group()
  constructor(
    public e: Entity,
    view: View,
    texture: T.Texture,
  ) {
    view.scene.add(this.group)
    const shine = e.kind === 'drifter',
      above = e.kind === 'crawler'
    if (!shine && !above) this.body = new Body(e, this.group, view.mats[1])
    else {
      this.shape = apparition(above ? vigil.crawler : vigil.drifter)
      this.group.add(this.shape)
    }
    const n = above
      ? 7
      : shine
        ? 3
        : e.kind === 'listener'
          ? 5
          : e.kind === 'sitter'
            ? 7
            : e.kind === 'dark' || e.kind === 'wick' || e.kind === 'bell'
              ? 1
              : 3
    for (let i = 0; i < n; i++) {
      const mat = new T.MeshBasicMaterial({
        map: texture,
        color: shine ? 0xffd298 : 0x080604,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: shine ? T.AdditiveBlending : T.NormalBlending,
      })
      const g = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
      this.group.add(g)
      this.planes.push(g)
    }
  }
  draw(system: Encounters, view: View, p: Point) {
    const e = this.e,
      nav = system.nav
    const tile = nav.tile(e)
    const d = distance(p, e)
    this.group.visible = !!tile && d < 55
    if (!tile || !this.group.visible) return
    this.body?.update(nav, p)
    const y = nav.ground(e)
    const height = 1.24 + 0.164 * Math.sin(e.age * 1.68 + (e.seed % 5))
    if (this.shape) {
      const m = this.shape
      m.material.opacity = Math.min(1, (55 - d) / 16) * e.alpha
      if (e.kind === 'crawler') {
        // Flex only the outside of the silhouette, keeping the abdomen pinned to the ceiling.
        const source = vigil.crawler.p,
          pos = m.geometry.getAttribute('position')
        for (let j = 0; j < source.count; j++) {
          const x = source.getX(j),
            z = source.getZ(j)
          const f = Math.max(0, Math.abs(x) - 0.035)
          pos.setZ(j, z + f * 0.42 * Math.sin(e.age * 4 + z * 41 + Math.sign(x)))
        }
        pos.needsUpdate = true
        m.position.set(e.x, tile.h - 0.094, e.z)
        m.scale.set(4.6, 0.23, 5.1)
        m.material.opacity *= 0.79
      } else {
        m.position.set(e.x, height, e.z)
        m.rotation.set(
          0.14 * Math.sin(e.age * 1.6),
          e.age * 0.36,
          0.18 * Math.sin(e.age + (e.seed % 19)),
        )
        m.scale.set(2.17, 2.46, 2.17)
        const rest = vigil.drifter.p,
          pos = m.geometry.getAttribute('position')
        for (let j = 0; j < rest.count; j++) {
          const h = rest.getY(j)
          const drift = Math.max(0, -h - 0.076)
          pos.setX(
            j,
            rest.getX(j) + drift * 0.37 * Math.sin(e.age * 2.1 + h * 19 + rest.getZ(j) * 11),
          )
          pos.setZ(j, rest.getZ(j) + drift * 0.17 * Math.cos(e.age * 1.7 + h * 20))
        }
        pos.needsUpdate = true
      }
    }
    for (const [i, g] of this.planes.entries()) {
      g.material.opacity = Math.min(1, (55 - d) / 16) * e.alpha
      if (e.drop) {
        g.material.opacity *= e.drop.time / e.drop.duration
      }
      if (e.roof) {
        const foot = i ? pad(e, i % 2 === 0 ? -1 : 1, i <= 2 ? -1 : 1) : { x: 0, z: 0, lift: 0 }
        const x = -foot.x * e.form.x,
          z = foot.z * e.form.z
        g.position.set(
          e.x + x * Math.cos(e.yaw) + z * Math.sin(e.yaw),
          e.roof - 0.012,
          e.z + z * Math.cos(e.yaw) - x * Math.sin(e.yaw),
        )
        g.rotation.set(Math.PI / 2, 0, -e.yaw)
        g.scale.set((i ? 0.3 : 1.24) * e.form.x, (i ? 0.44 : 1.18) * e.form.z, 1)
        g.material.opacity *= i ? 0.79 - 0.48 * foot.lift : 0.36
      } else if (e.climb) {
        const foot = i ? pad(e, i % 2 === 0 ? -1 : 1, i <= 2 ? -1 : 1) : { x: 0, z: 0, lift: 0 }
        const at = surfacePoint(e, foot.x * e.form.x, 0.012, foot.z * e.form.z)
        g.position.set(at.x, at.y, at.z)
        g.rotation.set(at.angle - Math.PI / 2, e.yaw, 0, 'YXZ')
        g.scale.set((i ? 0.3 : 1.24) * e.form.x, (i ? 0.44 : 1.18) * e.form.z, 1)
        g.material.opacity *= i ? 0.79 - 0.48 * foot.lift : 0.36
      } else if (e.kind === 'crawler') {
        // Overlapping moving penumbras on the underside of suspended panels.
        const s = i % 2 ? -1 : 1
        const x = i ? s * (0.23 + 0.09 * Math.sin(e.age * 3 + i)) : 0.0,
          z = i ? 0.28 * (Math.ceil(i / 2) - 2) : 0
        g.position.set(e.x + x, tile.h - 0.092, e.z + z)
        g.rotation.set(Math.PI / 2, 0, i ? s * 0.86 : 0)
        g.scale.set(i ? 0.14 : 0.72, i ? 0.84 : 1.23, 1)
        g.material.opacity *= i ? 0.65 : 0.94
      } else if (e.kind === 'drifter') {
        g.position.set(e.x, i === 2 ? y + 0.026 : height, e.z)
        if (i === 2) g.rotation.set(-Math.PI / 2, 0, 0)
        else g.quaternion.copy(view.camera.quaternion)
        g.scale.setScalar([0.215, 1.51, 1.73][i])
        g.material.opacity *= [0.62, 0.117, 0.075][i] * (0.86 + 0.14 * Math.sin(3 * e.age))
      } else if (e.kind === 'sitter' && i) {
        const s = i % 2 ? -1 : 1,
          shoe = i <= 2
        const x = s * (shoe ? 0.104 : 0.22),
          z = shoe ? seatedFoot(s) - 0.038 : i <= 4 ? -0.194 : 0.197
        const c = Math.cos(e.yaw),
          sn = Math.sin(e.yaw)
        g.position.set(e.x + c * x + sn * z, y + 0.009, e.z + c * z - sn * x)
        g.rotation.set(-Math.PI / 2, 0, e.yaw)
        g.scale.set(shoe ? 0.294 : 0.134, shoe ? 0.498 : 0.134, 1)
        g.material.opacity *= shoe ? 0.81 : 0.77
      } else if (e.kind === 'listener' && i) {
        const foot = pad(e, i % 2 === 0 ? -1 : 1, i <= 2 ? -1 : 1)
        const x = foot.x * e.form.x,
          z = foot.z * e.form.z
        g.position.set(
          e.x + x * Math.cos(e.yaw) + z * Math.sin(e.yaw),
          y + 0.012,
          e.z + z * Math.cos(e.yaw) - x * Math.sin(e.yaw),
        )
        g.rotation.set(-Math.PI / 2, 0, e.yaw)
        g.scale.set(0.3 * e.form.x, 0.44 * e.form.z, 1)
        g.material.opacity *= 0.79 - 0.48 * foot.lift
      } else {
        const s = i === 1 ? -1 : 1
        const t =
          (e.stride / e.form.z / (e.kind === 'watcher' ? 1.08 : visitorStride) +
            (s > 0 ? 0.5 : 0)) %
          1
        const v = Math.max(0, (t - 0.56) / 0.44)
        const z =
          e.form.z *
          (i && e.stride === 0
            ? s * 0.044 - 0.051
            : i
              ? (t - 0.28 - v * v * (3 - 2 * v)) * (e.kind === 'watcher' ? 1.08 : visitorStride) -
                0.051
              : 0)
        const x = i
          ? s * e.form.x * (e.kind === 'watcher' ? 0.119 : e.form.large ? 0.135 : 0.104)
          : 0
        g.position.set(
          e.x + x * Math.cos(e.yaw) + z * Math.sin(e.yaw),
          y + 0.014,
          e.z + z * Math.cos(e.yaw) - x * Math.sin(e.yaw),
        )
        g.rotation.set(-Math.PI / 2, 0, e.yaw)
        g.scale.set((i ? 0.42 : 1.58) * e.form.x, (i ? 0.59 : 1.36) * e.form.z, 1)
        g.material.opacity *= i ? 0.77 : 0.464
      }
    }
  }
  dispose() {
    this.body?.dispose()
    this.shape?.geometry.dispose()
    this.shape?.material.dispose()
    for (const g of this.planes) {
      g.geometry.dispose()
      g.material.dispose()
      g.dispose()
    }
    this.group.removeFromParent()
  }
}

export class Cast {
  private figures = new Map<Entity, Figure>()
  private map?: T.Texture
  constructor(private view: View) {}
  update(system: Encounters) {
    for (const [e, f] of this.figures)
      if (!system.list.includes(e)) {
        f.dispose()
        this.figures.delete(e)
      }
    for (const e of system.list) {
      if (e.kind === 'echo') continue
      let f = this.figures.get(e)
      if (!f) {
        f = new Figure(e, this.view, (this.map ??= falloff()))
        this.figures.set(e, f)
      }
      f.draw(system, this.view, this.view.camera.position)
    }
    if (!this.figures.size && this.map) {
      this.map.dispose()
      this.map = undefined
    }
  }
}
