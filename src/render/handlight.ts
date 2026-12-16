import * as T from 'three/webgpu'
import { instrument, inspectionLight } from './inspection'
import { startingLight } from '../player/opening'
import { beacon } from './shade'

export function handlight(scene: T.Scene) {
  const { mesh } = instrument(inspectionLight)
  scene.add(mesh)
  mesh.visible = false
  return (seed: number, show: boolean, t: number, lift = 0) => {
    mesh.visible = show
    if (!show) {
      beacon.value.w = 0
      return
    }
    const { x, z, angle, phase } = startingLight(seed)
    mesh.position.set(x + 0.1 * lift, 0.04747 + 0.32 * lift, z + 0.47 * lift)
    mesh.rotation.set(lift * 0.55, angle + 0.67 * lift, 0.05712 + 0.44 * lift, 'YXZ')
    beacon.value.set(
      mesh.position.x,
      mesh.position.z,
      mesh.rotation.y,
      (1 - lift) * (1 + 0.13 * Math.sin(t * 3 + phase)),
    )
  }
}
