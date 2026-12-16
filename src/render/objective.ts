import * as T from 'three/webgpu'
import type { Plan } from '../objectives/plan'
import { trails, same } from '../objectives/progress'
import type { Floor } from '../save/schema'
import { well, inside } from '../water/volumes'
import { terrain } from '../gen/routes'

export class ObjectiveView {
  group = new T.Group()
  private key = ''
  private geom = new T.BoxGeometry()
  private mat = new T.MeshBasicMaterial({ color: 0xffffff })
  private mesh?: T.InstancedMesh
  private at = new T.Object3D()
  private color = new T.Color()
  update(plan: Plan, n: number, seed: number, p: Floor, hints: string, show: boolean) {
    this.group.visible = show
    if (!show) return
    const key = [
      plan.kind,
      plan.steps[0].x,
      plan.steps[0].z,
      n,
      seed,
      p.level,
      p.storey,
      hints,
    ].join('/')
    // A pedestal never joins the rigid-body simulation. If a batch was
    // removed or displaced, rebuild it from the checked room coordinates.
    if (
      key === this.key &&
      (!plan.steps[n] ||
        (this.mesh?.parent === this.group &&
          this.mesh.position.lengthSq() === 0 &&
          this.mesh.quaternion.w === 1 &&
          this.mesh.count > 0))
    )
      return
    this.key = key
    if (this.mesh) {
      this.mesh.dispose()
      this.mesh = undefined
      this.group.clear()
    }
    const step = plan.steps[n]
    if (!step) return
    const mesh = (this.mesh = new T.InstancedMesh(this.geom, this.mat, 1024))
    this.group.add(mesh)
    let count = 0
    const block = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      a = 0,
    ) => {
      if (count >= 1024) return
      this.at.position.set(x, y, z)
      this.at.scale.set(w, h, d)
      this.at.rotation.y = a
      this.at.updateMatrix()
      mesh.setMatrixAt(count, this.at.matrix)
      mesh.setColorAt(count++, this.color.setHex(c))
    }
    if (hints !== 'None')
      for (const route of trails(plan, n, p)) {
        for (let i = 2; i < route.length - 2; i += hints === 'Clear' ? 10 : 19) {
          const { x, z } = route[i],
            end = route[i + 2]
          const a = Math.atan2(end.x - x, end.z - z)
          for (const k of [-1, 1]) {
            const r = a + 0.6 * k
            block(
              x - Math.sin(r) * 0.085,
              terrain(seed, p.level, x, z, p.storey) + 0.012,
              z - Math.cos(r) * 0.085,
              0.046,
              0.008,
              0.19,
              k > 0 ? 0xb68b35 : 0xceab50,
              r,
            )
          }
        }
      }
    if (same(step, p)) {
      const { x, z } = step
      const steel = 0x363831,
        ink = 0x181a17,
        amber = 0xce8e32,
        ivory = 0xd9ceb1
      const b = (u: number, y: number, v: number, w: number, h: number, d: number, c: number) =>
        block(x + u, y, z + v, w, h, d, c)
      if (step.door) {
        b(0.625, 1.21, 0.134, 0.17, 0.35, 0.075, steel)
        for (let j = 0; j < 3; j++) b(0.625, 1.32 - 0.055 * j, 0.177, 0.095, 0.024, 0.02, amber)
      } else {
        const pool = well(seed, p.level, p.storey, Math.floor(x / 12), Math.floor(z / 12))
        if (pool && inside(pool, x, z) < 4.8) {
          b(0, -0.081, 0, 0.66, 0.164, 0.62, ink)
          for (const u of [-0.29, 0.29]) b(u, -0.048, 0, 0.083, 0.044, 0.63, amber)
        }
        b(0, 0.04, 0, 0.46, 0.08, 0.41, ink)
        b(0, 0.49, 0, 0.31, 0.88, 0.26, steel)
        b(0, 0.85, 0, 0.32, 0.046, 0.27, amber)
        b(0, 0.95, 0, 0.45, 0.07, 0.38, 0x615b4c)
        for (let i = 0; i < 5; i++) b(0, 0.34 + i * 0.048, 0.131, 0.22, 0.022, 0.012, ink)
        if (plan.kind === 'Signal') {
          b(0, 1.05, 0, 0.35, 0.13, 0.23, 0x722b1d)
          for (const u of [-0.137, 0.137]) b(u, 1.15, -0.032, 0.09, 0.097, 0.118, ink)
          b(0, 1.208, -0.038, 0.34, 0.052, 0.067, 0x292322)
          for (let i = 0; i < 12; i++)
            b(
              ((i % 3) - 1) * 0.041,
              1.121,
              0.024 + Math.floor(i / 3) * 0.023,
              0.03,
              0.016,
              0.017,
              ivory,
            )
          b(0.122, 1.125, 0.066, 0.029, 0.016, 0.023, 0xffc567)
        } else if (plan.kind === 'Deep descent') {
          b(0, 1.085, 0, 0.21, 0.15, 0.014, ivory)
          b(0, 1.117, 0.01, 0.21, 0.029, 0.008, ink)
          b(-0.058, 1.055, 0.012, 0.052, 0.055, 0.01, amber)
        } else {
          for (let i = 0; i < 14; i++) {
            const a = (i * Math.PI) / 7
            block(
              x + 0.049 * Math.cos(a),
              1.13,
              z + 0.049 * Math.sin(a),
              0.024,
              0.206,
              0.021,
              ivory,
              -a,
            )
          }
          for (const y of [1.015, 1.25]) b(0, y, 0, 0.12, 0.058, 0.12, amber)
          b(0, 1.14, 0.057, 0.065, 0.051, 0.008, 0x942f22)
        }
      }
    }
    mesh.count = count
    mesh.computeBoundingSphere()
  }
}
