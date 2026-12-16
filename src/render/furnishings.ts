import { BufferAttribute } from 'three/webgpu'
import { decode } from './decode'
import chair from './models/CH-01.bin?url&inline'
import visitor from './models/CH-02.bin?url&inline'
import carton from './models/BX-01.bin?url&inline'
import crate from './models/BX-02.bin?url&inline'
import door from './models/LK-02.bin?url&inline'

// Project each face in metres before normalization. Grain then travels
// with a tipped chair or a swinging door instead of sliding across it.
function model(url: string) {
  const g = decode(url, 10000)
  const { position: p, normal: n } = g.attributes
  const uv = new BufferAttribute(new Float32Array(2 * p.count), 2)
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i))
    uv.setXY(i, x > y && x > z ? p.getZ(i) : p.getX(i), y > x && y > z ? p.getZ(i) : p.getY(i))
  }
  return g.setAttribute('uv', uv)
}

// Normalise about each collider centre before applying the seeded dimensions.
// Per-chunk instance attributes and disposal belong to the copy.
function template(url: string, w: number, h: number, d: number) {
  const geometry = model(url)
    .translate(0, -h / 2, 0)
    .scale(1 / w, 1 / h, 1 / d)
  return () => geometry.clone()
}

// The centre of the sheet between the vents is the render anchor. Mirror
// the latch and reverse the winding for the opposite aisle, leaving the
// procedural numbers facing the reader on both sides.
const right = model(door)
  .translate(0, -1.0205, -0.009)
  .scale(1 / 0.398, 1, 10)
const left = right.clone().scale(-1, 1, 1)
const triangles = left.index!.array
for (let i = 0; i < triangles.length; i += 3) {
  const swap = triangles[i]
  triangles[i] = triangles[i + 1]
  triangles[i + 1] = swap
}
export const furnishings = {
  nurseryChair: template(chair, 0.3, 0.591, 0.288),
  visitorSeat: template(visitor, 0.492, 0.904, 0.5),
  packingBox: template(carton, 0.518, 0.347, 0.423),
  shippingCrate: template(crate, 1.37, 0.86, 1.18),
  lockerRight: () => right.clone(),
  lockerLeft: () => left.clone(),
}
