import { instrument, servicePhone, ceramicFuse } from './inspection'
import * as T from 'three/webgpu'
import type { Point } from '../ai/navigation'
import type { Plan } from '../objectives/plan'
import { trails, same } from '../objectives/progress'
import type { Floor } from '../save/schema'
import { well, inside } from '../water/volumes'
import { stains } from './stains'
import { equipment, serviceStand, lockReader } from './equipment'

export class ObjectiveView {
  group = new T.Group()
  private fuse = instrument(ceramicFuse).mesh
  private phone = instrument(servicePhone)
  private ringStart = -Infinity
  private answered?: { plan: Plan; step: number; start: number }
  ring(clock: number) {
    this.ringStart = clock
  }
  answer(plan: Plan, step: number, clock: number) {
    this.answered = { plan, step, start: clock }
  }
  private key = ''
  private paint = new T.MeshBasicMaterial({ vertexColors: true })
  private local?: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  private spots?: Point[]
  private refreshSpots(seed: number, p: Floor, spots?: Point[]) {
    if (this.spots === spots) return
    this.spots = spots
    this.local?.removeFromParent()
    this.local?.geometry.dispose()
    this.local = undefined
    if (!spots?.length || !this.mesh) return
    const geometry = stains(seed, p, [], false, spots)
    if (geometry) {
      this.local = new T.Mesh(geometry, this.paint)
      this.mesh.add(this.local)
    }
  }
  private marks?: T.BufferGeometry
  private stand = instrument(serviceStand, 0.68).mesh
  private reader = instrument(lockReader, 0.79).mesh
  private card = instrument(equipment('Deep descent')).mesh
  private geom = new T.BoxGeometry()
  private mat = new T.MeshBasicMaterial({ color: 0xffffff })
  private mesh?: T.InstancedMesh
  private at = new T.Object3D()
  private color = new T.Color()
  update(
    plan: Plan,
    n: number,
    seed: number,
    p: Floor,
    hints: string,
    show: boolean,
    sealed = false,
    spots?: Point[],
    clock = 0,
  ) {
    this.group.visible = show
    const pickup = this.answered
    if (pickup) {
      const elapsed = clock - pickup.start
      if (
        show &&
        plan === pickup.plan &&
        n === pickup.step + 1 &&
        same(plan.steps[pickup.step], p) &&
        elapsed >= 0 &&
        elapsed < 2.8
      ) {
        // The call has advanced already. Leave the old stand until the handset settles.
        const v = Math.min(1, elapsed / 0.32, (2.8 - elapsed) / 0.26)
        this.phone.lift.value = 0.19 * v * v * (3 - 2 * v)
        return
      }
      this.answered = undefined
      this.ringStart = -Infinity
    }
    const t = clock - this.ringStart
    this.phone.lift.value =
      t >= 0 && t < 0.6 && t % 0.34 < 0.25 ? 0.006 * Math.abs(Math.sin(t * 43)) : 0
    if (!show) return
    if (hints === 'None') spots = undefined
    const key = [
      plan.kind,
      plan.steps[0].x,
      plan.steps[0].z,
      n,
      seed,
      p.level,
      p.storey,
      hints,
      sealed,
    ].join('/')
    // A pedestal never joins the rigid-body simulation. If a batch was
    // removed or displaced, rebuild it from the checked room coordinates.
    const support = this.stand.parent
    if (
      key === this.key &&
      (!plan.steps[n] ||
        (this.mesh?.parent === this.group &&
          this.mesh.position.lengthSq() === 0 &&
          this.mesh.quaternion.w === 1 &&
          (!same(plan.steps[n], p) ||
            (plan.steps[n].door
              ? this.reader.parent === this.mesh
              : support?.parent === this.mesh &&
                support.position.x === plan.steps[n].x &&
                support.position.z === plan.steps[n].z &&
                support.position.y === 0.985))))
    )
      return this.refreshSpots(seed, p, spots)
    this.refreshSpots(seed, p)
    this.key = key
    if (this.mesh) {
      this.marks?.dispose()
      this.marks = undefined
      this.mesh.dispose()
      this.mesh = undefined
      this.group.clear()
    }
    const step = plan.steps[n]
    if (!step) return
    const mesh = (this.mesh = new T.InstancedMesh(this.geom, this.mat, 48))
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
      if (count >= 48) return
      this.at.position.set(x, y, z)
      this.at.scale.set(w, h, d)
      this.at.rotation.y = a
      this.at.updateMatrix()
      mesh.setMatrixAt(count, this.at.matrix)
      mesh.setColorAt(count++, this.color.setHex(c))
    }
    if (!sealed && hints !== 'None') {
      this.marks = stains(seed, p, trails(plan, n, p), hints === 'Clear')
      if (this.marks) mesh.add(new T.Mesh(this.marks, this.paint))
    }
    if (same(step, p)) {
      const { x, z } = step
      const ink = 0x181a17,
        amber = 0xce8e32
      const b = (u: number, y: number, v: number, w: number, h: number, d: number, c: number) =>
        block(x + u, y, z + v, w, h, d, c)
      if (step.door) {
        this.reader.position.set(x + 0.625, 1.21, z + 0.134)
        mesh.add(this.reader)
        for (let j = 0; j < 3; j++)
          b(0.625, 1.305 - 0.055 * j, 0.188, 0.08, 0.024, 0.012, sealed ? 0xb2301b : 0x88d898)
        b(sealed ? 0.59 : 0.66, 1.102, 0.21, 0.03, 0.035, 0.052, amber)
      } else {
        const pool = well(seed, p.level, p.storey, Math.floor(x / 12), Math.floor(z / 12))
        if (pool && inside(pool, x, z) < 4.8) {
          b(0, -0.081, 0, 0.66, 0.164, 0.62, ink)
          for (const u of [-0.29, 0.29]) b(u, -0.048, 0, 0.083, 0.044, 0.63, amber)
        }
        const item =
          plan.kind === 'Signal'
            ? this.phone.mesh
            : plan.kind === 'Fuse chain'
              ? this.fuse
              : this.card
        const approach = step.path[Math.max(0, step.path.length - 5)]
        item.position.set(x, 0.985, z)
        item.rotation.y = Math.atan2(approach.x - x, approach.z - z) + 0.12
        // The pickup owns its mounting so both turn toward the same approach.
        this.stand.position.set(0, -0.985, 0)
        item.add(this.stand)
        mesh.add(item)
      }
    }
    mesh.count = count
    mesh.computeBoundingSphere()
    this.refreshSpots(seed, p, spots)
  }
}
