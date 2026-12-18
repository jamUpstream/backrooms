import * as T from 'three/webgpu'
import type { Entity } from '../entities/encounters'
import type { Variant } from '../entities/variants'
import { bind } from './glitch/faces'
import { rig, suitBones } from './suit'
import witness from './models/SG-witness.bin?url&inline'
import witnessFar from './models/SG-witness-far.bin?url&inline'
import passerby from './models/SG-passerby.bin?url&inline'
import passerbyFar from './models/SG-passerby-far.bin?url&inline'

export const visitorStride = 1.12
export const visitorMeshes = {
  witness: [bind(witness), bind(witnessFar)],
  passerby: [bind(passerby), bind(passerbyFar)],
}

const digits = ['Index', 'Middle', 'Ring', 'Little', 'Thumb']

// Solve both feet together. Lower the pelvis just enough to keep the planted
// shoe at the same contact point used by the existing foot shadow.
function step(phase: number, side: number, walking: boolean) {
  const t = (phase + (side > 0 ? 0.5 : 0)) % 1
  const swing = Math.max(0, (t - 0.56) / 0.44)
  const foot = walking ? visitorStride * (t - 0.28 - swing * swing * (3 - 2 * swing)) : side * 0.044
  const lift = 0.091 * Math.sin(swing * Math.PI)
  // Take a little of the forward overshoot out of the swing before heel
  // strike. Ground contact and stride length are unchanged.
  return { z: foot + 0.29 * swing ** 6 * (1 - swing), lift }
}

export class VisitorRig {
  private bones = suitBones()
  private joint = Object.fromEntries(this.bones.map((b) => [b.name, b]))
  private skeleton: T.Skeleton
  private local = new T.Matrix4()

  constructor() {
    this.bones[0].updateMatrixWorld(true)
    this.skeleton = new T.Skeleton(this.bones)
  }

  pose(e: Entity, variant: Variant, time: number) {
    const still = e.kind === 'witness' || e.stride === 0
    const phase = still ? 0 : e.stride / e.form.z / visitorStride
    const feet = [step(phase, -1, !still), step(phase, 1, !still)]
    const b = this.joint
    const breath = Math.sin(time * 1.73)
    const sway = still ? 0.004 * breath : 0.025 * Math.sin(phase * 2 * Math.PI)
    const low = variant === 'Bowed',
      vacant = variant === 'Vacant'
    const hip =
      0.073 + Math.min(...feet.map((f) => Math.sqrt(0.9 ** 2 - f.z ** 2 - sway ** 2) + f.lift))
    b.hips.position.set(sway, hip, 0)
    const stoop =
      (low ? -0.215 : vacant ? 0.012 : e.kind === 'passerby' ? -0.113 : -0.058) + breath * 0.009
    const turn = e.kind === 'witness' ? e.gaze : 0
    b.spine.rotation.x = stoop * 0.62
    b.chest.rotation.set(
      stoop * 0.38,
      still ? 0 : feet[1].z * 0.29,
      vacant ? -0.082 : e.kind === 'passerby' ? 0.07 : 0.018,
    )
    b.neck.rotation.set(-0.045, turn * 0.23, 0.016 * breath)
    b.head.rotation.set(
      low ? -0.39 : vacant ? 0.235 : e.kind === 'witness' ? 0.035 : -0.063,
      turn * 0.77,
      (e.seed & 1 ? 1 : -1) * (vacant ? 0.213 : e.kind === 'witness' ? 0.118 : 0.042),
      'YXZ',
    )

    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        suffix = i ? '.L' : '.R'
      const { z, lift } = feet[i]
      const y = hip - 0.075 - lift
      const down = Math.hypot(y, sway)
      const bend = Math.acos(Math.min(1, Math.hypot(down, z) / 0.9))
      const angle = Math.atan2(-z, down) + bend,
        roll = Math.atan2(-sway, y)
      b['thigh' + suffix].rotation.set(angle, 0, roll, 'ZXY')
      b['shin' + suffix].rotation.x = -2 * bend
      b['foot' + suffix].rotation.set(2 * bend - angle + 0.92 * lift, 0, -roll)
      b['skirt' + suffix].rotation.set(angle * 0.77, 0, roll * 0.65, 'ZXY')
      const swing = still ? 0.012 * breath : z * 0.71
      b['arm' + suffix].rotation.set(swing - 0.16 - stoop * 0.78, 0, side * (low ? 0.084 : 0.026))
      b['forearm' + suffix].rotation.x = 0.064 + 0.15 * Math.max(swing, 0) + 0.008 * breath
      b['hand' + suffix].rotation.set(swing * 0.19, side * 0.08, side * 0.026)
      for (let k = 0; k < digits.length; k++) {
        b[digits[k] + suffix].rotation.z =
          -side * (0.064 + k * 0.022 + (low ? 0.22 : 0) + 0.038 * Math.sin(time * 1.3 + k))
      }
    }
    this.bones[0].updateMatrixWorld(true)
    this.skeleton.update()
  }

  // Skin directly into the entity batch so world lighting, portals and
  // fades all use the same material as the other visitors.
  draw(
    kind: 'witness' | 'passerby',
    far: boolean,
    variant: Variant,
    pos: T.BufferAttribute,
    normal: T.BufferAttribute,
    dye: T.BufferAttribute,
    surface: T.BufferAttribute,
    lightAngle: number,
    gain: number,
    layer: number,
  ) {
    const cast = visitorMeshes[kind][Number(far)]
    const matrices = this.skeleton.boneMatrices!
    const lx = 0.35 * Math.sin(lightAngle),
      lz = 0.35 * Math.cos(lightAngle)
    const tint = variant === 'Bowed' ? 0.72 : variant === 'Vacant' ? 1.21 : 1
    const m = this.local.elements
    for (let i = 0; i < cast.p.count; i++) {
      const bone = Math.round(cast.finish.getX(i) * 255)
      const child = bone * 16,
        parent = Math.max(0, rig[bone][1]) * 16,
        w = cast.finish.getY(i)
      if (w === 1 || !bone) this.local.fromArray(matrices, child)
      else
        for (let j = 0; j < 15; j++) m[j] = matrices[child + j] * w + matrices[parent + j] * (1 - w)
      const x = cast.p.getX(i),
        y = cast.p.getY(i),
        z = cast.p.getZ(i)
      pos.setXYZ(
        i,
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
      )
      const a = cast.n.getX(i),
        b = cast.n.getY(i),
        c = cast.n.getZ(i)
      const nx = m[0] * a + m[4] * b + m[8] * c,
        ny = m[1] * a + m[5] * b + m[9] * c,
        nz = m[2] * a + m[6] * b + m[10] * c
      const length = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz || 1)
      normal.setXYZ(i, nx * length, ny * length, nz * length)
      const light = 0.57 + length * (lx * nx + 0.27 * ny + lz * nz)
      surface.setXYZ(i, layer, 0.031 + gain * Math.max(0.12, light), 0)
      const pigment = rig[bone][0] === 'head' && variant === 'Vacant' ? 1.1 : tint
      dye.setXYZW(
        i,
        cast.paint.getX(i) * pigment,
        cast.paint.getY(i) * pigment,
        cast.paint.getZ(i) * pigment,
        0,
      )
    }
    return cast
  }
}
