import * as T from 'three/webgpu'
import { cameraPosition, normalWorld, positionLocal, positionWorld, vec3 } from 'three/tsl'
import { inspectionLight, instrument } from './inspection'
import bind from './models/SG-18.json'
import { decode } from './decode'
import model from './models/SG-18.bin?url&inline'
import type { World } from './world'
import type { Player } from '../player/player'

const layer = 27
// Reflect the eye across the glass and look along +Z. Its right axis is
// -X, so the matching pane UVs run right to left.
export function throughGlass(
  cam: T.PerspectiveCamera,
  eye: T.Vector3,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const d = eye.z - z
  cam.position.set(eye.x, eye.y, z - d)
  cam.rotation.set(0, Math.PI, 0)
  cam.near = d
  cam.far = d + 28
  cam.projectionMatrix.makePerspective(
    eye.x - x - w / 2,
    eye.x - x + w / 2,
    y - eye.y + h / 2,
    y - eye.y - h / 2,
    d,
    cam.far,
    cam.coordinateSystem,
  )
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
}

export function silhouette() {
  const g = decode(model, 10000)
  const { position, normal, paint } = g.attributes
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const rim = 1 - Math.abs(normal.getZ(i))
    const l =
      0.32 + 1.06 * Math.max(0, 0.86 * normal.getY(i) - 0.44 * normal.getX(i)) + 2.1 * rim ** 3
    colors.setXYZ(i, paint.getX(i) * l, paint.getY(i) * l, paint.getZ(i) * l)
  }
  g.setAttribute('color', colors)
  // The finish bytes store a child joint and its share of the weight.
  // The other influence is always its direct parent in the Blender rig.
  const rig = bind as [string, number, number, number, number][]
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
  const indices = new T.Uint16BufferAttribute(new Uint16Array(position.count * 4), 4)
  const weights = new T.Float32BufferAttribute(new Float32Array(position.count * 4), 4)
  for (let i = 0; i < position.count; i++) {
    const child = Math.round(g.attributes.finish.getX(i) * 255)
    const weight = g.attributes.finish.getY(i)
    indices.setXYZW(i, child, Math.max(0, rig[child][1]), 0, 0)
    weights.setXYZW(i, weight, 1 - weight, 0, 0)
  }
  g.setAttribute('skinIndex', indices)
  g.setAttribute('skinWeight', weights)
  const body = new T.SkinnedMesh(g, new T.MeshBasicMaterial({ vertexColors: true }))
  body.add(bones[0])
  body.bind(new T.Skeleton(bones))

  body.layers.set(layer)
  body.frustumCulled = false
  body.visible = false
  return body
}

// FL-03 is modelled down +X. Put the centre of its rubber sleeve between
// the thumb and curled fingers, with the bezel pointing along the knuckles.
function heldLight() {
  const { mesh } = instrument(inspectionLight, 0.46)
  mesh.name = 'FL-03'
  mesh.rotation.y = -Math.PI / 2
  mesh.position.set(-0.049, -0.066, 0.032)
  mesh.layers.set(layer)
  mesh.visible = false

  // An illuminated reflector and a soft halo seen head-on, confined to
  // the glass pass. The real beam is already lighting the world.
  const mat = new T.MeshBasicNodeMaterial({
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const facing = cameraPosition.sub(positionWorld).normalize().dot(normalWorld)
  const radius = positionLocal.xy.length()
  const core = radius.smoothstep(0.032, 0.043).oneMinus()
  const flare = radius.mul(-22).exp().mul(facing.smoothstep(0.91, 1))
  const hot = radius.smoothstep(0.006, 0.038).oneMinus()
  mat.colorNode = vec3(1, 0.93, 0.75).mul(hot.mul(3).add(core).add(0.87))
  mat.opacityNode = core.mul(0.85).add(flare).mul(facing.smoothstep(0.25, 0.96))
  const lens = new T.Mesh(new T.PlaneGeometry(0.42, 0.42), mat)
  lens.position.x = 0.16
  lens.rotation.y = Math.PI / 2
  lens.layers.set(layer)
  mesh.add(lens)
  return mesh
}

// Drive the same rig as the studio scene. Angles are local to the Y-up
// bind pose. One unit of the player's stride corresponds to one footfall.
export class ReflectionRig {
  readonly body = silhouette()
  private joint = Object.fromEntries(this.body.skeleton.bones.map((b) => [b.name, b]))
  private previous = -1
  private last = new T.Vector3()
  private forward = 0
  private lateral = 0
  private turn = 0

  private light = heldLight()
  private raise = 0
  private parentPose = new T.Quaternion()
  private target = new T.Quaternion()
  private angles = new T.Euler()

  constructor() {
    // The positive X side of this Blender rig is labelled L.
    this.joint['hand.L'].add(this.light)
  }

  private holdLight(aim: number, tuck: number, sway: number) {
    const b = this.joint
    const amount = T.MathUtils.smoothstep(this.raise, 0, 1)
    // Counter the moving chest in player space. Each target is relative to
    // the preceding raised joint, so the wrist stays steady during a step.
    const parent = this.parentPose.copy(b.spine.quaternion).multiply(b.chest.quaternion)
    const pose = (bone: T.Bone, x: number, roll: number) => {
      const q = this.target.setFromEuler(this.angles.set(x, 0, roll, 'XZY'))
      bone.quaternion.slerp(parent.invert().multiply(q), amount)
      parent.copy(q)
    }
    const tilt = T.MathUtils.clamp(aim, -0.95, 0.95)
    // Close to the glass the elbow swings out so the forearm can fold
    // alongside the upper arm without the bezel crossing the pane.
    pose(b['arm.L'], 0.88 + 0.32 * tilt - 1.04 * tuck + sway, 0.29 + 0.5 * tuck)
    pose(b['forearm.L'], 2.38 + 0.56 * tilt + 0.51 * tuck, -0.14 - 0.33 * tuck)
    pose(b['hand.L'], Math.PI + tilt, -0.08)
    for (const digit of ['Little', 'Ring', 'Middle', 'Index', 'Thumb']) {
      const finger = b[digit + '.L']
      const curl = digit === 'Thumb' ? -1.85 : digit === 'Little' ? -0.92 : -1.03
      finger.rotation.z += (curl - finger.rotation.z) * amount
    }
  }

  animate(p: Player, t: number, distance = Infinity, aim = p.pitch) {
    const dt = t - this.previous
    const dx = p.x - this.last.x,
      dz = p.z - this.last.z
    const continuous = this.previous >= 0 && dt > 0 && dt < 0.24 && Math.hypot(dx, dz) < 1.2
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw)
    const scale = continuous ? 1 / (dt * (p.running ? 4.45 : p.quietStep ? 1.02 : 1.88)) : 0
    const gain = continuous ? 1 - Math.exp(-dt * 16) : 1
    const axis = (n: number) => T.MathUtils.clamp(n, -1, 1)
    this.forward += (axis((-s * dx - c * dz) * scale) - this.forward) * gain
    this.lateral += (axis((c * dx - s * dz) * scale) - this.lateral) * gain
    this.turn +=
      ((continuous ? axis(Math.sin(p.yaw - this.last.y) / dt / 4) : 0) - this.turn) * gain
    this.last.set(p.x, p.yaw, p.z)
    this.previous = t
    const b = this.joint
    const low = T.MathUtils.clamp((1.7 - p.height) / 0.58, 0, 1)
    const phase = Math.PI * p.footfalls
    const stride = Math.cos(phase)
    const weight = Math.min(1, Math.hypot(this.forward, this.lateral))
    const run = Number(p.running) * weight
    const inhale = Math.sin(1.87 * t)
    const pitch = -0.066 - 0.48 * low - 0.12 * run + 0.009 * inhale
    const lean = 0.94 * p.lean
    const z = 0.245 * low
    const shift = 0.024 * weight * Math.sin(phase) + 0.105 * p.lean
    const reach = (0.306 + 0.093 * run - 0.134 * low) * this.forward * stride
    const lateral = 0.049 * this.lateral * stride
    const base = Math.sqrt(
      Math.max(0.1, 0.9 ** 2 - reach ** 2 - (Math.abs(lateral) + Math.abs(shift)) ** 2),
    )
    const hip = base + 0.071 - 0.49 * low
    b.hips.position.set(shift, hip, z)
    b.spine.rotation.set(pitch * 0.64, 0, -lean * 0.61)
    b.chest.rotation.set(pitch * 0.36, -0.26 * reach + 0.08 * this.turn, -lean * 0.39)
    b.neck.rotation.set(-0.062 + 0.19 * low, 0.08 * this.turn, 0.037)
    b.head.rotation.set(
      T.MathUtils.clamp(p.pitch * 0.72, -0.41, 0.78) + 0.32 * low,
      0.107 * this.turn,
      0.055 + p.roll + lean * 0.39,
    )
    for (const sign of [-1, 1]) {
      const suffix = sign > 0 ? '.L' : '.R'
      const lift = Math.max(0, -sign * Math.sin(phase)) ** 2 * weight * (0.084 + 0.067 * run)
      // Analytic two-link leg solve. Roll the plane for sideways steps,
      // then counter-rotate the ankle to keep the shoe on the floor.
      const y = hip - 0.075 - lift
      const x = sign * lateral - shift
      const roll = Math.atan2(x, y)
      const dz = z + sign * reach
      const d = Math.hypot(y, x, dz)
      const bend = Math.acos(Math.min(1, d / 0.9))
      const a = Math.atan2(dz, Math.hypot(x, y)) + bend
      b['thigh' + suffix].rotation.set(a, 0, roll, 'ZXY')
      b['shin' + suffix].rotation.x = -2 * bend
      b['foot' + suffix].rotation.set(2 * bend - a, 0, -roll, 'XYZ')
      b['skirt' + suffix].rotation.set(0.88 * a, 0, roll * 0.55, 'ZXY')
      const swing = -sign * reach
      b['arm' + suffix].rotation.set(
        swing - 0.125 + pitch * 0.37 + 0.63 * low - 0.2 * run,
        0,
        sign * (0.025 + 0.14 * low) + lean * 0.7,
      )
      b['forearm' + suffix].rotation.set(0.067 + 0.52 * run + 1.23 * low + 0.018 * inhale, 0, 0)
      b['hand' + suffix].rotation.set(0.08 * swing + 0.025 * inhale, 0, 0)
      for (const finger of ['Little', 'Ring', 'Middle', 'Index', 'Thumb'])
        b[finger + suffix].rotation.z = -sign * (0.052 + 0.26 * run + 0.028 * inhale)
    }
    const lit = p.hasTorch && p.torch && p.battery > 0
    this.light.visible = lit
    const step = continuous ? dt / 0.24 : 1
    this.raise = T.MathUtils.clamp(this.raise + (lit ? step : -step), 0, 1)
    if (this.raise > 0) {
      const tuck = 1 - T.MathUtils.smoothstep(distance, 0.32, 0.85)
      this.holdLight(aim, tuck, 0.012 * inhale + 0.055 * reach)
    }
    this.body.position.set(p.x, 0, p.z)
    this.body.rotation.y = p.yaw
  }
}

export class Silver {
  private actor?: ReflectionRig
  private target = new T.RenderTarget(1, 1)
  private lens = new T.PerspectiveCamera()
  private planes = new T.Group()
  private glass = new T.MeshBasicMaterial({
    map: this.target.texture,
    color: 0xc7d5cf,
    transparent: true,
    opacity: 0.93,
  })

  constructor(private scene: T.Scene) {
    scene.add(this.planes)
    this.lens.layers.enable(layer)
  }
  private pose(p: Player, t: number, distance: number, aim: number) {
    if (!this.actor) {
      this.actor = new ReflectionRig()
      this.scene.add(this.actor.body)
    }
    this.actor.animate(p, t, distance, aim)
    this.actor.body.visible = true
    return this.actor.body
  }
  // Only the reflected camera has the operator layer. Never include it
  // in the regular camera, shadow, depth, screenshot or portal passes.
  update(
    renderer: T.WebGPURenderer,
    cam: T.PerspectiveCamera,
    world: World | undefined,
    p: Player,
    t: number,
    quality: number,
  ) {
    this.planes.visible = false
    if (!world) return
    const eye = cam.position
    const tile = world.tiles.get(Math.floor(eye.x / 12) + ',' + Math.floor(eye.z / 12))
    if (!tile || (tile.scene !== 'waiting' && tile.scene !== 'lounge')) return
    const bank = tile.scene === 'waiting'
    const x = 12 * tile.x + (bank ? 6 : 3.53),
      y = bank ? 1.625 : 1.69,
      z = 12 * tile.z + (bank ? 2.262 : 2.24)
    const width = bank ? 8.501 : 2.04,
      height = bank ? 1.407 : 1.09
    if (eye.z - z < 0.12 || eye.z - z > 9.8) return
    if (
      !new T.Frustum()
        .setFromProjectionMatrix(
          new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
          cam.coordinateSystem,
        )
        .intersectsBox(
          new T.Box3(
            new T.Vector3(x - width / 2, y - height / 2, z),
            new T.Vector3(x + width / 2, y + height / 2, z),
          ),
        )
    )
      return
    if (!this.planes.children.length || this.planes.userData.bank !== bank) {
      for (const child of this.planes.children) (child as T.Mesh).geometry.dispose()
      this.planes.clear()
      this.planes.userData.bank = bank
      const pane = bank ? 0.677 : width
      for (let i = 0; i < (bank ? 10 : 1); i++) {
        const offset = bank ? (i < 5 ? -2.47 : 2.47) + ((i % 5) - 2) * 0.721 : 0
        const geo = new T.PlaneGeometry(pane, height)
        const uv = geo.attributes.uv
        for (let j = 0; j < uv.count; j++)
          uv.setXY(j, 0.5 - (offset + geo.attributes.position.getX(j)) / width, 1 - uv.getY(j))
        const glass = new T.Mesh(geo, this.glass)
        glass.position.x = offset
        this.planes.add(glass)
      }
    }
    const size = quality >= 4 ? 192 : quality < 2 ? 320 : 448
    this.target.setSize(bank ? size * 3 : size * 2, size)
    this.planes.position.set(x, y, z)
    this.lens.coordinateSystem = renderer.coordinateSystem
    throughGlass(this.lens, eye, x, y, z, width, height)
    const body = this.pose(p, t, eye.z - z, cam.rotation.x)
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(this.target)
      renderer.render(this.scene, this.lens)
    } finally {
      renderer.setRenderTarget(previous)
      body.visible = false
    }
    this.planes.visible = true
  }
}
