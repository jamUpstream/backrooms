import * as T from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  normalWorld,
  positionLocal,
  positionWorld,
  uniform,
  vec3,
  vec4,
  modelWorldMatrix,
  varying,
  mix,
  rotate,
  normalLocal,
} from 'three/tsl'
import { tint, torch } from './incident'
import batteryModel from './models/BT-09.bin?url&inline'
import waterModel from './models/AW-01.bin?url&inline'
import fuseModel from './models/CF-32.bin?url&inline'
import light from './models/FL-03.bin?url&inline'
import phone from './models/TL-12.bin?url&inline'

// scripts/models/bake.py writes little-endian vertices at 10 micrometre precision.
// Vite embeds these in the build so first pickup needs no secondary network request.
function decode(url: string) {
  const raw = atob(url.slice(url.indexOf(',') + 1))
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const view = new DataView(bytes.buffer)
  const count = view.getUint32(0, true)
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const paint = new Float32Array(count * 3)
  const finish = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const offset = 4 + i * 14
    for (let c = 0; c < 3; c++) {
      positions[i * 3 + c] = view.getInt16(offset + c * 2, true) / 100000
      normals[i * 3 + c] = view.getInt8(offset + 6 + c) / 127
      paint[i * 3 + c] = (bytes[offset + 9 + c] / 255) ** 2
    }
    finish[i * 2] = bytes[offset + 12] / 255
    finish[i * 2 + 1] = bytes[offset + 13] / 255
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
  geometry.setAttribute('paint', new T.BufferAttribute(paint, 3))
  geometry.setAttribute('finish', new T.BufferAttribute(finish, 2))
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer, 4 + 14 * count), 1))
  geometry.computeBoundingSphere()
  return geometry
}
export const batteryCell = decode(batteryModel)
export const almondTin = decode(waterModel)
export const ceramicFuse = decode(fuseModel)
export const inspectionLight = decode(light)
export const servicePhone = decode(phone)
// Include the raised handset in the frustum test.
servicePhone.boundingSphere!.radius += 0.32

const footprint = new T.PlaneGeometry()
const shadow = new T.MeshBasicNodeMaterial({
  transparent: true,
  depthWrite: false,
  color: 0x100a04,
})
shadow.opacityNode = positionLocal.xy.length().smoothstep(0.18, 0.49).oneMinus().mul(0.65)

export function instrument(geometry: T.BufferGeometry, ambient = 1) {
  const mat = new T.MeshBasicNodeMaterial()
  const lift = uniform(0)
  const fill = uniform(ambient)
  const pickup = geometry === ceramicFuse || geometry === almondTin || geometry === batteryCell
  const finish = attribute('finish', 'vec2')
  let normal = normalWorld.normalize()
  if (geometry === servicePhone) {
    // Clear the cradle before tipping the ear cup. Fade the transform
    // along the spring, leaving the lower strain relief fixed to the case.
    const reach = lift.smoothstep(0.035, 0.19)
    const turn = vec3(reach.mul(-0.65), 0, reach.mul(0.55))
    const pivot = vec3(0, 0.154, -0.061)
    const target = rotate(positionLocal.sub(pivot), turn)
      .add(pivot)
      .add(vec3(reach.mul(0.058), lift, reach.mul(0.133)))
    mat.positionNode = mix(positionLocal, target, finish.y)
    const turned = mix(normalLocal, rotate(normalLocal, turn), finish.y)
    normal = varying(modelWorldMatrix.mul(vec4(turned, 0)).xyz).normalize()
  }
  const view = cameraPosition.sub(positionWorld).normalize()
  const key = vec3(-0.29, 0.89, 0.36)
  const half = view.add(key).normalize()
  const sheen = finish.x.oneMinus()
  const spec = normal.dot(half).max(0).pow(sheen.mul(85).add(15)).mul(sheen).mul(0.62)
  const beam = view.dot(torch).negate().smoothstep(0.86, 0.99).mul(normal.dot(view).max(0))
  const diffuse = normal.dot(key).mul(0.46).add(0.63).max(0.15)
  const paint = attribute('paint', 'vec3')
  const light = beam.add(fill)
  let base = paint.mul(diffuse.mul(fill).add(beam.mul(pickup ? 0.62 : 0.86)))
  if (pickup) {
    // A broad ceiling strip and a darker floor in polished surfaces.
    const reflection = normal.mul(view.dot(normal).mul(2)).sub(view)
    const strip = reflection.y.sub(0.55).abs().smoothstep(0.02, 0.4).oneMinus()
    const sky = reflection.y.mul(0.19).add(0.52)
    const highlight = paint.mul(sky.add(strip.mul(0.81))).mul(light)
    base = mix(base, highlight, finish.y.mul(sheen))
  }
  mat.colorNode = base.add(vec3(1, 0.96, 0.86).mul(spec).mul(light)).mul(tint)
  const mesh = new T.Mesh(geometry, mat)
  if (pickup) {
    const shade = new T.Mesh(footprint, shadow)
    shade.rotation.x = -Math.PI / 2
    shade.position.y = geometry === ceramicFuse ? 0.001 : 0
    if (geometry === batteryCell) shade.scale.set(0.185, 0.14, 1)
    else shade.scale.setScalar(geometry === ceramicFuse ? 0.25 : 0.21)
    mesh.add(shade)
  }
  return { mesh, lift }
}
