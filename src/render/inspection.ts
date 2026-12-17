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
import marker from './models/MK-18.bin?url&inline'
import batteryModel from './models/BT-09.bin?url&inline'
import waterModel from './models/AW-01.bin?url&inline'
import fuseModel from './models/CF-32.bin?url&inline'
import light from './models/FL-03.bin?url&inline'
import phone from './models/TL-12.bin?url&inline'

import { decode } from './decode'
export const markerPen = decode(marker, 10000)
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
  const pickup =
    geometry === markerPen ||
    geometry === ceramicFuse ||
    geometry === almondTin ||
    geometry === batteryCell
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
    if (geometry === markerPen) {
      shade.scale.set(0.28, 0.078, 1)
      shade.position.y = 0.001
    } else if (geometry === batteryCell) shade.scale.set(0.185, 0.14, 1)
    else shade.scale.setScalar(geometry === ceramicFuse ? 0.25 : 0.21)
    mesh.add(shade)
  }
  return { mesh, lift }
}
