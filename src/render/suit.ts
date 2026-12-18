import * as T from 'three/webgpu'
import bind from './models/SG-18.json'

export const rig = bind as [string, number, number, number, number][]

// Each animated character needs independent transforms, even when the bind pose is shared.
export function suitBones() {
  const bones: T.Bone[] = []
  for (const [name, parent, x, y, z] of rig) {
    const b = new T.Bone()
    b.name = name
    b.position.set(x, y, z)
    if (parent >= 0) {
      const [, , px, py, pz] = rig[parent]
      b.position.sub(new T.Vector3(px, py, pz))
      bones[parent].add(b)
    }
    b.position.multiplyScalar(0.001)
    bones.push(b)
  }
  return bones
}
