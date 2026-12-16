import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { attribute, normalWorld, positionWorld, cameraPosition, vec3 } from 'three/tsl'
import { startingLight } from '../player/opening'
import { beacon } from './shade'

// Axial profile of an anodised inspection lamp, in metres. One draw for the
// turned parts, optics, grip ribs, button and tail switch.
export function handlight(scene: T.Scene) {
  const pieces: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const mesh = g.index ? g.toNonIndexed() : g
    mesh.translate(x, y, z)
    const c = new T.Color(color)
    const rgb = new Float32Array(mesh.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    mesh.setAttribute('paint', new T.BufferAttribute(rgb, 3))
    pieces.push(mesh)
  }
  function turn(profile: number[][], tone: number) {
    const points = profile.map(([x, r]) => new T.Vector2(r, x))
    add(new T.LatheGeometry(points, 96).rotateZ(-Math.PI / 2), tone)
  }
  const rubber = 0x282720,
    alloy = 0x53534e,
    trim = 0x99978a
  turn(
    [
      [-0.178, 0],
      [-0.178, 0.027],
      [-0.173, 0.036],
      [-0.149, 0.036],
      [-0.144, 0.033],
      [0.055, 0.033],
      [0.074, 0.046],
      [0.099, 0.053],
      [0.155, 0.053],
      [0.16, 0.051],
      [0.16, 0.045],
      [0.151, 0.044],
    ],
    alloy,
  )
  turn(
    [
      [-0.129, 0.033],
      [-0.124, 0.035],
      [0.042, 0.035],
      [0.051, 0.033],
    ],
    rubber,
  )
  for (let i = 0; i < 39; i++) {
    const angle = (i * 2 * Math.PI) / 39
    add(
      new T.CylinderGeometry(0.0015, 0.0015, 0.154, 14).rotateZ(Math.PI / 2),
      0x3e3d33,
      -0.041,
      0.035 * Math.sin(angle),
      0.035 * Math.cos(angle),
    )
  }
  for (const x of [
    -0.171, -0.165, -0.158, -0.14, -0.13, 0.045, 0.058, 0.086, 0.094, 0.102, 0.11, 0.139, 0.151,
    0.159,
  ]) {
    const rr = x < 0.05 ? 0.035 : x < 0.08 ? 0.038 : x < 0.09 ? 0.051 : 0.053
    add(
      new T.TorusGeometry(rr, 0.00225, 10, 64).rotateY(Math.PI / 2),
      x === 0.151 ? trim : rubber,
      x,
    )
  }
  turn(
    [
      [0.116, 0.053],
      [0.116, 0.054],
      [0.134, 0.054],
      [0.134, 0.053],
    ],
    0xcf951e,
  )
  turn(
    [
      [0.131, 0],
      [0.132, 0.014],
      [0.138, 0.021],
      [0.15, 0.037],
      [0.156, 0.045],
    ],
    0xf0eacf,
  )
  add(new T.CylinderGeometry(0.043, 0.043, 0.002, 64).rotateZ(-Math.PI / 2), 0xffedac, 0.157)
  add(new T.CylinderGeometry(0.012, 0.014, 0.01, 32), 0x27251f, 0.065, 0.042)
  add(new T.CylinderGeometry(0.009, 0.01, 0.004, 32), 0xc9912e, 0.065, 0.048)
  add(new T.CylinderGeometry(0.021, 0.019, 0.006, 32).rotateZ(-Math.PI / 2), rubber, -0.18)
  // Lens gasket, concentric optics and recessed bezel fasteners.
  for (const radius of [0.012, 0.028, 0.041, 0.044])
    add(
      new T.TorusGeometry(radius, 0.0007, 10, 72).rotateY(Math.PI / 2),
      radius > 0.042 ? rubber : 0xead292,
      0.158,
    )
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    const y = Math.sin(angle) * 0.048,
      z = Math.cos(angle) * 0.048
    add(new T.CylinderGeometry(0.002, 0.002, 0.0017, 20).rotateZ(-Math.PI / 2), trim, 0.16, y, z)
    add(new T.BoxGeometry(0.0008, 0.0028, 0.0007).rotateX(angle), rubber, 0.161, y, z)
  }
  for (let i = 0; i < 7; i++)
    add(new T.TorusGeometry(0.035, 0.00085, 8, 64).rotateY(Math.PI / 2), rubber, -0.111 + i * 0.023)
  const mat = new T.MeshBasicNodeMaterial()
  const normal = normalWorld.normalize()
  const half = cameraPosition
    .sub(positionWorld)
    .normalize()
    .add(vec3(-0.26, 0.89, 0.32))
    .normalize()
  const spec = normal.dot(half).max(0).pow(40)
  mat.colorNode = attribute('paint', 'vec3')
    .mul(normal.y.mul(0.46).add(0.79))
    .add(vec3(0.72, 0.64, 0.45).mul(spec))
  const mesh = new T.Mesh(mergeGeometries(pieces), mat)
  scene.add(mesh)
  mesh.visible = false
  return (seed: number, show: boolean, t: number, lift = 0) => {
    mesh.visible = show
    if (!show) {
      beacon.value.w = 0
      return
    }
    const { x, z, angle, phase } = startingLight(seed)
    mesh.position.set(x + 0.1 * lift, 0.046 + 0.32 * lift, z + 0.47 * lift)
    mesh.rotation.set(lift * 0.55, angle + 0.67 * lift, 0.054 + 0.44 * lift, 'YXZ')
    beacon.value.set(
      mesh.position.x,
      mesh.position.z,
      mesh.rotation.y,
      (1 - lift) * (1 + 0.13 * Math.sin(t * 3 + phase)),
    )
  }
}
