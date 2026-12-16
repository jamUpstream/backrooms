import { instrument, servicePhone } from './inspection'
import { Group, InstancedBufferAttribute, Matrix4, Quaternion, InstancedMesh } from 'three/webgpu'
import { SIZE } from '../gen/types'
import type { Prop } from '../physics/props'
import { RES } from './contact'

type Part = { mesh: InstancedMesh; index: number; local: Matrix4 }
const unit = RES / SIZE
const deskTop = 1.1425

export class PropBatch {
  private fittings: Part[][]
  upload?: (mask: Uint8Array) => void
  private scratch?: Uint8Array
  private receivers = new Set<Prop>()
  constructor(
    readonly x: number,
    readonly z: number,
    readonly props: Prop[],
    private base: Uint8Array,
  ) {
    this.fittings = props.map(() => [])
  }
  duplicate(id: number) {
    const group = new Group()
    const families = new Set(this.fittings[id].map((part) => part.mesh))
    for (const mesh of families) {
      const parts = this.fittings[id].filter((part) => part.mesh === mesh)
      const geo = mesh.geometry.clone()
      for (const key of ['surface', 'dye']) {
        const attr = mesh.geometry.getAttribute(key)
        const copy = new InstancedBufferAttribute(
          new Float32Array(attr.itemSize * parts.length),
          attr.itemSize,
        )
        parts.forEach((p, i) => copy.copyAt(i, attr as InstancedBufferAttribute, p.index))
        geo.setAttribute(key, copy)
      }
      const clone = new InstancedMesh(geo, mesh.material, parts.length)
      parts.forEach((part, i) => clone.setMatrixAt(i, part.local))
      group.add(clone)
    }
    const p = this.props[id]
    if (p.spec.kind === 'telephone' && this.desk) {
      const copy = instrument(servicePhone)
      copy.mesh.position.y = deskTop - p.center
      group.add(copy.mesh)
    }
    return group
  }
  private desk?: ReturnType<typeof instrument>
  mountPhone(ambient: number) {
    this.desk = instrument(servicePhone, ambient)
    this.desk.mesh.matrixAutoUpdate = false
    return this.desk.mesh
  }
  moveReceiver(height: number) {
    if (this.desk) this.desk.lift.value = height
  }
  private matrix = new Matrix4()
  bind(id: number, mesh: InstancedMesh, index: number, rest: Matrix4) {
    const { spec, center } = this.props[id]
    const local = rest.clone()
    local.elements[12] -= spec.x
    local.elements[13] -= spec.y + center
    local.elements[14] -= spec.z
    this.fittings[id].push({ mesh, index, local })
  }
  sync(phone?: { x: number; z: number }) {
    const changed = new Set<InstancedMesh>()
    for (const [id, p] of this.props.entries()) {
      if (!p.dirty) continue

      const { position: v, quaternion: q } = p.body
      if (p.body.aabbNeedsUpdate) p.body.updateAABB()
      const pose = new Matrix4().makeRotationFromQuaternion(new Quaternion(q.x, q.y, q.z, q.w))
      pose.setPosition(v.x, v.y, v.z)
      for (const part of this.fittings[id]) {
        part.mesh.setMatrixAt(part.index, this.matrix.multiplyMatrices(pose, part.local))
        changed.add(part.mesh)
      }
      if (this.desk && p.spec.kind === 'telephone') {
        const { mesh } = this.desk
        mesh.matrix.makeTranslation(0, deskTop - p.center, 0).premultiply(pose)
        mesh.matrixWorldNeedsUpdate = true
      }
      if (phone && p.spec.kind === 'telephone') {
        phone.x = v.x + pose.elements[4] * 0.64
        phone.z = v.z + pose.elements[6] * 0.64
      }
    }
    for (const mesh of changed) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    return changed.size > 0
  }

  // Restore the static contact layer before stamping the current footprint.
  // The receiver can be a different room from the prop's original batch.
  shade(props: Prop[]) {
    const x0 = this.x * SIZE,
      z0 = this.z * SIZE
    const local = props.filter(({ body }) => {
      const { lowerBound: lo, upperBound: hi } = body.aabb
      return (
        hi.x >= x0 - 0.3 && lo.x <= x0 + SIZE + 0.3 && hi.z >= z0 - 0.3 && lo.z <= z0 + SIZE + 0.3
      )
    })
    if (
      local.length === this.receivers.size &&
      local.every((p) => !p.dirty && this.receivers.has(p))
    )
      return
    this.receivers = new Set(local)
    let painted = false
    for (const { body, spec } of local) {
      const { lowerBound: lo, upperBound: hi } = body.aabb
      const weight = Math.max(0, 1 - Math.max(0, lo.y - Math.min(spec.y, 0)) * 2.4)
      if (weight <= 0) continue
      const mask = (this.scratch ??= new Uint8Array(this.base.length))
      if (!painted) mask.set(this.base)
      painted = true
      const cx = ((hi.x + lo.x) * 0.5 - x0) * unit - 0.5,
        cz = ((hi.z + lo.z) * 0.5 - z0) * unit - 0.5
      const rx = ((hi.x - lo.x) * 0.5 + 0.17) * unit,
        rz = ((hi.z - lo.z) * 0.5 + 0.17) * unit
      for (let j = Math.max(0, Math.ceil(cz - rz)); j <= Math.min(RES - 1, cz + rz); j++)
        for (let i = Math.max(0, Math.ceil(cx - rx)); i <= Math.min(RES - 1, cx + rx); i++) {
          const d = Math.max(0, 1 - ((i - cx) / rx) ** 2 - ((j - cz) / rz) ** 2)
          const k = i + j * RES
          mask[k] = Math.max(mask[k], Math.round(255 * d * d * weight))
        }
    }
    if (painted) this.upload?.(this.scratch!)
    else if (this.scratch) {
      this.upload?.(this.base)
      this.scratch = undefined
    }
  }
}
