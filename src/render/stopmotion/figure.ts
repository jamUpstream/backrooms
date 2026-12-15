import * as T from 'three/webgpu'
import { Walk, offset, norm, type Joint, type Chain } from '../../anim/skeleton'
import type { Puppet } from '../../levels/motion/actors'
import { earth } from '../../levels/motion/layout'
import { Kit, iron, paints, ivory, type Batch } from './kit'
import type { Studio } from './studio'
import { puppet } from './props'

const up = new T.Vector3(0, 1, 0)
function point(node: T.Object3D, p: Joint) {
  node.position.set(p.x, p.y, p.z)
}
export class Figure extends T.Group {
  private walk = new Walk()
  private skins: Batch[] = []
  private hip = new T.Bone()
  private torso = new T.Bone()
  private neck = new T.Bone()
  private head = new T.Bone()
  private chains: ((c: Chain, base: Joint, heel: number) => void)[] = []
  constructor(
    studio: Pick<Studio, 'surface'>,
    private hostile: boolean,
    index: number,
  ) {
    super()
    this.visible = false
    const coat = hostile ? 0x362236 : paints[index],
      face = hostile ? 0xd3bf97 : 0xf0af6e
    const skin = (parent: T.Object3D, k: Kit) => {
      const b = k.build(studio)
      parent.add(b)
      this.skins.push(b)
      return b
    }
    this.hip.name = 'hip'
    this.torso.name = 'torso'
    this.neck.name = 'neck'
    this.head.name = 'head'
    this.add(this.hip)
    this.hip.add(this.torso)
    this.torso.add(this.neck)
    this.neck.add(this.head)
    const body = new Kit()
    body.ball(coat, 0, 0, 0, 0.556, 0.736, 0.4)
    for (let j = 0; j < 5; j++)
      body.ball(hostile ? ivory : iron, 0, -0.13 + j * 0.076, 0.193, 0.044, 0.047, 0.035)
    body.ball(iron, 0, -0.17, 0, 0.53, 0.07, 0.383)
    skin(this.torso, body)
    const collar = new Kit()
    collar.post(face, 0, 0.113, 0, 0.186, 0.369, 0.19)
    collar.ball(coat, 0, 0.04, 0, 0.39, 0.135, 0.38)
    skin(this.neck, collar)
    skin(this.head, puppet(hostile, index)).position.y = -1.42
    for (let i = 0; i < 4; i++) {
      const arm = i % 2 === 1
      const parent = arm ? this.torso : this.hip,
        root = new T.Bone(),
        middle = new T.Bone(),
        end = new T.Bone()
      const side = i < 2 ? 'left' : 'right'
      root.name = side + (arm ? 'Shoulder' : 'Thigh')
      middle.name = side + (arm ? 'Elbow' : 'Shin')
      end.name = side + (arm ? 'Hand' : 'Foot')
      parent.add(root)
      root.add(middle)
      middle.add(end)
      const lengths = arm ? (hostile ? 0.47 : 0.248) : 0.36
      const pieces = [root, middle].map((node) => {
        const k = new Kit(),
          width = arm ? 0.144 : 0.164
        k.post(arm ? coat : iron, 0, lengths / 2, 0, width, lengths + 0.045, width)
        k.ball(arm ? coat : iron, 0, 0, 0, width * 1.13, width * 1.13, width * 1.13)
        k.post(
          hostile ? 0x6c483e : 0x776346,
          0,
          lengths * 0.83,
          0,
          width + 0.015,
          0.028,
          width + 0.015,
        )
        return skin(node, k)
      })
      const terminal = new Kit()
      if (arm) {
        terminal.ball(face, 0, -0.066, 0, 0.153, 0.226, 0.153)
        terminal.ball(face, i === 1 ? 0.071 : -0.071, -0.046, 0.052, 0.085, 0.105, 0.07)
      } else {
        terminal.soft(0x312327, 0, 0.012, 0.059, 0.186, 0.144, 0.308)
        terminal.soft(iron, 0, -0.052, 0.058, 0.193, 0.038, 0.315)
        terminal.ball(0x422f28, 0, 0.057, 0.023, 0.167, 0.145, 0.194)
      }
      skin(end, terminal)
      this.chains.push((c, base, heel) => {
        point(root, offset(c.root, base))
        const bones = [offset(c.hinge, c.root), offset(c.tip, c.hinge)]
        point(middle, bones[0])
        point(end, bones[1])
        end.rotation.x = heel
        for (const [j, v] of bones.entries()) {
          pieces[j].quaternion.setFromUnitVectors(up, new T.Vector3(v.x, v.y, v.z).normalize())
          pieces[j].scale.y = norm(v) / lengths
        }
      })
    }
  }
  pose(v: Puppet, seed: number) {
    const size = this.hostile ? 1.32 : 1
    this.visible = true
    this.position.set(v.x, 0, v.z)
    this.rotation.y = v.yaw
    this.scale.setScalar(size)
    const p = this.walk.sample(v.x, v.z, v.yaw, size, this.hostile, (x, z) => earth(seed, x, z))
    point(this.hip, p.pelvis)
    point(this.torso, offset(p.torso, p.pelvis))
    point(this.neck, offset(p.neck, p.torso))
    point(this.head, offset(p.head, p.neck))
    this.head.rotation.z = -p.pelvis.x * 1.7
    p.limbs.forEach((l, i) => {
      this.chains[i * 2](l.leg, p.pelvis, l.heel)
      this.chains[i * 2 + 1](l.arm, p.torso, 0)
    })
  }
  dispose() {
    this.removeFromParent()
    for (const mesh of this.skins) mesh.dispose()
  }
}
