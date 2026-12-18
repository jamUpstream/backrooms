import { BufferAttribute } from 'three/webgpu'
import { decode } from './decode'
import chair from './models/DC-01.bin?url&inline'
import settee from './models/DC-02.bin?url&inline'
import press from './models/DC-03.bin?url&inline'
import desk from './models/DC-04.bin?url&inline'

// Project the weave down the skirt continuously. Choosing the projection
// axis per normal would split the grain at every turn of a pleat.
function cover(url: string, w: number, h: number, d: number) {
  const g = decode(url, 10000)
  const p = g.attributes.position
  const uv = new BufferAttribute(new Float32Array(2 * p.count), 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const drop = h - p.getY(i)
    const radius = Math.hypot(x, z, 0.18)
    uv.setXY(i, x + (drop * x) / radius, z + (drop * z) / radius)
  }
  g.userData.bakedPatina = true
  g.setAttribute('uv', uv)
  g.translate(0, -h / 2, 0).scale(1 / w, 1 / h, 1 / d)
  return () => g.clone()
}

export const shroud = cover(chair, 0.96, 1.28, 0.968)
export const coveredSettee = cover(settee, 1.81, 1.43, 1.05)
export const coveredPress = cover(press, 1.24, 1.28, 0.968)
export const coveredDesk = cover(desk, 1.6, 1.28, 0.968)
