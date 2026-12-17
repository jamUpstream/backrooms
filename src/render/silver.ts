import * as T from 'three/webgpu'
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
      0.22 + 0.92 * Math.max(0, 0.86 * normal.getY(i) - 0.44 * normal.getX(i)) + 1.5 * rim ** 3
    colors.setXYZ(i, paint.getX(i) * l, paint.getY(i) * l, paint.getZ(i) * l)
  }
  g.setAttribute('color', colors)
  const body = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }))
  body.layers.set(layer)
  body.frustumCulled = false
  body.visible = false
  return body
}

export class Silver {
  private actor?: ReturnType<typeof silhouette>
  private rest?: T.BufferAttribute
  private target = new T.RenderTarget(1, 1)
  private lens = new T.PerspectiveCamera()
  private planes = new T.Group()
  private glass = new T.MeshBasicMaterial({
    map: this.target.texture,
    color: 0xc7d5cf,
    transparent: true,
    opacity: 0.93,
  })
  private last = new T.Vector3()
  private phase = 0

  constructor(private scene: T.Scene) {
    scene.add(this.planes)
    this.lens.layers.enable(layer)
  }
  private pose(p: Player, t: number) {
    if (!this.actor) {
      this.actor = silhouette()
      this.rest = this.actor.geometry.getAttribute('position').clone() as T.BufferAttribute
      this.scene.add(this.actor)
    }
    const a = this.actor
    const moved = Math.min(0.21, Math.hypot(p.x - this.last.x, p.z - this.last.z))
    this.last.set(p.x, 0, p.z)
    this.phase += moved * 4.7
    const gait = Math.sin(this.phase) * Math.min(1, moved * 31)
    const drop = Math.max(0, 1.7 - p.eye)
    const pitch = p.pitch * 0.6
    const { position: v, finish } = a.geometry.attributes
    const rest = this.rest!
    for (let i = 0; i < rest.count; i++) {
      const x = rest.getX(i),
        y = rest.getY(i),
        z = rest.getZ(i)
      const kind = Math.round(finish.getX(i) * 255)
      const side = Math.sign(x)
      let py = y - drop * T.MathUtils.smoothstep(y, 0.05, 0.89),
        pz = z
      if (kind === 1) {
        py += (y - 1.57) * (Math.cos(pitch) - 1) - z * Math.sin(pitch)
        pz += (y - 1.57) * Math.sin(pitch) + z * (Math.cos(pitch) - 1)
      } else if (kind === 3) {
        const foot = 1 - T.MathUtils.smoothstep(y, 0.04, 0.86)
        pz += side * gait * 0.29 * foot - 0.51 * drop * Math.sin(foot * Math.PI)
        py += 0.056 * foot * Math.max(0, gait * side)
      } else if (kind === 4) {
        const hand = Math.max(0, 1.36 - y)
        pz -= hand * side * gait * 0.4 + 0.26 * drop * hand
        py += 0.02 * Math.sin(2.2 * t) * hand
      }
      v.setXYZ(i, x, py, pz)
    }
    v.needsUpdate = true
    a.position.set(p.x, 0, p.z)
    a.rotation.y = p.yaw
    a.visible = true
    return a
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
    const body = this.pose(p, t)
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
