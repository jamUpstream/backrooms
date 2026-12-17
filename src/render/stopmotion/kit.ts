import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { chute } from '../props'
import type { Studio } from './studio'

import { furnishings } from '../furnishings'
import { decode } from '../decode'
import camera from '../models/MO-27.bin?url&inline'
import modelTable from '../models/MO-46.bin?url&inline'
import dollhouse from '../models/MO-57.bin?url&inline'
import saloon from '../models/MO-41.bin?url&inline'
import tower from '../models/MO-44.bin?url&inline'
import crown from '../models/MO-16.bin?url&inline'
import spot from '../models/MO-82.bin?url&inline'
import lamp from '../models/MO-37.bin?url&inline'
import fountain from '../models/MO-32.bin?url&inline'

const miniature = (url: string) => {
  const master = decode(url, 10000)
  return () => master.clone()
}
const models = {
  camera: miniature(camera),
  modelTable: miniature(modelTable),
  dollhouse: miniature(dollhouse),
  saloon: miniature(saloon),
  tower: miniature(tower),
  crown: miniature(crown),
  spot: miniature(spot),
  lamp: miniature(lamp),
  fountain: miniature(fountain),
  pitWall: furnishings.pitWall,
  playMat: furnishings.playMat,
  crate: furnishings.shippingCrate,
  sofa: furnishings.sofaFrame,
  cushion: furnishings.sofaCushion,
  lockerRight: furnishings.lockerRight,
  lockerLeft: furnishings.lockerLeft,
}
const tools: Array<() => T.BufferGeometry> = [
  () => new T.BoxGeometry(),
  () => new RoundedBoxGeometry(1, 1, 1, 2, 0.072),
  () => new T.SphereGeometry(0.5, 28, 18),
  () => new T.CylinderGeometry(0.5, 0.5, 1, 36),
  () => new T.ConeGeometry(0.5, 1, 32),
  () => new T.SphereGeometry(0.5, 6, 4),
  furnishings.slide,
  () => new T.TorusGeometry(0.413, 0.087, 10, 28).scale(1, 1, 1 / 0.174),
]
const coarse = [
  tools[0],
  tools[0],
  tools[5],
  () => new T.CylinderGeometry(0.5, 0.5, 1, 6),
  () => new T.ConeGeometry(0.5, 1, 6),
  tools[5],
  () => chute(18),
  () => new T.TorusGeometry(0.413, 0.087, 5, 12).scale(1, 1, 1 / 0.174),
]
const firstModel = tools.length
tools.push(...Object.values(models))
const modelNames = Object.keys(models)
type Part = { pivot?: { x: number; z: number }; m: T.Matrix4; dye: number[]; at: number }
export const ivory = 0xffe4b1,
  iron = 0x303038,
  gold = 0xe89e38,
  brick = 0xaa4232,
  sea = 0x247687
export const paints = [0xe9563b, 0xfaad37, 0x609cad, 0x387060, 0xf4ce82, 0xc75265, 0x77a99c]
export class Kit {
  private parts = tools.map(() => [] as Part[])
  pivot?: { x: number; z: number }
  origin = new T.Matrix4()
  at = 0
  move(x = 0, y = 0, z = 0, yaw = 0) {
    this.origin.makeRotationY(yaw).setPosition(x, y, z)
  }
  add(
    kind: number,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
    glow = 0,
  ) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
      .premultiply(this.origin)
    const c = new T.Color(color)
    this.parts[kind].push({ pivot: this.pivot, m, dye: [c.r, c.g, c.b, glow], at: this.at })
  }
  box = this.add.bind(this, 0)
  soft = this.add.bind(this, 1)
  ball = this.add.bind(this, 2)
  post = this.add.bind(this, 3)
  cone = this.add.bind(this, 4)
  bead = this.add.bind(this, 5)
  chute = this.add.bind(this, 6)
  link = this.add.bind(this, 7)
  model(
    name: keyof typeof models,
    tone: number,
    x = 0,
    y = 0,
    z = 0,
    w = 1,
    h = 1,
    d = 1,
    yaw = 0,
  ) {
    this.add(firstModel + modelNames.indexOf(name), tone, x, y, z, w, h, d, 0, 0, yaw)
  }
  build(studio: Pick<Studio, 'surface'> & Partial<Pick<Studio, 'miniature'>>) {
    const batch = new Batch()
    for (const [i, parts] of this.parts.entries()) {
      if (!parts.length) continue
      const geo = tools[i]()
      const ink = new T.InstancedBufferAttribute(new Float32Array(parts.flatMap((v) => v.dye)), 4)
      geo.setAttribute('pigment', ink)
      const mesh = new T.InstancedMesh(
        geo,
        i >= firstModel ? (studio.miniature ?? studio.surface) : studio.surface,
        parts.length,
      )
      if (coarse[i] && coarse[i] !== tools[i]) {
        let simple: T.BufferGeometry | undefined
        mesh.userData.miniature = (low: boolean) => {
          if (low && !simple) {
            simple = coarse[i]()
            simple.setAttribute(
              'pigment',
              new T.InstancedBufferAttribute(new Float32Array(ink.array), 4),
            )
          }
          mesh.geometry = (low ? simple! : geo) as typeof geo
        }
        mesh.addEventListener('dispose', () => {
          mesh.geometry = geo
          simple?.dispose()
        })
      }
      parts.forEach((v, j) => mesh.setMatrixAt(j, v.m))
      mesh.computeBoundingSphere()
      batch.add(mesh)
      batch.layersOfPaint.push({ mesh, parts })
    }
    return batch
  }
}
const matrix = new T.Matrix4()
export class Batch extends T.Group {
  layersOfPaint: { mesh: T.InstancedMesh; parts: Part[] }[] = []
  swing(x: number, z: number, a: number) {
    const c = Math.cos(a),
      s = Math.sin(a)
    const swing = new T.Matrix4()
      .makeRotationY(a)
      .setPosition(x * (1 - c) - s * z, 0, z * (1 - c) + s * x)
    for (const { mesh, parts } of this.layersOfPaint) {
      for (let i = 0; i < parts.length; i++) {
        const { pivot, m } = parts[i]
        if (pivot && Math.hypot(pivot.x - x, pivot.z - z) < 0.001) {
          mesh.setMatrixAt(i, matrix.multiplyMatrices(swing, m))
          mesh.instanceMatrix.needsUpdate = true
        }
      }
    }
  }
  assemble(time: number) {
    for (const { mesh, parts } of this.layersOfPaint) {
      let changed = false
      for (let j = 0; j < parts.length; j++) {
        const part = parts[j]
        if (!part.at) continue
        const u = time - part.at
        if (u > 0.55 && mesh.instanceMatrix.array[j * 16 + 13] === Math.fround(part.m.elements[13]))
          continue
        matrix.copy(part.m)
        if (u < 0) matrix.elements[13] -= 120
        else if (u < 0.55)
          matrix.elements[13] +=
            u < 0.28 ? 3.85 * (1 - u / 0.28) : 0.19 * Math.sin((u - 0.28) * 11.64)
        mesh.setMatrixAt(j, matrix)
        changed = true
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true
    }
  }
  dispose() {
    this.removeFromParent()
    for (const { mesh } of this.layersOfPaint) {
      mesh.dispose()
      mesh.geometry.dispose()
    }
    this.clear()
    this.layersOfPaint = []
  }
}
