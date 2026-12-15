import * as T from 'three/webgpu'
import { layerTag } from '../gen/routes'
import { M, type Mooring } from '../gen/types'
import { Divider, linkCount, type Wader } from '../player/divider'
import { wakes, dividerWake } from './shade'

export class FloatingChain {
  readonly physics: Divider
  readonly meshes: T.InstancedMesh[]
  private obj = new T.Object3D()
  private up = new T.Vector3(0, 0, 1)
  private tangent = new T.Vector3()
  private wakes = wakes.map((w) => w.value)
  constructor(
    readonly anchor: Mooring,
    material: T.Material,
  ) {
    this.physics = new Divider(anchor)
    const make = (geometry: T.BufferGeometry, n: number, m: M, color: (i: number) => number) => {
      const mesh = new T.InstancedMesh(geometry, material, n)
      const surface = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3)
      const dye = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
      for (let i = 0; i < n; i++) {
        const c = color(i)
        surface.setXYZ(i, m + 32 * layerTag(1, anchor.storey), 0.67, 0)
        dye.setXYZW(i, (c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 0)
      }
      geometry.setAttribute('surface', surface)
      geometry.setAttribute('dye', dye)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere = new T.Sphere(
        new T.Vector3(anchor.x - 0.4, 0, anchor.z + anchor.length / 2),
        anchor.length * 0.5 + 0.69,
      )
      return mesh
    }
    // A rounded, ribbed polyethylene float around every eighth link.
    const profile = [
      [0.022, -0.133],
      [0.043, -0.133],
      [0.047, -0.12],
      [0.047, -0.103],
      [0.076, -0.087],
      [0.093, -0.067],
      [0.097, -0.047],
      [0.097, -0.039],
      [0.092, -0.035],
      [0.092, -0.024],
      [0.097, -0.021],
    ]
    const barrel = profile.concat(
      profile
        .slice()
        .reverse()
        .map(([x, y]) => [x, -y]),
    )
    const bobber = new T.LatheGeometry(
      barrel.map(([x, y]) => new T.Vector2(x, y)),
      28,
    ).rotateX(Math.PI / 2)
    this.meshes = [
      make(
        new T.TorusGeometry(0.026, 0.0064, 9, 24).rotateY(Math.PI / 2),
        linkCount,
        M.Metal,
        () => 0xb2a889,
      ),
      make(bobber, linkCount / 8, M.Plastic, (i) => (i % 2 ? 0xd65d35 : 0xeee7cb)),
      make(
        new T.CylinderGeometry(0.098, 0.098, 0.033, 28).rotateX(Math.PI / 2),
        linkCount / 8,
        M.Plastic,
        (i) => (i % 2 ? 0xffefd4 : 0x286785),
      ),
    ]
    this.updateMesh()
  }
  step(t: number, dt: number, player?: Wader) {
    const wave = this.physics.step(t, dt, this.wakes, player)
    if (wave && t - dividerWake.value.z > 0.45)
      dividerWake.value.set(wave.x, wave.z, t, wave.strength)
    this.updateMesh()
  }
  private updateMesh() {
    const nodes = this.physics.nodes,
      obj = this.obj
    for (let i = 0; i < linkCount; i++) {
      const a = nodes[i],
        b = nodes[i + 1]
      const tangent = this.tangent.set(b.x - a.x, b.y - a.y, b.z - a.z)
      obj.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
      obj.scale.set(1, 1, (tangent.length() + 0.026) / 0.052)
      obj.quaternion.setFromUnitVectors(this.up, tangent.normalize())
      obj.rotateZ(i % 2 ? 1.57 : 0)
      obj.updateMatrix()
      this.meshes[0].setMatrixAt(i, obj.matrix)
      if (i % 8 === 4) {
        obj.position.set(a.x, a.y, a.z)
        obj.scale.setScalar(1)
        obj.updateMatrix()
        this.meshes[1].setMatrixAt(i >> 3, obj.matrix)
        this.meshes[2].setMatrixAt(i >> 3, obj.matrix)
      }
    }
    for (const m of this.meshes) m.instanceMatrix.needsUpdate = true
  }
}
