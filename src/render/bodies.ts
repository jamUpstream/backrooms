import { heavyBuild, appearanceOf, type Variant } from '../entities/variants'
import type { Appearance } from '../entities/peekers/family'
import { ventHeight } from '../props/lockers/placement'
import { heavyTorso, vigil, casts, bendDigit, type Cast } from './glitch/faces'
import type { Rig } from '../entities/peekers/rig'
import { inversion } from '../ai/poolListener'
import { joint, arm, leg, crawler, type Chain, type Joint } from '../anim/skeleton'
import { climbFrame, surfacePoint } from '../ai/climb'
import * as T from 'three/webgpu'
import { M } from '../gen/types'
import { layerTag } from '../gen/routes'
import type { Entity } from '../entities/encounters'
import { distance, type Navigation, type Point } from '../ai/navigation'

// Continuous cross sections in local metres. Each row carries its own centre,
// radius, fabric folds and wound normal. Forward in the rig is negative Z.
type Ring = [number, number, number, number, number]
type Section = [number, number, number, number]
export const visitorStride = 1.12
export const seatedFoot = (s: number) => -0.351 + s * 0.021
const tau = Math.PI * 2
// Shared by the procedural rig and its four independent contact patches.
export function pad(e: Entity, s: number, end: number) {
  const phase = (e.stride / e.form.z / 0.73 + (s === end ? 0.5 : 0) + (end > 0 ? 0.093 : 0)) % 1
  const f = Math.max(0, (phase - 0.58) / 0.42)
  const z = end * 0.248 + 0.73 * (phase - 0.29 - f * f * (3 - 2 * f))
  const lift = Math.sin(f * Math.PI)
  const x = s * (end === 1 ? 0.212 : 0.343)
  return { x, z, lift }
}
// Largest pose includes the full thorax, face, hands and both sets of toes.
const budget = 14336
export class Body {
  private geo = new T.BufferGeometry()
  private mesh: T.Mesh
  private translucent?: T.MeshBasicNodeMaterial
  private pos = new T.BufferAttribute(new Float32Array(budget * 3), 3)
  private normal = new T.BufferAttribute(new Float32Array(budget * 3), 3)
  private dye = new T.BufferAttribute(new Float32Array(budget * 4), 4)
  private surface = new T.BufferAttribute(new Float32Array(budget * 3), 3)
  private index = new T.BufferAttribute(new Uint16Array(budget * 6), 1)
  private cursor = 0
  private count = 0
  private segments = 12
  private gain = 0.1
  private lightAngle = 0
  private layer = 0
  private variant: Variant = 'Original'
  private t = 0
  private axis = new T.Vector3()
  private u = new T.Vector3()
  private v = new T.Vector3()
  constructor(
    private entity: Entity,
    parent: T.Group,
    material: T.MeshBasicNodeMaterial,
  ) {
    this.geo.setAttribute('position', this.pos)
    this.geo.setAttribute('normal', this.normal)
    this.geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(budget * 2), 2))
    this.geo.setAttribute('dye', this.dye)
    this.geo.setAttribute('surface', this.surface)
    this.geo.setIndex(this.index)
    this.geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.55)
    this.mesh = new T.Mesh(this.geo, material)
    parent.add(this.mesh)
  }
  sighting(
    e: Appearance,
    rig: Rig,
    nav: Navigation,
    motion: boolean,
    t: number,
    glitch: number,
    artifacts: number,
    camera?: Joint,
  ) {
    this.entity = e
    const k = e.species
    const small = k === 'under'
    const corner = k === 'peeker' || k === 'gripper'
    const torn = artifacts > 0 && (k === 'static' || k === 'skipper')
    const cloth =
      k === 'static'
        ? 0x394452
        : motion
          ? 0x272035
          : k === 'stretch'
            ? 0x312920
            : k === 'skipper'
              ? 0x483e38
              : 0x211f1c
    const skin = corner
      ? k === 'gripper'
        ? 0x9e855f
        : 0x716050
      : motion
        ? 0x997154
        : small
          ? 0x231c15
          : k === 'static'
            ? 0x556069
            : k === 'skipper'
              ? 0x706654
              : 0x967f68
    const light = nav.light(e)
    this.gain = 0.2 + Math.min(0.86, light * 1.24)
    this.layer = layerTag(nav.space.level, nav.space.storey) * 32
    this.lightAngle = -e.yaw
    this.cursor = this.count = 0
    this.segments = motion ? 10 : 16
    this.mesh.position.set(e.x, e.site.y, e.z)
    this.mesh.rotation.set(0, e.yaw, 0)
    this.mesh.scale.setScalar(e.scale)
    this.mesh.frustumCulled = true
    this.geo.boundingSphere!.center.set(0, rig.chest ? 1.2 : 0, 0)
    this.geo.boundingSphere!.radius = 2.15
    if (motion && !this.geo.hasAttribute('pigment')) this.geo.setAttribute('pigment', this.dye)
    if (k === 'spindle' || k === 'heavy') {
      this.monster(rig, k === 'heavy', motion, k === 'spindle' ? e.stride / e.scale : t)
      if (k === 'spindle')
        this.mesh.position.y = (e.roof ?? e.site.y + 2.79 * e.scale) - 2.79 * e.scale
      for (let i = 0; i < this.cursor; i++) {
        const y = this.pos.getY(i)
        if (y < 0 || (k === 'spindle' && y > 2.79)) this.pos.setY(i, y < 0 ? 0 : 2.79)
        if (motion)
          this.dye.setXYZ(
            i,
            this.dye.getX(i) * 0.58,
            this.dye.getY(i) * 0.48,
            this.dye.getZ(i) * 0.57,
          )
      }
      this.upload()
      return
    }
    for (const { a, b, r, end, role } of rig.bones) {
      if ((rig.digits || rig.smallDigits) && role === 'finger') continue
      const shrouded = corner && (a === rig.root || b === rig.face || b.z > 0.145)
      const finger = role === 'finger',
        color = shrouded ? 0x39332c : role === 'foot' ? 0x171512 : role === 'cloth' ? cloth : skin
      const mid = (u: number, w: number): Section => [
        a.x + (b.x - a.x) * u,
        a.y + (b.y - a.y) * u,
        a.z + (b.z - a.z) * u,
        w,
      ]
      const draped = role === 'cloth' && rig.chest && a !== rig.root && a !== rig.chest
      if (draped) {
        // A torn sleeve or trouser leg tapers in from a broad joint.
        const fold = k === 'leaning' ? 1.28 : k === 'stretch' ? 0.96 : k === 'skipper' ? 1.44 : 1.19
        this.cord(
          color,
          [
            mid(-0.018, r * 0.84),
            mid(0.03, r * 1.13),
            mid(0.102, r * fold),
            mid(0.182, r * fold * 0.91),
            mid(0.284, r * fold * 1.09),
            mid(0.48, (r + end) * 0.53 * fold),
            mid(0.63, end * 1.36),
            mid(0.81, end * 0.96),
            mid(0.849, end * 1.16),
            mid(0.93, end * 1.24),
            mid(1.02, end * 0.77),
          ],
          M.Fabric,
          12,
        )
        continue
      }
      this.cord(
        color,
        [
          mid(-0.03, r * 0.85),
          mid(0.04, r),
          mid(0.32, (r * 0.75 + end * 0.25) * 1.06),
          mid(0.78, end * 0.91),
          mid(0.96, end),
          mid(1.03, end * 0.75),
        ],
        M.Fabric,
        finger ? 7 : 11,
      )
      this.bulb(color, b.x, b.y, b.z, end, end, end)
    }
    if (corner) {
      // A hooded shoulder and a narrow hanging coat continue the neck or
      // upper arm into the blind side of the partition.
      const { x, y, z } = rig.root
      const hem = ((e.site.base ?? 0) - e.site.y) / e.scale
      this.skin(
        cloth,
        [
          [-0.12, hem + 0.006, 0.56, 0.098, 0.083],
          [-0.124, hem + 0.053, 0.561, 0.116, 0.098],
          [-0.109, hem + 0.101, 0.555, 0.096, 0.071],
          [-0.115, hem + (y - hem) * 0.43, 0.547, 0.093, 0.075],
          [-0.136, hem + (y - hem) * 0.56, 0.524, 0.119, 0.091],
          [-0.168, hem + (y - hem) * 0.69, 0.499, 0.129, 0.093],
          [-0.215, hem + (y - hem) * 0.82, z, 0.154, 0.111],
          [x - 0.032, hem + (y - hem) * 0.9, z - 0.027, 0.179, 0.126],
          [x - 0.048, y - 0.039, z - 0.053, 0.205, 0.133],
          [x - 0.052, y + 0.004, z - 0.068, 0.196, 0.139],
          [x - 0.044, y + 0.043, z - 0.079, 0.177, 0.129],
          [x - 0.031, y + 0.077, z - 0.102, 0.149, 0.108],
          [x - 0.004, y + 0.108, z - 0.128, 0.095, 0.081],
          [x + 0.002, y + 0.124, z - 0.134, 0.031, 0.035],
        ],
        0.076,
        M.Fabric,
        'cowl',
      )
      if (rig.digits) this.clutch(rig.digits, false)
      this.cornerShoulders(rig, t)
      // Off-centre shoulder under the cloth and a wrinkled, receding collar.
      for (let i = 0; i < 7; i++) {
        const a = i * 0.39 + 0.42
        const u = Math.cos(a),
          v = Math.sin(a)
        this.cord(
          0x39332b,
          [
            [x + 0.054 * u, y + 0.045, z - 0.049 * v, 0.016],
            [x + 0.129 * u, y - 0.046, z - 0.116 * v, 0.019],
            [x + 0.158 * u, y - 0.146, z - 0.115 * v, 0.012],
            [x + 0.113 * u, y - 0.283, z - 0.087 * v, 0.005],
          ],
          M.Fabric,
          6,
        )
      }
    }
    if (rig.chest) {
      const { x, y, z } = rig.chest
      this.skin(
        cloth,
        [
          [rig.root.x, rig.root.y - 0.1, 0, 0.045, 0.044],
          [rig.root.x, rig.root.y, 0, 0.141, 0.085],
          [rig.root.x, rig.root.y + 0.13, 0, 0.112, 0.076],
          [(x + rig.root.x) / 2, y - 0.39, 0, 0.106, 0.067],
          [x, y - 0.245, z, 0.143, 0.091],
          [x, y - 0.135, z, 0.172, 0.103],
          [x, y - 0.058, z, 0.178, 0.107],
          [x, y + 0.007, z, 0.168, 0.088],
          [x, y + 0.058, z, 0.084, 0.073],
          [x, y + 0.09, z, 0.055, 0.05],
        ],
        0.033,
        M.Fabric,
        'chest',
      )
      this.walkerDetails(e, rig.chest, rig.root, t)
      if (k === 'skipper' || motion)
        for (let i = 0; i < 13; i++)
          this.bulb(
            0x8f7956,
            x + 0.012 * Math.sin(i),
            y - 0.033 * i,
            z - 0.103 + 0.002 * i,
            0.009,
            0.005,
            0.007,
          )
    }
    if (rig.smallDigits) this.clutch(rig.smallDigits, true)
    if (rig.face && (corner || small)) this.cornerMask(e, rig.face, t, camera)
    else if (rig.face) {
      const { x, y, z } = rig.face
      const h = k === 'stretch' ? 0.192 : 0.165
      const mask = k === 'leaning' || k === 'skipper' || k === 'stretch' ? k : 'static'
      this.visage(
        mask,
        rig.face,
        k === 'stretch' ? 0.103 : 0.119,
        h,
        0.122,
        t,
        k === 'leaning' ? 0.28 : k === 'static' ? -0.18 : 0.03,
      )
      if (k === 'leaning' || k === 'static' || k === 'skipper') {
        const c = rig.chest!
        for (const side of [-1, 1]) {
          this.cord(k === 'leaning' ? 0x433b31 : cloth, [
            [c.x + side * 0.18, c.y - 0.056, c.z, 0.043],
            [c.x + side * 0.124, c.y + 0.091, c.z + 0.034, 0.035],
            [x + side * 0.067, y - 0.152, z + 0.031, 0.021],
            [x + side * 0.056, y - 0.074, z, 0.009],
          ])
        }
      }
      if (k === 'stretch') {
        // The taut seam continues down the throat and sternum.
        const c = rig.chest!
        for (const side of [-1, 1])
          this.cord(0x756252, [
            [x + side * 0.062, y - 0.113, z - 0.072, 0.013],
            [x + side * 0.038, y - 0.225, z - 0.052, 0.008],
            [c.x + side * 0.07, c.y - 0.045, c.z - 0.091, 0.014],
            [c.x + side * 0.031, c.y - 0.21, c.z - 0.093, 0.006],
          ])
      }
      if (k === 'stretch')
        this.cord(0x342b28, [
          [x - 0.078, y, z - 0.097, 0.009],
          [x, y - 0.011, z - 0.122, 0.012],
          [x + 0.078, y, z - 0.097, 0.009],
        ])
    }
    if (rig.chest) {
      const forward =
        k === 'stretch' ? 0.105 : k === 'leaning' ? 0.187 : k === 'skipper' ? 0.28 : 0.081
      const twist = k === 'skipper' ? -0.23 : k === 'static' ? 0.12 : 0
      this.stoop(0, rig.root.y, forward, twist)
    }
    if (torn || motion) {
      const frame = Math.floor(t * 8)
      for (let i = 0; i < this.cursor; i++) {
        const y = this.pos.getY(i)
        const band = Math.floor(y * 19)
        const noise = Math.sin(17.14 * band + frame * 13.3 + (e.seed % 257))
        const jitter = Math.sin(i * 71 + frame * 4)
        if (torn) {
          const amount = (k === 'static' ? 0.084 : 0.006) * artifacts + glitch * 0.055
          this.pos.setX(i, this.pos.getX(i) + amount * (noise ** 7 + jitter * 0.12))
        }
        const l = motion ? 0.25 + 0.04 * Math.sin(y * 84) : 1
        const dye = l * (torn ? 0.78 + artifacts * (0.26 * noise + 0.18 * jitter) : 1)
        this.dye.setXYZ(i, this.dye.getX(i) * dye, this.dye.getY(i) * dye, this.dye.getZ(i) * dye)
      }
    }
    // Compress the skin where it bears on the floor or the corner. The
    // collision planes are expressed in the same local frame as the IK pins.
    const floor = corner ? ((e.site.base ?? 0) - e.site.y) / e.scale : 0
    for (let i = 0; i < this.cursor; i++) {
      const x = this.pos.getX(i),
        z = this.pos.getZ(i)
      if (corner) {
        // Pick the nearer wall plane when skin crosses the edge. Pushing
        // a nail on the front face to X=0 would stretch it to the corner.
        if (z >= 0 && x <= z && x > -0.0016) this.pos.setX(i, 0)
        else if (x >= 0 && z > -0.0016) this.pos.setZ(i, 0)
      }
      if (this.pos.getY(i) < floor + 0.001) this.pos.setY(i, floor)
    }
    this.upload()
  }
  private monster(rig: Rig, heavy: boolean, motion: boolean, t: number) {
    const build = heavy ? heavyBuild(this.entity) : undefined
    const hunched = build === 'Hunched',
      grinning = build === 'Grinning'
    const color = heavy ? (motion ? 0xe07832 : 0x784834) : 0x0c0a0c
    const shade = heavy ? 0x512a20 : 0x080709
    const c = rig.chest!,
      p = rig.root,
      h = rig.face!
    this.segments = 12
    for (let bone = 0; bone < rig.bones.length; bone++) {
      const { a, b, r, end, role } = rig.bones[bone]
      if (heavy && b === c) continue
      const finger = role === 'finger',
        foot = role === 'foot'
      const section = (f: number, w: number): Section => [
        a.x + (b.x - a.x) * f,
        a.y + (b.y - a.y) * f,
        a.z + (b.z - a.z) * f,
        w,
      ]
      // Sweep one skin from the shoulder to the wrist or from hip to heel.
      // Both IK links share a section at the moving elbow or knee.
      const next = rig.bones[bone + 1]
      if (heavy && next?.a === b && (a === p || a === c) && Math.abs(b.x - a.x) > 0.12) {
        const arm = a === c
        const far = rig.bones[bone + 2]
        const span = (u: Joint, v: Joint, f: number, radius: number): Section => [
          u.x + (v.x - u.x) * f,
          u.y + (v.y - u.y) * f,
          u.z + (v.z - u.z) * f,
          radius,
        ]
        const ring = (f: number, radius: number) => span(b, next.b, f, radius)
        const lower = (f: number, radius: number) => span(next.b, far.b, f, radius)
        const from = this.cursor
        const contour: Section[] = [
          section(0.39, 0.081),
          section(0.57, arm ? 0.135 : 0.156),
          section(0.81, arm ? 0.165 : 0.18),
          ring(0.14, arm ? 0.184 : 0.186),
          ring(0.29, arm ? 0.154 : 0.173),
          ring(0.5, arm ? 0.16 : 0.164),
          ring(0.73, arm ? 0.138 : 0.144),
          ring(0.9, arm ? 0.113 : 0.124),
          ring(1, arm ? 0.119 : 0.128),
          lower(0.12, arm ? 0.134 : 0.12),
          lower(0.3, arm ? 0.136 : 0.128),
          lower(0.54, arm ? 0.113 : 0.112),
          lower(0.79, arm ? 0.089 : 0.086),
          lower(1, arm ? 0.077 : 0.078),
          lower(1.07, 0.061),
        ]
        // Carry the forearm skin over the wrist, flaring into the knuckles.
        if (arm) {
          const palm = rig.bones[bone + 3].b
          contour.pop()
          contour.push(
            span(far.b, palm, 0.26, 0.071),
            span(far.b, palm, 0.62, 0.082),
            span(far.b, palm, 0.96, 0.097),
            span(far.b, palm, 1.27, 0.084),
            span(far.b, palm, 1.51, 0.044),
          )
        }
        // Add a smooth intermediate cross-section on each side of the elbow/knee.
        const path: Section[] = []
        for (let q = 0; q < contour.length - 1; q++) {
          const l = contour[Math.max(0, q - 1)],
            a = contour[q],
            b = contour[q + 1],
            r = contour[Math.min(q + 2, contour.length - 1)]
          path.push(a, a.map((v, j) => (9 * (v + b[j]) - l[j] - r[j]) / 16) as Section)
        }
        path.push(contour[contour.length - 1])
        this.cord(color, path, M.Fabric, 18)
        for (let j = from; j < this.cursor; j++) {
          const i = (j - from) % 18,
            row = Math.floor((j - from) / 18) * 0.5
          // Paired heads of the deltoid and the flexor ridge taper toward
          // the joints. Keep the middle of each joint on its original IK path.
          const angle = (i * tau) / 18
          const relief =
            row <= 5
              ? 0.012 * Math.sin(row * 0.56) * Math.cos(angle * 3 - 0.31 * row)
              : row >= 9 && row < 13
                ? 0.008 * Math.cos(angle * 3 + 0.4 * row) * Math.sin((row - 8) * 0.63)
                : 0.002
          // Narrow the palm from back to front, retaining the knuckle spread.
          const palm = arm ? T.MathUtils.smoothstep(row, 13, 15) : 0
          const contourScale = arm && row < 6 && build === 'Brute' ? 1.052 : 1
          const center = path[Math.round(row * 2)]
          this.pos.setXYZ(
            j,
            center[0] +
              (this.pos.getX(j) - center[0]) * contourScale * (1 - 0.26 * palm) +
              relief * this.normal.getX(j),
            this.pos.getY(j) + relief * this.normal.getY(j),
            this.pos.getZ(j) + relief * this.normal.getZ(j),
          )
          const tone = (row === 7 ? 0.81 : 1) * (0.94 + 0.11 * Math.sin(i * 2.35 + row * 0.29))
          this.dye.setXYZ(
            j,
            this.dye.getX(j) * tone,
            this.dye.getY(j) * tone,
            this.dye.getZ(j) * tone,
          )
        }
        this.sculptNormals(from, 18)
        bone += arm ? 3 : 2
        continue
      }
      this.cord(
        foot && heavy ? shade : color,
        [
          section(-0.04, r * 0.75),
          section(0.09, r),
          section(0.34, (r + end) * (heavy ? 0.609 : 0.396)),
          section(0.68, (r + end) * 0.47),
          section(0.91, end),
          section(1.04, end * 0.71),
        ],
        M.Fabric,
        finger ? 6 : 11,
      )
      if (heavy && finger && next?.a !== b) {
        const dx = b.x - c.x
        const side = Math.sign(dx)
        // Curl each claw around its own terminal phalanx.
        const length = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
        const curl = 0.017 + 0.008 * Math.sin(dx * 57)
        const tip = section(1 + 0.014 / length, 0.012)
        const end = section(1 + 0.028 / length, 0.001)
        tip[0] -= side * 0.009
        tip[2] += 0.014
        end[0] -= side * curl
        end[2] += curl
        this.cord(0x473225, [section(0.71, 0.017), section(1, 0.018), tip, end], M.Plastic, 6)
      }
      if (!heavy && !finger && Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 0.36) {
        // Lopsided strands double back onto each joint. Their slack hangs
        // below the bone and the narrow free ends lag the gait.
        const seed = (this.entity.seed % 97) + this.cursor
        for (let strand = 0; strand < 2; strand++) {
          const path: Section[] = []
          for (let i = 0; i <= 12; i++) {
            const f = i / 12,
              ease = Math.sin(Math.PI * f)
            const node = section(
              f,
              (strand ? 0.007 : 0.012) * (1 + 0.39 * Math.sin(i * 2.3 + seed)),
            )
            const phase = seed + f * (strand ? 12 : 7) + strand * 2
            const slack = ease * (strand ? 0.044 : 0.072) * (0.74 + 0.3 * Math.sin(seed * 0.76))
            node[0] += slack * (Math.sin(phase) + 0.28 * Math.sin(phase * 3))
            node[1] += slack * (0.66 * Math.cos(phase) - 0.64)
            node[2] += slack * (Math.cos(phase) + 0.21 * Math.sin(t * 1.9 + strand))
            path.push(node)
          }
          this.cord(strand ? 0x221e1a : 0x0a090b, path, M.Fabric, 5)
        }
      }
      if (!finger && b !== h && !foot)
        this.bulb(color, b.x, b.y, b.z, end * 1.04, end * 1.12, end * 1.05)
    }
    if (heavy) {
      for (const foot of rig.feet) {
        this.bulb(0x6c3a29, foot.x, foot.y + 0.018, foot.z + 0.081, 0.113, 0.083, 0.173)
        for (let j = -2; j <= 2; j++)
          this.bulb(
            0x633528,
            foot.x + j * 0.037,
            foot.y - 0.007,
            foot.z - 0.065 + 0.008 * j * j,
            0.024,
            0.042,
            0.066,
          )
      }
      this.trunk(p, c, t, hunched ? 0.88 : grinning ? 0.93 : 1.035)
      const start = this.cursor
      this.visage(
        'heavy',
        joint(
          h.x - (hunched ? 0.046 : 0.018),
          h.y - (hunched ? 0.133 : grinning ? 0.046 : 0.083),
          h.z - (hunched ? 0.023 : 0.097),
        ),
        grinning ? 0.144 : 0.132,
        grinning ? 0.187 : 0.177,
        0.168,
        t,
        (grinning ? -0.259 : -0.031) +
          0.06 * Math.sin(this.entity.seed * 3) +
          0.032 * Math.sin(t * 1.38),
        0,
        hunched ? -0.12 + 0.116 * Math.sin(t * 0.78) : -0.11,
        motion ? 1.24 : 0.88,
      )
      for (let i = 0; i < start; i++) {
        const x = this.pos.getX(i),
          y = this.pos.getY(i),
          z = this.pos.getZ(i)
        const stain =
          (hunched ? 0.761 : grinning ? 0.891 : 0.93) +
          0.061 * Math.sin(x * 71 + y * 18) * Math.sin(z * 87 + y * 23) +
          0.033 * Math.cos(i * 7.3 + this.entity.seed) +
          0.097 * Math.sin(y * 21 + x * 8) * Math.sin(z * 19 + x * 27)
        this.dye.setXYZ(
          i,
          this.dye.getX(i) * stain,
          this.dye.getY(i) * stain,
          this.dye.getZ(i) * stain * (hunched ? 1.23 : grinning ? 1.15 : 1),
        )
      }
    } else {
      // A hollow, offset nest of loops around the neck, trailing down
      // one side. Leave gaps between the strands for light to pass through.
      this.visage('spindle', h, 0.11, 0.148, 0.121, t, 0.19 * Math.sin(t * 1.7))
      const seed = this.entity.seed % 137
      const side = seed % 2 ? 1 : -1
      for (let k = 0; k < 4; k++) {
        const path: Section[] = []
        const lean = Math.sin(k * 7.1 + seed)
        for (let i = 0; i <= 16; i++) {
          const f = i / 16,
            wave = Math.sin(f * Math.PI)
          const angle = f * (5.5 + 0.9 * lean) + k * 2.5 + seed
          const x = side * (0.063 + lean * 0.079) + (0.126 + 0.009 * k) * Math.sin(angle)
          const z = 0.134 * Math.cos(angle) + 0.023 * Math.sin(angle * 3)
          path.push([
            h.x * f + c.x * (1 - f) + x * wave,
            c.y -
              0.18 +
              f * (h.y - c.y + 0.18) +
              wave * (0.12 + 0.21 * Math.sin(angle + 0.8 * lean)),
            c.z * (1 - f) + h.z * f + z * wave,
            0.009 + 0.006 * Math.cos(angle * 2 + k),
          ])
        }
        this.cord(k % 4 ? 0x090808 : 0x2b241b, path, M.Fabric, 5)
      }
      for (let k = 0; k < 2; k++) {
        const path: Section[] = []
        const phase = k * 27 + seed
        const sag = 0.23 + 0.54 * (0.5 + 0.5 * Math.sin(phase))
        for (let i = 0; i <= 13; i++) {
          const f = i / 13
          path.push([
            c.x + side * (f * (0.38 + 0.075 * Math.sin(phase)) + 0.054 * Math.sin(f * 11 + phase)),
            c.y - 0.05 - sag * f + 0.024 * Math.cos(13 * f + phase),
            c.z - 0.034 - 0.097 * Math.sin(f * 6 + phase) + f * f * 0.048 * Math.sin(2 * t + phase),
            0.012 * (1 - f) + 0.001,
          ])
        }
        path[0] = [c.x, c.y, c.z, 0.019]
        this.cord(0x110d0b, path, M.Fabric, 5)
      }
    }
  }
  private walkerDetails(e: Appearance, chest: Joint, hip: Joint, t: number) {
    const { x, y, z } = chest
    if (e.species === 'leaning') {
      // A narrow coat follows the hips. The blank head stays exposed.
      const shift = 0.021 * Math.sin(t * 1.2)
      this.skin(
        0x24221d,
        [
          [hip.x + shift, hip.y - 0.43, 0.047, 0.181, 0.127],
          [hip.x + shift, hip.y - 0.402, 0.038, 0.189, 0.131],
          [hip.x, hip.y - 0.155, 0, 0.161, 0.114],
          [hip.x, hip.y + 0.12, 0, 0.134, 0.093],
          [(x + hip.x) * 0.5, y - 0.33, 0, 0.124, 0.092],
          [x, y - 0.17, 0, 0.188, 0.118],
          [x, y - 0.088, 0, 0.227, 0.123],
          [x, y - 0.024, 0, 0.208, 0.112],
          [x, y + 0.04, 0, 0.129, 0.086],
          [x, y + 0.109, 0, 0.079, 0.074],
        ],
        0.062,
        M.Fabric,
        'cowl',
      )
      for (const dir of [-1, 1]) {
        this.cord(0x39342c, [
          [x + dir * 0.081, y + 0.08, -0.025, 0.013],
          [x + dir * 0.1, y - 0.08, -0.105, 0.021],
          [hip.x + dir * 0.018, hip.y + 0.15, -0.097, 0.014],
          [hip.x + dir * 0.072 + shift, hip.y - 0.421, -0.079, 0.011],
        ])
      }
    } else if (e.species === 'stretch') {
      // Concentric arcs pulled taut around a pinched waist.
      for (let i = 0; i < 8; i++) {
        const w = 0.185 - 0.008 * i,
          h = y - 0.041 - 0.044 * i
        for (const dir of [-1, 1])
          this.cord(
            0x635749,
            [
              [x + dir * w * 0.67, h + 0.015, z + 0.057, 0.013],
              [x + dir * w, h - 0.026, z, 0.017],
              [x + dir * w * 0.76, h - 0.054, z - 0.074, 0.012],
              [x + dir * 0.017, h - 0.013, z - 0.111 + 0.003 * i, 0.008],
            ],
            M.Fabric,
            7,
          )
      }
    } else {
      // Staggered panels make separate silhouettes even with glitches off.
      const skipper = e.species === 'skipper'
      for (let i = 0; i < 7; i++) {
        const side = i % 2 ? 1 : -1,
          h = y - 0.1 * i
        const w = (skipper ? 0.198 : 0.157) - i * 0.01
        this.skin(
          skipper ? (i % 2 ? 0x38342c : 0x645741) : 0x232b36,
          [
            [x + 0.023 * side, h - 0.102, 0, w * 0.87, 0.112],
            [x + 0.03 * side, h - 0.088, 0, w, 0.116],
            [x, h - 0.036, 0, w * 0.96, 0.111],
            [x, h + 0.01, 0, w * 0.82, 0.105],
          ],
          0.044,
          M.Fabric,
          'cowl',
        )
      }
    }
  }

  private cornerShoulders(rig: Rig, t: number) {
    const { x, y, z } = rig.root
    if (rig.face) {
      const head = rig.face
      // A twisted neck rises out of the hunched shoulder behind the cheek.
      for (let i = 0; i < 8; i++) {
        const q = i / 7
        this.cord(
          i % 2 ? 0x443b30 : 0x635342,
          [
            [x - 0.026 - q * 0.145, y - 0.042, z - 0.105, 0.017],
            [x - 0.046 - q * 0.102, y + 0.065, z - 0.139, 0.022],
            [head.x - 0.014 - q * 0.096, head.y - 0.102, head.z + 0.162, 0.018],
            [head.x - 0.023 - q * 0.048, head.y - 0.068, head.z + 0.077, 0.012],
          ],
          M.Fabric,
          7,
        )
      }
    }
    // Loose, unequal folds break up the outer contour of the coat.
    for (let i = 0; i < 8; i++) {
      const offset = Math.sin(i * 3.7)
      const u = 0.036 * i
      this.cord(
        i % 2 ? 0x29231f : 0x3e352b,
        [
          [x - 0.08 - 0.25 * u, y + 0.04, z - 0.106, 0.024],
          [x - 0.123 - 0.31 * u, y - 0.034, z - 0.111 + u * 0.5, 0.03],
          [x - 0.117 - 0.24 * u, y - 0.156, z - 0.044 + u * 0.25, 0.026],
          [x - 0.097 - 0.15 * u, y - 0.25, z + 0.008 + u * 0.18, 0.017],
          [
            x - 0.034 - 0.11 * u + 0.016 * Math.sin(t + i),
            y - 0.391 + 0.087 * offset,
            z + 0.012,
            0.006,
          ],
        ],
        M.Fabric,
        6,
      )
    }
  }

  private castIndices(cast: Cast) {
    for (let i = 0; i < cast.indices.length; i++)
      this.index.setX(this.count++, this.cursor + cast.indices[i])
  }

  private patina(cast: Cast, i: number, normal: T.Vector3, pigment: number) {
    const id = this.cursor++
    const layer = Math.round(255 * cast.finish.getX(i))
    const { x, y, z } = normal
    this.normal.setXYZ(id, x, y, z)
    const l =
      0.57 + 0.35 * (x * Math.sin(this.lightAngle) + z * Math.cos(this.lightAngle)) + 0.27 * y
    this.surface.setXYZ(
      id,
      (layer ? M.Plastic : M.Fabric) + this.layer,
      0.031 + this.gain * Math.max(layer === 3 ? 0.82 : 0.12, l),
      0,
    )
    this.dye.setXYZW(
      id,
      cast.paint.getX(i) * pigment,
      cast.paint.getY(i) * pigment,
      cast.paint.getZ(i) * pigment,
      0,
    )
  }

  private clutch(digits: Joint[][], low: boolean) {
    if (!low) {
      const palm = casts.palm
      this.castIndices(palm)
      for (let i = 0; i < palm.p.count; i++) {
        this.pos.setXYZ(this.cursor, palm.p.getX(i), palm.p.getY(i), palm.p.getZ(i))
        this.patina(palm, i, this.axis.fromBufferAttribute(palm.n, i), 1)
      }
    }
    const cast = casts.digit
    for (const [k, chain] of digits.entries()) {
      this.castIndices(cast)
      const end = chain.length - 1
      const frames = bendDigit(chain, low)
      const tone = (low ? 0.52 : 0.91) * (0.96 + 0.11 * Math.cos(this.entity.seed + k * 7.2))
      for (let i = 0; i < cast.p.count; i++) {
        // The shorter crawling hands compress the proximal two links into one.
        const bind = cast.p.getX(i) * 10
        const u = low ? (bind < 2 ? bind * 0.5 : bind - 1) : bind
        const j = Math.min(end - 1, Math.floor(u)),
          f = u - j
        const a = chain[j],
          b = chain[j + 1]
        const root = frames[j],
          tip = frames[j + 1]
        const width = this.u.lerpVectors(root.width, tip.width, f).normalize()
        const depth = this.v.lerpVectors(root.depth, tip.depth, f).normalize()
        const scale = low ? 0.46 : k === 0 ? 1.16 : k === 4 ? 0.86 : 1.07
        const y = cast.p.getY(i) * scale
        const z =
          cast.p.getZ(i) *
          T.MathUtils.lerp(scale, low ? b.y / 0.012 : 1, T.MathUtils.clamp(u - end + 1, 0, 1))
        // Ease the dorsal arc between knuckles but meet the flat pad
        // tangentially. Extrapolate the horn along the wall past its pin.
        const travel = Math.min(1, f)
        const t = j === end - 1 ? travel * (1 + travel - travel * travel) : travel
        const bow = low || j === 0 ? 0 : 0.008 * Math.sin(Math.PI * travel)
        const lift = low ? z : z - bow
        this.pos.setXYZ(
          this.cursor,
          a.x + f * (b.x - a.x) + y * width.x + lift * depth.x,
          a.y + (low ? t : f) * (b.y - a.y) + y * width.y + lift * depth.y,
          a.z + (low ? f : t) * (b.z - a.z) + y * width.z + lift * depth.z,
        )
        const normal = this.axis
          .lerpVectors(root.axis, tip.axis, f)
          .multiplyScalar(cast.n.getX(i))
          .addScaledVector(width, cast.n.getY(i))
          .addScaledVector(depth, cast.n.getZ(i))
          .normalize()
        this.patina(cast, i, normal, tone)
      }
    }
  }

  private cornerMask(e: Appearance, center: Joint, t: number, camera?: Joint) {
    const gripper = e.species === 'gripper',
      low = e.species === 'under'
    const cast = gripper ? casts.gripper : low ? casts.under : casts.peeker
    const dx = (camera?.x ?? 0) - e.x,
      dz = (camera?.z ?? 0) - e.z
    const localX = dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw) - center.x * e.scale
    const localZ = dz * Math.cos(e.yaw) + dx * Math.sin(e.yaw) - center.z * e.scale
    const bearing = camera ? Math.atan2(localX, -localZ) : 0.5
    const incline = camera
      ? Math.atan2(camera.y - e.site.y - center.y * e.scale, Math.hypot(localX, localZ))
      : 0
    const phase = e.seed % 157
    const yaw = low
      ? T.MathUtils.clamp(bearing * 0.33, -0.28, 0.28)
      : T.MathUtils.clamp(bearing * 0.63 + 0.16, 0.34, 0.93)
    const tilt = low
      ? 0.037 * Math.sin(t * 3 + phase)
      : gripper
        ? 0.61 + 0.04 * Math.sin(t * 1.8)
        : 0.27 + 0.18 * e.reveal + 0.05 * Math.sin(t * 2.2)
    const pitch = low
      ? T.MathUtils.clamp(incline * 0.72, 0, 0.45)
      : T.MathUtils.clamp(incline * 0.45, -0.21, 0.23)
    // A small eye correction precedes the head settling. The motion uses
    // the same stepped clock as the rest of the rig in Motion.
    const fixation = Math.max(0, Math.sin(3.47 * t + phase)) ** 36
    const breath = 0.5 + 0.5 * Math.sin(t * 2.9 + phase)
    const open = T.MathUtils.smoothstep(e.reveal, 0.31, 0.95)
    const jawShift = 0.006 * Math.sin(phase)
    const pull = gripper ? 0.011 * (breath - 0.5) : 0
    const gape = low ? 0.004 * open : 0.006 * breath + 0.009 * open - 0.004
    const look = T.MathUtils.clamp(bearing - yaw + 0.091 * fixation, -0.53, 0.53),
      rise = T.MathUtils.clamp(incline - pitch, -0.38, 0.38)
    const c = Math.cos(tilt),
      s = Math.sin(tilt)
    const pose = new T.Quaternion().setFromEuler(new T.Euler(pitch, -yaw, tilt, 'YXZ'))
    const lens = new T.Quaternion().setFromEuler(
      new T.Euler(rise * c - look * s, -look * c - rise * s, 0, 'YXZ'),
    )
    const bone = this.axis,
      normal = this.v
    this.castIndices(cast)
    for (let i = 0; i < cast.p.count; i++) {
      bone.fromBufferAttribute(cast.p, i)
      normal.fromBufferAttribute(cast.n, i)
      const layer = Math.round(255 * cast.finish.getX(i))
      if (layer >= 2) {
        const orbit = this.u.set(
          low ? Math.sign(bone.x) * 0.052 : -0.064,
          low ? 0.013 : 0.041,
          low ? -0.076 : -0.106,
        )
        bone.sub(orbit).applyQuaternion(lens).add(orbit)
        normal.applyQuaternion(lens)
      }
      // The palate and teeth breathe with the jaw. Seed variation falls
      // away at the orbits to keep the eyelid seam closed.
      const jaw = T.MathUtils.clamp(-bone.y * (low ? 18 : 6), 0, 1)
      if (gripper) {
        // Draw the pleats apart as the fingers tighten. Keep the edge
        // of the mask fixed so it stays attached at the neck.
        const u = bone.x * 31
        bone.x += pull * u * Math.max(0, 1 - u * u * 0.14) * jaw
      }
      bone.x += jawShift * jaw
      bone.y -= jaw * gape
      bone.z -= jaw * breath * 0.006
      const pigment = layer
        ? 1
        : (low ? 0.74 : gripper ? 1.06 : 0.96) + 0.09 * Math.sin(phase + bone.y * 77 + bone.x * 31)
      bone.applyQuaternion(pose).add(center)
      this.pos.setXYZ(this.cursor, bone.x, bone.y, bone.z)
      this.patina(cast, i, normal.applyQuaternion(pose), pigment)
    }
    if (!gripper && !low) {
      const first = this.cursor
      // Sparse strands grow from inside the crown and fall away from the wall.
      for (let i = 0; i < 16; i++) {
        const q = Math.sin(e.seed + 17 * i),
          v = Math.cos(i * 8.19)
        const drift = 0.01 * Math.sin(t * 2 + i)
        const z = 0.028 + 0.072 * v
        this.cord(
          i % 3 ? 0x201912 : 0x382b21,
          [
            [-0.046 + 0.028 * q, 0.164, z * 0.55, 0.0039],
            [-0.121 + 0.024 * q, 0.152, z, 0.0034],
            [-0.174 + 0.015 * q, 0.082, z + 0.008 * q, 0.0028],
            [-0.185 + 0.013 * q, -0.026, z + 0.018 * v, 0.0024],
            [-0.226 + 0.026 * q + drift, -0.102 + 0.045 * v, z + 0.015 * q, 0.0018],
            [-0.276 + 0.025 * q + drift, -0.222 + 0.073 * v, z + 0.018 * v, 0.0006],
          ],
          M.Fabric,
          5,
        )
      }

      for (let i = first; i < this.cursor; i++) {
        bone.fromBufferAttribute(this.pos, i).applyQuaternion(pose).add(center)
        this.pos.setXYZ(i, bone.x, bone.y, bone.z)
        normal.fromBufferAttribute(this.normal, i).applyQuaternion(pose)
        this.normal.setXYZ(i, normal.x, normal.y, normal.z)
      }
    }
  }

  private skin(
    color: number,
    rows: Ring[],
    fold = 0.028,
    m = M.Fabric,
    contour: 'chest' | 'cowl' | 'back' | 'seat' | 'backrest' | null = null,
  ) {
    const n = rows.length <= 4 && !contour ? Math.min(9, this.segments) : this.segments,
      first = this.cursor
    const red = (color >> 16) / 255,
      green = ((color >> 8) & 255) / 255,
      blue = (color & 255) / 255
    for (let j = 0; j < rows.length; j++) {
      const [x, y, z, w, d] = rows[j],
        lo = rows[Math.max(0, j - 1)],
        hi = rows[Math.min(rows.length - 1, j + 1)]
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          c = Math.cos(a),
          s = Math.sin(a)
        const crease =
          Math.cos(a * 5 + y * 3.1 + (this.entity.seed % 31)) + 0.47 * Math.sin(a * 9 - y * 9)
        let f = 1 + fold * crease
        let shadeFold = 1
        if (contour === 'chest') {
          const dy = rows[rows.length - 6][1] - y
          const sternum = Math.exp(-c * c * 58)
          const angle = dy * 104 + Math.abs(c) * 3.4 + 1.6 * c
          const ridge =
            Math.sin(angle) * Math.max(0, 1 - Math.abs(dy - 0.184) * 6.8) * (1 - sternum)
          const clavicle = Math.exp(-(((dy - 0.032 - 0.053 * Math.abs(c)) / 0.026) ** 2))
          f += 0.041 * ridge + 0.074 * clavicle - 0.11 * sternum
          shadeFold += 0.193 * ridge + 0.134 * clavicle - 0.23 * sternum
        } else if (contour === 'cowl') {
          const line = Math.cos(a * 12 + y * 1.69 + Math.sin(3 * a - y))
          f += 0.04 * line
          shadeFold += 0.22 * line
        } else if (contour === 'back') {
          const spine = Math.exp(-c * c * 21)
          f += 0.044 * spine
          shadeFold += 0.19 * spine + 0.106 * Math.sin(a * 9 + y * 23)
        }
        const id = this.cursor++
        if (contour === 'seat' || contour === 'backrest') {
          const edge = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.46)
          const width = edge(c)
          this.pos.setXYZ(
            id,
            x + w * width,
            y,
            z + d * edge(s) - (contour === 'backrest' ? 0.039 * width * width : 0),
          )
        } else this.pos.setXYZ(id, x + w * f * c, y, z + d * f * s)
        const ny =
          -(
            (hi[0] - lo[0]) * c +
            (hi[2] - lo[2]) * s +
            (hi[3] - lo[3]) * c * c +
            (hi[4] - lo[4]) * s * s
          ) / Math.max(0.005, hi[1] - lo[1])
        const inv = 1 / Math.hypot(1, ny)
        this.normal.setXYZ(id, c * inv, ny * inv, s * inv)
        const l = 0.57 + 0.35 * Math.sin(a + this.lightAngle) * inv + 0.27 * ny * inv
        const shade =
          shadeFold *
          (1.01 + 0.096 * crease + 0.048 * Math.cos(a * 8 + y * 33)) *
          Math.max(0.34, Math.min(1, 0.74 + y * 0.75))
        this.dye.setXYZW(id, red * shade, green * shade, blue * shade, 0)
        this.surface.setXYZ(id, m + this.layer, 0.031 + this.gain * Math.max(0.12, l), 0)
        if (id - first >= n) this.join(id, i, n)
      }
    }
  }
  private bulb(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m = M.Fabric,
  ) {
    this.skin(
      c,
      [
        [x, y - h, z, 0.001, 0.001],
        [x, y - h * 0.7, z, w * 0.75, d * 0.76],
        [x, y, z, w, d],
        [x, y + h * 0.68, z, w * 0.81, d * 0.79],
        [x, y + h, z, 0.001, 0.001],
      ],
      0.015,
      m,
    )
  }
  // Carry the cross section along a bent limb, including horizontal sections.
  private cord(color: number, path: Section[], material = M.Fabric, sides = 8) {
    const n = this.segments > 9 ? (this.entity.kind === 'dark' ? 14 : sides) : 5
    const { axis, u, v } = this
    u.set(1, 0, 0)
    for (let j = 0; j < path.length; j++) {
      const [x, y, z, r] = path[j],
        a = path[Math.max(j - 1, 0)],
        b = path[Math.min(j + 1, path.length - 1)]
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const slope = (a[3] - b[3]) / Math.max(0.001, axis.length())
      axis.normalize()
      if (Math.abs(u.dot(axis)) > 0.999) u.set(0, 1, 0)
      if (Math.abs(u.dot(axis)) > 0.999) u.set(1, 0, 0)
      u.addScaledVector(axis, -u.dot(axis)).normalize()
      v.crossVectors(u, axis)
      const inv = 1 / Math.hypot(1, slope)
      for (let i = 0; i < n; i++) {
        const angle = (i * tau) / n,
          c = Math.cos(angle),
          s = Math.sin(angle)
        const dx = u.x * c + v.x * s,
          dy = u.y * c + v.y * s,
          dz = u.z * c + v.z * s
        const id = this.cursor++
        const grain = Math.sin(i * 8.3 + j * 2.4 + this.entity.seed)
        const radius = r * (1 + 0.024 * grain)
        this.pos.setXYZ(id, x + radius * dx, y + radius * dy, z + radius * dz)
        const nx = (dx + slope * axis.x) * inv,
          ny = (dy + slope * axis.y) * inv,
          nz = (dz + slope * axis.z) * inv
        this.normal.setXYZ(id, nx, ny, nz)
        const shade = (0.97 + 0.055 * grain + 0.052 * Math.cos(angle * 3 + y * 17)) / 255
        this.dye.setXYZW(
          id,
          (color >> 16) * shade,
          ((color >> 8) & 255) * shade,
          (color & 255) * shade,
          0,
        )
        const l =
          0.57 +
          0.35 * (nx * Math.sin(this.lightAngle) + nz * Math.cos(this.lightAngle)) +
          0.27 * ny
        this.surface.setXYZ(id, material + this.layer, 0.031 + this.gain * Math.max(0.12, l), 0)
        if (j) this.join(id, i, n)
      }
    }
  }
  private join(id: number, i: number, n: number) {
    const next = i === n - 1 ? id - n + 1 : id + 1
    this.index.setX(this.count++, id - n)
    this.index.setX(this.count++, id)
    this.index.setX(this.count++, next)
    this.index.setX(this.count++, id - n)
    this.index.setX(this.count++, next)
    this.index.setX(this.count++, next - n)
  }
  // Rig-local casts use 100 mm half-extents. Scale the inverse normal
  // before rotation so the ears and narrow enamel keep their highlights.
  private visage(
    key: keyof typeof vigil,
    center: Joint,
    w: number,
    h: number,
    d: number,
    t: number,
    roll = 0,
    yaw = 0,
    pitch = 0,
    light = 1,
  ) {
    const cast = vigil[key]
    const pose = this.faceRotation.setFromEuler(this.faceAngles.set(pitch, yaw, roll, 'YZX'))
    const pulse = Math.sin(t * 2.18 + (this.entity.seed % 97))
    const shift = 0.035 * Math.sin(this.entity.seed % 317)
    const grin = key === 'heavy' && heavyBuild(this.entity) === 'Grinning'
    const flex = key === 'heavy' ? (grin ? 0.094 : 0.037) : 0.044
    const opening = 1 + flex * pulse
    // Soft room bounce on the underside of brow ridges. Keep unlit faces
    // dark and do not lift the black wire silhouette.
    const bounce = key === 'spindle' ? 0 : Math.min(0.43, this.gain * 0.44)
    const pos = this.axis,
      normal = this.u
    this.castIndices(cast)
    for (let i = 0; i < cast.p.count; i++) {
      pos.fromBufferAttribute(cast.p, i).multiplyScalar(10)
      normal.fromBufferAttribute(cast.n, i)
      const jaw = Math.max(0, -pos.y)
      if (key === 'heavy') {
        // Apply the same continuous pull to skin and both enamel rows.
        const weight = T.MathUtils.smoothstep(-pos.y, 0, 0.24)
        const width = 1 + weight * (grin ? 0.087 : -0.053)
        const lift = grin ? 0.156 : -0.073
        pos.y += lift * pos.x * pos.x * weight
        normal.x = (normal.x - 2 * lift * pos.x * weight * normal.y) / width
        pos.x *= width
      }
      pos.x += shift * jaw
      if (pos.y < 0) {
        pos.y *= opening
        normal.y /= opening
      }
      if (key === 'spindle') pos.x += 0.12 * pulse * Math.max(0, -pos.y - 0.57)
      pos
        .set(pos.x * w, pos.y * h, pos.z * d)
        .applyQuaternion(pose)
        .add(center)
      this.pos.setXYZ(this.cursor, pos.x, pos.y, pos.z)
      normal
        .set(normal.x / w, normal.y / h, normal.z / d)
        .normalize()
        .applyQuaternion(pose)
      const enamel = cast.finish.getX(i) > 0
      this.patina(
        cast,
        i,
        normal,
        enamel ? (key === 'heavy' && !grin && pos.y < center.y ? 0.68 : 1) : light,
      )
      const j = this.cursor - 1
      const floor = enamel ? (key === 'heavy' ? 0.38 : 0.27) : 0
      this.surface.setY(
        j,
        Math.max(this.surface.getY(j) + bounce * (0.75 + 0.25 * normal.y), floor),
      )
    }
  }
  private faceAngles = new T.Euler()
  private faceRotation = new T.Quaternion()

  private head(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    color: number,
    tilt: number,
    yaw = 0,
  ) {
    const k = this.entity.kind,
      blind = k === 'listener',
      sealed = this.variant === 'Hollow',
      crooked = this.variant === 'Crooked',
      vacant = this.variant === 'Vacant',
      hollow = k === 'dark',
      long = k === 'watcher',
      guest = k === 'witness',
      visitor = k === 'sitter' || k === 'standing' || k === 'passerby'
    const n = this.segments > 9 ? 64 : visitor ? 20 : 32,
      rings = (n * 3) / 4
    const c = Math.cos(tilt),
      s = Math.sin(tilt),
      co = Math.cos(yaw),
      si = Math.sin(yaw)
    const first = this.cursor,
      scale = 1 / 255
    const gauss = (x: number, y: number) => Math.exp(-x * x - y * y)
    for (let j = 0; j <= rings; j++) {
      const y = ((j / rings) * 2 - 1) * 0.9999
      const r = Math.sqrt(1 - y * y)
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        const u = r * Math.cos(a),
          v = r * Math.sin(a)
        const side = Math.abs(u)
        let x = u * (1 + Math.min(0, y) * (guest ? 0.185 : 0.27)),
          z = v,
          dye = 0.91 + 0.09 * y
        if (v < 0) {
          const eye = crooked ? 0.13 + u * 0.115 : long ? 0.224 : guest ? 0.018 : 0.104
          const orbit = gauss((side - 0.387) / 0.257, (y - eye) / (guest ? 0.098 : 0.164))
          const lid = gauss((side - 0.39) / 0.204, (y - eye + 0.023) / 0.077)
          const brow = gauss((side - 0.4) / 0.33, (y - eye - 0.172 + 0.067 * side) / 0.093)
          const cheek = gauss((side - 0.56) / 0.26, (y - eye + 0.187) / 0.123)
          const nose =
            gauss(u / 0.112, (y - eye + 0.033) / 0.31) +
            0.65 * gauss(u / 0.16, (y - eye + 0.212) / 0.09)
          const chin = gauss(u / 0.43, (y + 0.82) / 0.184)
          const jaw = gauss((side - 0.43) / 0.16, (y + 0.376) / 0.24)
          const gape = sealed
            ? Math.hypot(u / 0.29, (y + 0.42 + u * 0.056) / 0.034)
            : crooked
              ? Math.hypot((u - y * 0.16) / 0.141, (y + 0.44) / 0.424)
              : this.variant === 'Upturned'
                ? Math.hypot(u / 0.39, (y + 0.32) / 0.284)
                : visitor
                  ? Math.hypot(u / 0.313, (y + 0.414 + 0.054 * u * u) / 0.036)
                  : guest
                    ? Math.hypot(u / 0.389, (y + 0.384 - 0.32 * u * u) / 0.041)
                    : Math.hypot(
                        (u + 0.034 * Math.sin(y * 7)) / (long ? 0.258 : 0.49),
                        (y + (long ? 0.446 : 0.34)) / (long ? 0.361 : 0.103),
                      )
          const lip = Math.exp(-((gape - 1) ** 2) * 23)
          const mouth = 1 - T.MathUtils.smoothstep(gape, 0.74, 1.07)
          const front = T.MathUtils.smoothstep(-v, 0.06, 0.48)
          if (!hollow) {
            z +=
              front *
              ((sealed ? 0.35 : blind ? 0.052 : 0.21) * orbit -
                0.108 * brow -
                0.09 * cheek -
                0.147 * nose -
                0.17 * chin +
                0.081 * jaw -
                0.066 * lip +
                mouth * (sealed ? 0.033 : long ? 0.49 : 0.06))
            const shadow =
              0.14 * jaw + 0.091 * gauss((side - 0.16) / 0.04, (y - eye + 0.24) / 0.046)
            dye *=
              1 -
              front *
                Math.min(
                  0.989,
                  (sealed || vacant ? 1.65 : blind ? 0.29 : 0.96) * orbit +
                    (blind ? 0 : 0.47) * lid +
                    shadow +
                    0.974 * mouth +
                    0.21 * lip -
                    0.083 * cheek,
                )
            if (!blind) {
              const catchLight = gauss((side - 0.39) / 0.052, (y - eye + 0.024) / 0.031)
              if (!sealed && !vacant) dye += catchLight * (visitor ? 0.68 : 1.73)
              if (visitor) dye *= 1 - 0.46 * gauss((side - 0.38) / 0.205, (y + 0.106) / 0.164)
              if (long)
                dye *=
                  1 -
                  0.38 * gauss((side - 0.385) / 0.115, (y - eye + 0.24) / 0.31) -
                  0.29 * gauss((side - 0.385) / 0.083, (y + 0.497) / 0.355)
            }
          } else {
            const inset = Math.hypot(u / 0.74, (y + 0.047) / 0.867)
            z +=
              front * (0.29 * gauss(u / 0.65, y / 0.72) - 0.1 * Math.exp(-((inset - 1) ** 2) * 24))
            dye *= 0.033 + 0.967 * T.MathUtils.smoothstep(inset, 0.78, 1.11)
            if (this.variant !== 'Veiled')
              dye += 1.96 * gauss((side - 0.294) / 0.051, (y - 0.086) / 0.033)
          }
        }
        if (guest || visitor) {
          const hairline = visitor
            ? -0.18 -
              0.79 * v -
              0.105 * u +
              0.046 * Math.sin(a * 13 + this.entity.seed) -
              0.24 * gauss((v + 0.27) / 0.136, (side - 0.95) / 0.25)
            : 0.084 - 0.511 * v - 0.127 * u + 0.027 * Math.sin(a * 9)
          const hair = T.MathUtils.smoothstep(y, hairline - 0.032, hairline + 0.044)
          dye *= 1 - hair * (0.86 + 0.06 * Math.sin(a * 32 + 6 * y))
          if (visitor) {
            const strand = Math.sin(33 * a + 6 * y + 3 * u)
            z += hair * (0.036 * strand * v + 0.034)
            dye *= 1 + 0.15 * hair * strand
          }
          z *= 1 + 0.067 * hair
          x *= 1 + 0.08 * hair
        }
        if (visitor) {
          const ear = gauss((v - 0.074) / 0.118, (y + 0.083) / 0.202) * side
          x *= 1 + 0.103 * ear
          dye *= 1 - 0.31 * ear
        }
        const pitch = sealed
          ? -0.19
          : crooked
            ? 0.25
            : this.variant === 'Bowed'
              ? -0.57
              : vacant
                ? 0.19
                : this.variant === 'Upturned'
                  ? 0.93
                  : blind
                    ? 0.59
                    : k === 'sitter'
                      ? -0.378
                      : visitor
                        ? -0.105
                        : 0
        const raised = y * h * Math.cos(pitch) - z * d * Math.sin(pitch)
        const forward = z * d * Math.cos(pitch) + y * h * Math.sin(pitch)
        const vy = raised * c + x * w * s,
          vx = x * w * c - raised * s
        const id = this.cursor++
        this.pos.setXYZ(id, cx + vx * co + forward * si, cy + vy, cz + forward * co - vx * si)
        const l =
          scale * dye * (1 + 0.04 * Math.sin(a * 7 + 3 * y) + 0.022 * Math.sin(17 * y + 4 * a))
        this.dye.setXYZW(id, (color >> 16) * l, ((color >> 8) & 255) * l, (color & 255) * l, 0)
        if (j) this.join(id, i, n)
      }
    }
    this.sculptNormals(first, n)
  }
  // Deform the rest surface between the two spine anchors. Pose its normals
  // with the inverse transpose of the local shear instead of relighting a flat shell.
  private trunk(base: Joint, chest: Joint, t: number, shoulderWidth: number) {
    const cast = heavyTorso
    this.castIndices(cast)
    const span = 0.59
    const breathe = Math.sin(t * 2.14 + (this.entity.seed % 37))
    const dx = chest.x - base.x,
      dz = chest.z - base.z
    const gain = 0.97
    const normal = this.u
    for (let i = 0; i < cast.p.count; i++) {
      const x = cast.p.getX(i),
        y = cast.p.getY(i),
        z = cast.p.getZ(i)
      normal.fromBufferAttribute(cast.n, i)
      const f = T.MathUtils.clamp(y / span, 0, 1)
      const weight = f * f * (3 - 2 * f)
      const rate = (6 * f * (1 - f)) / span
      const compress = chest.y - base.y - span
      const stretch = 1 + 0.043 * breathe * weight
      const breadth = 1 + (shoulderWidth - 1) * weight
      const u = x * breadth + base.x + dx * weight
      const v = y + base.y + compress * weight
      const w = z * stretch + base.z + dz * weight
      normal.x /= breadth
      normal.z /= stretch
      normal.y =
        (normal.y -
          rate *
            ((dx + (shoulderWidth - 1) * x) * normal.x + (dz + 0.043 * breathe * z) * normal.z)) /
        (1 + compress * rate)
      this.pos.setXYZ(this.cursor, u, v, w)
      this.patina(cast, i, normal.normalize(), gain)
      this.surface.setY(this.cursor - 1, this.surface.getY(this.cursor - 1) + 0.045 * this.gain)
    }
  }

  private sculptNormals(first: number, n: number, end = this.cursor) {
    const up = this.u,
      across = this.v,
      p = this.pos
    for (let id = first; id < end; id++) {
      const i = (id - first) % n
      const a = id - first < n ? id : id - n,
        b = id + n >= end ? id : id + n
      const l = i ? id - 1 : id + n - 1,
        r = i === n - 1 ? id - n + 1 : id + 1
      up.set(p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a))
      across.set(p.getX(r) - p.getX(l), p.getY(r) - p.getY(l), p.getZ(r) - p.getZ(l))
      const normal = up.cross(across).normalize()
      this.normal.setXYZ(id, normal.x, normal.y, normal.z)
      const strength =
        0.57 +
        0.35 * (normal.x * Math.sin(this.lightAngle) + normal.z * Math.cos(this.lightAngle)) +
        0.27 * normal.y
      this.surface.setXYZ(
        id,
        M.Fabric + this.layer,
        0.031 + this.gain * Math.max(0.12, strength),
        0,
      )
    }
  }
  private duck = 0
  private watcher() {
    const e = this.entity,
      gait = e.stride / e.form.z / 1.08
    const hip = 1.054 - this.duck + 0.017 * Math.cos(gait * tau * 2),
      h = hip + 0.704
    const sway = 0.028 * Math.sin(gait * tau + 0.56)
    const bend = 0.031 * Math.sin(this.t * 2.3)
    const hollow = this.variant === 'Hollow',
      crooked = this.variant === 'Crooked'
    const skin = hollow ? 0x565553 : crooked ? 0x433c34 : 0x635c51
    // A single loft runs from the pelvis through the waist, shoulder mass and neck.
    const torso: Ring[] = [
      [0, hip - 0.132, 0.01, 0.024, 0.025],
      [0, hip - 0.078, 0.033, 0.143, 0.094],
      [0, hip + 0.006, 0.041, 0.167, 0.115],
      [0, hip + 0.085, 0.072, 0.137, 0.099],
      [-0.019, hip + 0.155, 0.085, 0.104, 0.083],
      [-0.031, hip + 0.225, 0.089, 0.091, 0.085],
      [-0.033, hip + 0.32, 0.071, 0.117, 0.102],
      [sway, h - 0.315, 0.04, 0.169, 0.138],
      [sway, h - 0.211, -0.004, 0.208, 0.161],
      [sway, h - 0.133, -0.018, 0.237, 0.164],
      [sway, h - 0.059, -0.012, 0.255, 0.139],
      [sway, h + 0.004, 0.002, 0.219, 0.117],
      [sway, h + 0.043, -0.011, 0.16, 0.104],
      [sway, h + 0.083, -0.058, 0.103, 0.084],
      [sway, h + 0.119, -0.121, 0.076, 0.078],
      [sway + bend, h + 0.187, -0.178, 0.069, 0.073],
      [sway + bend, h + 0.254, -0.199, 0.072, 0.067],
    ]
    // Keep the pelvis, hands and foot plants fixed. Taper the chest and
    // move its shoulder sockets with it before solving either arm.
    const width = hollow ? 0.76 : crooked ? 1.055 : 1
    for (const row of torso) {
      row[3] *= 1 + (width - 1) * T.MathUtils.smoothstep(row[1] - hip, 0.05, 0.32)
    }
    const chest: Ring[] = []
    for (let j = 0; j < torso.length; j++) {
      const a = torso[j],
        b = torso[j + 1]
      chest.push(a)
      if (j >= 6 && j < 10)
        for (let i = 1; i < 8; i++) chest.push(a.map((v, k) => v + ((b[k] - v) * i) / 8) as Ring)
    }
    this.skin(skin, chest, 0.017, M.Fabric, 'chest')
    for (const side of [-1, 1]) {
      const phase = (gait + (side > 0 ? 0.5 : 0)) % 1,
        f = Math.max(0, (phase - 0.56) / 0.44)
      const lift = 0.122 * Math.sin(Math.PI * f),
        z = e.stride ? 1.08 * (phase - 0.28 - f * f * (3 - 2 * f)) : side * 0.044
      const x = side * 0.119,
        { x: k, y: ky, z: kz } = leg('watcher', side, hip, x, lift + 0.085, z, e.form).hinge
      this.skin(
        skin,
        [
          [x, lift + 0.003, z - 0.049, 0.046, 0.076],
          [x, lift + 0.018, z - 0.052, 0.057, 0.085],
          [x, lift + 0.054, z - 0.048, 0.052, 0.077],
          [x, lift + 0.085, z, 0.042, 0.048],
          [x, lift + 0.136, z + 0.027, 0.032, 0.036],
          [x, lift + 0.197, z + 0.027, 0.033, 0.039],
          [x, lift + 0.309, z * 0.61 + 0.027, 0.05, 0.063],
          [k, lift + 0.413, z * 0.44 - 0.01, 0.062, 0.066],
          [k, ky - 0.077, kz + 0.03, 0.042, 0.049],
          [k, ky, kz, 0.052, 0.059],
          [k, ky + 0.059, kz + 0.006, 0.056, 0.067],
          [x, hip - 0.223, kz * 0.54, 0.079, 0.092],
          [side * 0.088, hip - 0.089, 0.022, 0.092, 0.107],
          [side * 0.074, hip + 0.014, 0.047, 0.08, 0.098],
          [side * 0.071, hip + 0.049, 0.06, 0.059, 0.054],
        ],
        0.023,
      )
      const hx =
        side * (hollow ? 0.238 : crooked ? 0.288 : 0.277) + 0.021 * Math.sin(this.t * 1.16 + side)
      const hy =
        hip + 0.16 * e.ventLook - 0.478 + 0.066 * side + 0.034 * Math.sin(gait * tau + side)
      const hz = -0.081 - z * 0.31
      const sy = h + side * 0.043
      const {
        x: ex,
        y: ey,
        z: ez,
      } = arm(
        joint(sway + side * width * 0.217, sy - 0.062, -0.011),
        joint(hx, hy, hz),
        1.19,
        side,
        e.form,
        crooked ? 0.27 : 0.51,
      ).hinge
      const forearm = crooked || hollow ? 0.36 : 0
      this.skin(
        skin,
        [
          [hx, hy - 0.092, hz - 0.027, 0.025, 0.053],
          [hx, hy - 0.044, hz - 0.009, 0.034, 0.066],
          [hx, hy + 0.006, hz, 0.031, 0.061],
          [hx, hy + 0.088, hz + 0.021, 0.024, 0.034],
          [hx + 0.009 * side, hy + 0.174, hz + 0.041, 0.029, 0.037],
          [ex * 0.92 + forearm * (hx - ex), ey - 0.212, 0.041 + forearm * (ez + hz), 0.05, 0.056],
          [ex * 0.96, ey - 0.124, 0.072 + forearm * ez, 0.062, 0.064],
          [ex, ey - 0.054, ez - 0.02, 0.049, 0.05],
          [ex, ey, ez, 0.047, 0.051],
          [ex, ey + 0.069, ez - 0.015, 0.039, 0.045],
          [ex * 0.9, sy - 0.238, 0.032, 0.061, 0.067],
          [sway + side * width * 0.255, sy - 0.128, -0.004, 0.072, 0.082],
          [sway + side * width * 0.217, sy - 0.062, -0.011, 0.085, 0.099],
          [sway + side * width * 0.19, sy + 0.009, 0.004, 0.063, 0.071],
          [sway + side * width * 0.156, sy + 0.031, 0.008, 0.012, 0.021],
        ],
        0.019,
      )
      for (let j = -2; j <= 2; j++) {
        const offset = j * 0.024,
          reach = 0.256 - 0.023 * j * j + 0.01 * Math.sin(j * 3 + side)
        this.cord(hollow || crooked ? skin : 0x695e50, [
          [hx, hy - 0.046, hz + offset - 0.009, 0.015],
          [hx + offset * 0.38, hy - 0.105, hz + offset * 1.09 - 0.029, 0.013],
          [hx + offset * 0.56, hy - reach * 0.78, hz + offset * 1.49 - 0.061, 0.011],
          [hx + offset * 0.57 - side * 0.026, hy - reach, hz + offset * 1.42 - 0.081, 0.006],
          [
            hx + offset * 0.43 - side * 0.039,
            hy - reach + 0.004,
            hz + offset * 1.29 - 0.086,
            0.001,
          ],
        ])
      }
    }
    const tilt = (e.seed & 1 ? 1 : -1) * (0.41 + 0.131 * Math.sin(this.t * 1.63))
    if (hollow) {
      this.head(sway + bend, h + 0.221, -0.221, 0.112, 0.203, 0.139, 0xb7b4a5, tilt * 0.06)
    } else if (crooked) {
      this.head(
        sway + bend,
        h + 0.194,
        -0.21,
        0.136,
        0.211,
        0.147,
        0x95816a,
        Math.sign(tilt) * 1.06,
      )
      this.stoop(0, hip, 0.034, -Math.sign(tilt) * 0.135)
    } else this.head(sway + bend, h + 0.221, -0.221, 0.128, 0.207, 0.15, 0xab9a86, tilt)
  }
  private chair(far: boolean) {
    const steel = 0x6e695b,
      piping = 0x332b23,
      vinyl = 0x795540
    // Closed, boxy cushions. The back bows around the sitter at the edges.
    this.skin(
      vinyl,
      [
        [0, 0.39, 0, 0.001, 0.001],
        [0, 0.394, 0, 0.217, 0.202],
        [0, 0.402, 0, 0.244, 0.217],
        [0, 0.428, 0, 0.249, 0.222],
        [0, 0.45, 0, 0.243, 0.219],
        [0, 0.462, 0, 0.219, 0.196],
        [0, 0.466, 0, 0.126, 0.105],
        [0, 0.462, 0, 0.001, 0.001],
      ],
      0.006,
      M.Plastic,
      'seat',
    )
    this.skin(
      vinyl,
      [
        [0, 0.625, 0.205, 0.001, 0.001],
        [0, 0.632, 0.205, 0.176, 0.024],
        [0, 0.646, 0.205, 0.224, 0.032],
        [0, 0.681, 0.207, 0.24, 0.037],
        [0, 0.79, 0.224, 0.245, 0.041],
        [0, 0.854, 0.235, 0.242, 0.04],
        [0, 0.884, 0.239, 0.231, 0.038],
        [0, 0.902, 0.24, 0.204, 0.026],
        [0, 0.908, 0.24, 0.135, 0.014],
        [0, 0.91, 0.24, 0.001, 0.001],
      ],
      0.008,
      M.Plastic,
      'backrest',
    )
    if (!far)
      this.skin(
        piping,
        [
          [0, 0.423, 0, 0.248, 0.222],
          [0, 0.425, 0, 0.251, 0.224],
          [0, 0.429, 0, 0.251, 0.224],
          [0, 0.431, 0, 0.248, 0.222],
        ],
        0,
        M.Plastic,
        'seat',
      )
    for (const s of [-1, 1]) {
      const u = s * 0.199
      this.cord(
        steel,
        [
          [s * 0.22, 0.009, -0.194, 0.013],
          [u, 0.354, -0.173, 0.013],
          [u, 0.379, -0.159, 0.014],
          [u, 0.385, -0.12, 0.014],
          [u, 0.385, 0.13, 0.014],
          [u, 0.373, 0.164, 0.014],
          [u, 0.339, 0.176, 0.013],
          [s * 0.22, 0.009, 0.197, 0.013],
        ],
        M.Metal,
      )
      this.cord(
        steel,
        [
          [u, 0.38, 0.127, 0.013],
          [u, 0.389, 0.21, 0.013],
          [u, 0.407, 0.235, 0.013],
          [u, 0.49, 0.236, 0.013],
          [u, 0.682, 0.232, 0.013],
          [u, 0.834, 0.257, 0.013],
          [u, 0.842, 0.25, 0.006],
        ],
        M.Metal,
      )
      for (const end of [-1, 1]) {
        const z = end * 0.143
        this.cord(
          0x504b42,
          [
            [-0.2, 0.386, z, 0.013],
            [0.2, 0.386, z, 0.013],
          ],
          M.Metal,
        )
        if (far) continue
        const x = 0.22 * s,
          foot = end < 0 ? -0.194 : 0.197
        this.skin(
          0x242320,
          [
            [x, 0, foot, 0.019, 0.019],
            [x, 0.006, foot, 0.02, 0.02],
            [x, 0.025, foot, 0.018, 0.018],
            [x, 0.031, foot, 0.014, 0.014],
          ],
          0,
          M.Plastic,
        )
        this.bulb(
          0xaaa081,
          u,
          0.754 + end * 0.064,
          0.259 + end * 0.01,
          0.009,
          0.009,
          0.006,
          M.Metal,
        )
      }
    }
  }

  // Build rings perpendicular to the changing bone direction. Each side of
  // the bend has its own support ring, even with a horizontal thigh or sleeve.
  private dressedLimb(chain: Chain, color: number, sleeve: boolean) {
    const { root, hinge, tip } = chain
    const along = (a: Joint, b: Joint, t: number, r: number): Section => [
      a.x + (b.x - a.x) * t,
      a.y + (b.y - a.y) * t,
      a.z + (b.z - a.z) * t,
      r,
    ]
    const a = (t: number, r: number) => along(tip, hinge, t, r)
    const b = (t: number, r: number) => along(hinge, root, t, r)
    const path: Section[] = sleeve
      ? [
          a(-0.01, 0.03),
          a(0.01, 0.046),
          a(0.12, 0.048),
          a(0.16, 0.046),
          a(0.19, 0.053),
          a(0.45, 0.057),
          a(0.65, 0.06),
          a(0.74, 0.055),
          a(0.81, 0.062),
          a(0.91, 0.059),
          a(1, 0.061),
          b(0.13, 0.065),
          b(0.24, 0.062),
          b(0.43, 0.068),
          b(0.78, 0.078),
          b(0.97, 0.081),
          b(1.065, 0.072),
          b(1.164, 0.049),
          b(1.207, 0.002),
        ]
      : [
          a(0.017, 0.046),
          a(0.073, 0.064),
          a(0.119, 0.069),
          a(0.155, 0.064),
          a(0.194, 0.072),
          a(0.36, 0.073),
          a(0.53, 0.079),
          a(0.74, 0.074),
          a(0.81, 0.078),
          a(0.87, 0.073),
          a(0.95, this.entity.kind === 'sitter' ? 0.071 : 0.079),
          a(1, this.entity.kind === 'sitter' ? 0.071 : 0.079),
          b(0.1, 0.082),
          b(0.21, 0.088),
          b(0.51, 0.092),
          b(0.81, 0.101),
          b(1, 0.102),
          b(1.104, 0.084),
          b(1.16, 0.062),
          b(1.19, 0.003),
        ]
    if (sleeve) {
      // Roll the sleeve cap into the jacket along the shoulder seam.
      const side = Math.sign(root.x)
      for (let j = 1; j <= 4; j++) {
        const row = path[path.length - j]
        row[0] -= side * [0, 0.057, 0.039, 0.018, 0.006][j]
      }
    }
    this.cord(color, path, M.Fabric, 16)
    if (sleeve && this.segments > 9) {
      this.cord(
        0x998e75,
        [a(-0.031, 0.018), a(-0.028, 0.039), a(-0.013, 0.042), a(0.028, 0.042)],
        M.Fabric,
        14,
      )
    }
  }

  private shoe(x: number, y: number, z: number) {
    this.skin(
      0x191918,
      [
        [x, y, z - 0.038, 0.001, 0.001],
        [x, y, z - 0.038, 0.052, 0.11],
        [x, y + 0.005, z - 0.038, 0.06, 0.121],
        [x, y + 0.021, z - 0.038, 0.062, 0.122],
        [x, y + 0.026, z - 0.038, 0.059, 0.12],
      ],
      0,
      M.Plastic,
    )
    this.skin(
      0x382e28,
      [
        [x, y + 0.021, z - 0.038, 0.058, 0.119],
        [x, y + 0.038, z - 0.038, 0.062, 0.12],
        [x, y + 0.054, z - 0.036, 0.061, 0.112],
        [x, y + 0.067, z - 0.024, 0.058, 0.098],
        [x, y + 0.088, z - 0.004, 0.056, 0.078],
        [x, y + 0.11, z, 0.052, 0.063],
        [x, y + 0.118, z, 0.041, 0.056],
      ],
      0.01,
      M.Plastic,
    )
    if (this.segments > 9)
      for (let i = 0; i < 3; i++) {
        const high = y + 0.071 + 0.007 * i,
          front = z - 0.097 + 0.011 * i
        this.cord(0x151515, [
          [x - 0.036, high - 0.008, front, 0.0026],
          [x, high, front - 0.003, 0.0026],
          [x + 0.036, high - 0.008, front, 0.0026],
        ])
      }
  }

  // A small change of spine angle shifts the actual shoulders, throat and
  // skull together. Blend into the pelvis and leave foot contacts alone.
  private stoop(start: number, pivot: number, pitch: number, roll: number) {
    for (let i = start; i < this.cursor; i++) {
      const y = this.pos.getY(i) - pivot
      if (y <= 0) continue
      const weight = T.MathUtils.smoothstep(y, 0, 0.22)
      const a = weight * pitch,
        b = weight * roll
      const c = Math.cos(a),
        s = Math.sin(a),
        u = Math.cos(b),
        v = Math.sin(b)
      const x = this.pos.getX(i),
        z = this.pos.getZ(i)
      const h = y * c + z * s
      this.pos.setXYZ(i, x * u - h * v, pivot + h * u + x * v, z * c - y * s)
      const nx = this.normal.getX(i),
        ny = this.normal.getY(i),
        nz = this.normal.getZ(i)
      this.normal.setXYZ(
        i,
        nx * u - (ny * c + nz * s) * v,
        (ny * c + nz * s) * u + nx * v,
        nz * c - ny * s,
      )
    }
  }
  private biped() {
    const e = this.entity,
      k = e.kind,
      sitting = k === 'sitter',
      witness = k === 'witness',
      far = this.segments < 10
    const towering = e.form.large && k === 'standing'
    const gait = e.stride / e.form.z / visitorStride,
      t = this.t
    const hip = sitting
      ? 0.54
      : e.stride === 0
        ? 1.027
        : 1.003 - 0.024 * Math.cos((gait - 0.03) * tau * 2)
    const lean = sitting ? -0.157 : towering ? -0.105 : -0.045
    const sway = 0.022 * Math.sin(gait * tau) + 0.009 * Math.sin(t * 1.26)
    const chest = hip + (sitting ? 0.54 : 0.509),
      neck = chest + 0.09
    const cloth =
      this.variant === 'Bowed'
        ? 0x2d2b26
        : this.variant === 'Vacant'
          ? 0x575855
          : witness
            ? 0x302e2d
            : towering
              ? 0x28292a
              : k === 'standing'
                ? 0x4b4844
                : sitting
                  ? 0x64604f
                  : 0x65594a
    const skin =
        this.variant === 'Vacant' ? 0xc3bca6 : witness ? 0xa89987 : towering ? 0x38332f : 0xad937a,
      pants = 0x3a3935
    const shoulder = towering ? 0.202 : 0.191
    const breath = 0.006 * Math.sin(t * 2.08 + 1.6)
    if (sitting) this.chair(far)
    const start = this.cursor
    for (const s of [-1, 1]) {
      const phase = (gait + (s > 0 ? 0.5 : 0)) % 1
      const swing = Math.max(0, (phase - 0.56) / 0.44)
      const foot = sitting
        ? seatedFoot(s)
        : e.stride === 0
          ? s * 0.044
          : visitorStride * (phase - 0.28 - swing * swing * (3 - 2 * swing))
      const lift = sitting ? 0 : 0.091 * Math.sin(Math.PI * swing)
      const x = s * (towering ? 0.135 : 0.104)
      const lower = leg(sitting ? 'sitter' : 'biped', s, hip, x, 0.055 + lift, foot, e.form)
      this.shoe(x, lift, foot)
      this.dressedLimb(lower, pants, false)

      // Let the weight rest on the knees. Keep palms above the fabric, with
      // relaxed fingers curling over the knee and the thumb to the inside.
      const handX = sitting ? s * 0.119 : s * (shoulder + (towering ? 0.086 : 0.044)) + sway
      const handY = sitting ? lower.hinge.y + 0.108 : chest - (towering ? 0.966 + s * 0.084 : 0.728)
      const handZ = sitting
        ? lower.hinge.z + 0.093
        : -foot * 0.47 - 0.065 + (towering ? s * 0.044 + 0.023 * Math.sin(t * 0.8 + s) : 0)
      const sleeve = arm(
        joint(s * shoulder + sway, chest - 0.049, lean),
        joint(handX, handY, handZ),
        towering ? 0.897 + s * 0.084 : 0.611,
        s,
        e.form,
        towering ? -0.18 : sitting ? 0.54 : 0.32,
      )
      this.dressedLimb(sleeve, cloth, true)
      if (sitting) {
        this.bulb(skin, handX, handY - 0.002, handZ, 0.031, 0.03, 0.046)
        this.skin(
          skin,
          [
            [handX, handY - 0.037, handZ - 0.043, 0.023, 0.028],
            [handX, handY - 0.022, handZ - 0.038, 0.038, 0.063],
            [handX, handY - 0.001, handZ - 0.038, 0.045, 0.066],
            [handX, handY + 0.02, handZ - 0.031, 0.037, 0.054],
            [handX, handY + 0.027, handZ - 0.01, 0.015, 0.024],
          ],
          0.011,
        )
      } else this.bulb(skin, handX, handY - 0.051, handZ, 0.031, 0.078, 0.046)
      if (!far) {
        for (let j = 0; j < 4; j++) {
          const reach = 0.082 - 0.011 * Math.abs(j - 1),
            across = (j - 1.5) * 0.019
          if (sitting) {
            const px = handX + across
            this.cord(skin, [
              [px, handY - 0.004, handZ - 0.064, 0.011],
              [px, handY - 0.009, handZ - 0.099, 0.011],
              [px, handY - 0.024, handZ - 0.088 - reach * 0.54, 0.009],
              [px + s * 0.004, handY - 0.048, handZ - 0.069 - reach, 0.008],
              [px + s * 0.004, handY - 0.056, handZ - 0.068 - reach, 0.003],
            ])
          } else {
            const z = handZ + across
            this.cord(skin, [
              [handX, handY - 0.081, z, 0.012],
              [handX + s * 0.005, handY - 0.116, z - 0.003, 0.01],
              [handX - s * 0.008, handY - 0.079 - reach, z - 0.008, 0.008],
              [handX - s * 0.018, handY - 0.085 - reach, z - 0.012, 0.003],
            ])
          }
        }
        this.cord(
          skin,
          sitting
            ? [
                [handX - s * 0.02, handY, handZ - 0.02, 0.016],
                [handX - s * 0.048, handY - 0.016, handZ - 0.056, 0.014],
                [handX - s * 0.052, handY - 0.033, handZ - 0.084, 0.006],
              ]
            : [
                [handX, handY - 0.038, handZ - 0.026, 0.016],
                [handX - s * 0.021, handY - 0.066, handZ - 0.05, 0.014],
                [handX - s * 0.031, handY - 0.094, handZ - 0.048, 0.006],
              ],
        )
      }
    }
    const front = lean * (sitting ? 0.62 : 0.44)
    this.skin(
      cloth,
      [
        [0, hip - (sitting ? 0.067 : 0.124), 0.015, 0.142, 0.083],
        [0, hip - (sitting ? 0.04 : 0.11), 0.011, 0.193, 0.122],
        [0, hip + 0.028, 0, 0.196, 0.133],
        [sway * 0.42, hip + 0.078, lean * 0.21, 0.178, 0.118],
        [sway * 0.6, hip + 0.132, lean * 0.24, 0.185, 0.125],
        [sway, hip + 0.178, lean * 0.34, 0.174, 0.121],
        [sway, hip + 0.276, front, 0.189, 0.128],
        [sway, hip + 0.336, lean * 0.78, 0.201, 0.135 + breath],
        [sway, chest - 0.123, lean * 0.92, shoulder, 0.133 + breath],
        [sway, chest - 0.052, lean, shoulder + 0.011, 0.122],
        [sway, chest + 0.014, lean, shoulder - 0.009, 0.099],
        [sway, chest + 0.044, lean, 0.138, 0.084],
        [sway, neck - 0.02, lean, 0.069, 0.068],
      ],
      0.027,
    )
    // Collar, shirt front and pressed placket follow the slouch rather than
    // hanging in front of the abdomen in a fixed vertical plane.
    if (!far) {
      const linen = 0xa4977c
      this.skin(
        linen,
        [
          [sway, chest - 0.208, lean * 0.78 - 0.131 - breath, 0.006, 0.008],
          [sway, chest - 0.123, lean * 0.92 - 0.126 - breath, 0.04, 0.012],
          [sway, chest - 0.052, lean - 0.116, 0.063, 0.012],
          [sway, chest + 0.014, lean - 0.09, 0.072, 0.014],
          [sway, chest + 0.054, lean - 0.064, 0.063, 0.018],
        ],
        0.003,
      )
      for (const s of [-1, 1]) {
        this.skin(
          cloth,
          [
            [sway, chest - 0.208, lean * 0.78 - 0.132 - breath, 0.007, 0.006],
            [sway + s * 0.055, chest - 0.123, lean * 0.92 - 0.124 - breath, 0.022, 0.012],
            [sway + s * 0.087, chest - 0.052, lean - 0.108, 0.034, 0.015],
            [sway + s * 0.102, chest - 0.013, lean - 0.093, 0.033, 0.021],
            [sway + s * 0.079, chest + 0.037, lean - 0.068, 0.031, 0.019],
            [sway + s * 0.047, neck - 0.015, lean - 0.054, 0.017, 0.018],
          ],
          0.01,
        )
      }
      this.skin(
        0x493930,
        [
          [sway, hip + 0.18, lean * 0.34 - 0.126, 0.002, 0.003],
          [sway, hip + 0.205, lean * 0.41 - 0.128, 0.027, 0.006],
          [sway, hip + 0.276, front - 0.133, 0.022, 0.007],
          [sway, hip + 0.336, lean * 0.78 - 0.142 - breath, 0.02, 0.007],
          [sway, chest - 0.123, lean * 0.92 - 0.144 - breath, 0.016, 0.007],
          [sway, chest - 0.052, lean - 0.129, 0.012, 0.005],
          [sway, chest + 0.018, lean - 0.102, 0.016, 0.005],
        ],
        0.01,
      )
      this.bulb(0x46322b, sway, chest + 0.011, lean - 0.105, 0.022, 0.024, 0.015)
    }
    if (towering) {
      // A long, split back panel exaggerates the drop from the shoulders.
      // Loose strips move out of phase while the feet remain planted.
      for (let i = 0; i < 11; i++) {
        const f = i / 5 - 1,
          drift = 0.023 * Math.sin(t * 0.69 + i * 0.94)
        const hem = 0.51 + 0.12 * Math.sin(i * 2.36 + e.seed) + 0.08 * f
        const z = 0.127 - 0.067 * f * f
        this.skin(
          i % 3 === 0 ? 0x252424 : 0x312e2c,
          [
            [f * 0.18 + drift, hem, z + drift, 0.006, 0.005],
            [f * 0.196 + drift, hem + 0.097, z + 0.029, 0.02, 0.011],
            [f * 0.179 + drift * 0.47, hip + 0.03, z + 0.01, 0.038, 0.023],
            [f * 0.149, hip + 0.32, z - 0.041, 0.036, 0.022],
            [f * 0.191 + sway, chest - 0.087, z + lean, 0.038, 0.036],
            [f * 0.16 + sway, chest + 0.028, lean + 0.035, 0.019, 0.033],
          ],
          0.085,
        )
      }
    }
    const cx = sway + 0.017 * Math.sin(t * 0.73) + (towering ? -0.056 : 0),
      cz = lean - (sitting ? 0.089 : 0.052)
    const y = neck + (towering ? 0.083 : 0.115) + breath
    this.skin(skin, [
      [sway, chest + 0.02, lean, 0.066, 0.063],
      [sway + (cx - sway) * 0.24, neck, lean - 0.013, 0.056, 0.054],
      [sway + (cx - sway) * 0.66, neck + 0.053, lean - 0.048, 0.043, 0.052],
      [cx, y - 0.027, cz, 0.058, 0.071],
    ])
    const posture = () => {
      if (this.variant === 'Bowed') this.stoop(start, hip, sitting ? 0.235 : 0.189, 0.042)
      if (this.variant === 'Vacant') this.stoop(start, hip, 0, -0.176)
    }
    if (witness) {
      this.skin(
        cloth,
        [
          [0, hip - 0.327, 0.013, 0.216, 0.141],
          [0, hip - 0.298, 0.013, 0.222, 0.15],
          [0, hip - 0.043, 0, 0.206, 0.147],
          [sway, hip + 0.19, lean * 0.36, 0.168, 0.116],
        ],
        0.042,
      )
      this.head(
        cx,
        y,
        cz,
        0.109,
        0.151,
        0.122,
        this.variant === 'Vacant' ? skin : 0xb7a993,
        e.seed & 1 ? 0.13 : -0.13,
        e.gaze,
      )
      posture()
      return
    }
    const tilt = towering ? (e.seed & 1 ? 0.31 : -0.31) : sitting ? -0.104 : 0.035
    this.head(cx, y, cz, 0.094, 0.132, 0.109, skin, tilt, sitting ? 0.08 : 0)
    if (!far)
      this.skin(
        0x92876f,
        [
          [sway, neck - 0.065, lean, 0.094, 0.081],
          [sway, neck - 0.049, lean, 0.086, 0.083],
          [sway, neck - 0.013, lean - 0.013, 0.077, 0.074],
          [sway, neck - 0.01, lean - 0.013, 0.066, 0.064],
        ],
        0.014,
      )
    posture()
  }

  private crawl() {
    const e = this.entity,
      t = this.t
    const phase = (tau * e.stride) / (e.form.z * 0.73)
    const lift = 0.016 * Math.sin(t * 3.21) + 0.013 * Math.cos(phase * 2)
    const sway = 0.018 * Math.sin(phase)
    const buried = this.variant === 'Buried',
      up = this.variant === 'Upturned'
    const tone = buried ? 0x48443c : up ? 0x79766d : 0x92816e
    // The back arches as the front hands take weight. The head probes
    // side to side independently of the four supporting limbs.
    this.skin(
      tone,
      [
        [0, 0.125 + lift, 0.003, 0.042, 0.137],
        [0, 0.177 + lift, 0, 0.109, 0.23],
        [sway, 0.246 + lift, -0.027, 0.151, 0.336],
        [sway, 0.306 + lift, -0.048, 0.176, 0.359],
        [sway, 0.36 + lift, -0.025, 0.193, 0.334],
        [sway, 0.455 + lift, 0.035, 0.175, 0.251],
        [0, 0.502 + lift, 0.061, 0.141, 0.185],
        [0, 0.551 + lift, 0.091, 0.097, 0.118],
        [0, 0.577 + lift, 0.086, 0.061, 0.079],
        [0, 0.588 + lift, 0.075, 0.003, 0.004],
      ],
      0.026,
      M.Fabric,
      'back',
    )
    for (const s of [-1, 1]) {
      for (const end of [-1, 1]) {
        const { x, z, lift: rise } = pad(e, s, end)
        const y = 0.037 + 0.089 * rise,
          rear = end > 0
        const { x: joint, y: peak, z: bend } = crawler(s, end, x, y, z, e.form).hinge
        this.cord(tone, [
          [x, y, z, 0.033],
          [x, y + 0.035, z + 0.015, 0.041],
          [x + s * 0.018, y + 0.085, z * 0.92, 0.031],
          [(x + joint) * 0.5, (y + peak) * 0.5, (z + bend) * 0.5, 0.043],
          [joint * 0.973, peak - 0.044, bend, 0.051],
          [joint, peak, bend, 0.052],
          [joint * 0.852, peak + 0.012, bend, 0.068],
          [s * 0.218, rear ? 0.422 : 0.368, end * 0.148, 0.079],
          [s * 0.137, 0.34 + lift, end * 0.139, 0.095],
          [s * 0.07, 0.313 + lift, end * 0.142, 0.051],
        ])
        this.bulb(tone, x, y, z, 0.052, 0.036, 0.062)
        for (let j = -2; j <= 2; j++) {
          const dx = j * 0.021
          this.cord(tone, [
            [x + dx * 0.68, y, z - 0.014, 0.014],
            [x + dx, y - 0.007, z - 0.062, 0.011],
            [x + dx * 1.36, y - 0.014, z - 0.079 + 0.009 * j * j, 0.009],
            [x + dx * 1.51, y - 0.032, z - 0.087 + 0.01 * j * j, 0.003],
          ])
        }
      }
    }
    const turn = 0.28 * Math.sin(1.51 * t + 0.14 * Math.sin(5.52 * t))
    this.head(
      sway + 0.042 * Math.sin(t * 1.51),
      (buried ? 0.19 : up ? 0.369 : 0.284) + lift,
      buried ? -0.356 : -0.398,
      buried ? 0.164 : up ? 0.116 : 0.148,
      buried ? 0.117 : 0.159,
      buried ? 0.136 : 0.162,
      buried ? 0x655c50 : up ? 0xb5af96 : 0xa7977c,
      turn * 0.43,
      turn,
    )
  }
  private mantle() {
    const t = this.t,
      h = 1.609 + 0.036 * Math.cos(t * 1.65)
    const sway = 0.041 * Math.sin(t * 1.22),
      lag = 0.054 * Math.sin(t * 1.22 - 1.1)
    // One continuous drape, flared near the floor, closes over the hood.
    this.skin(
      0x292628,
      [
        [lag, 0.034, 0.047, 0.262, 0.193],
        [lag, 0.128, 0.042, 0.303, 0.201],
        [lag, 0.28, 0.038, 0.297, 0.221],
        [lag * 0.76, 0.54, 0.01, 0.254, 0.209],
        [sway, 0.774, 0, 0.221, 0.176],
        [sway, 0.941, 0, 0.212, 0.16],
        [sway, 1.168, -0.015, 0.241, 0.174],
        [sway, h - 0.326, -0.018, 0.273, 0.186],
        [sway, h - 0.245, -0.039, 0.31, 0.209],
        [sway, h - 0.173, -0.042, 0.297, 0.203],
        [sway, h - 0.107, -0.063, 0.233, 0.186],
        [sway, h - 0.018, -0.079, 0.173, 0.151],
        [sway - 0.026, h + 0.106, -0.071, 0.155, 0.172],
        [sway - 0.059, h + 0.174, -0.053, 0.121, 0.134],
        [sway - 0.075, h + 0.22, -0.039, 0.074, 0.083],
        [sway - 0.078, h + 0.236, -0.036, 0.003, 0.003],
      ],
      0.043,
      M.Fabric,
      'cowl',
    )
    this.head(
      sway - 0.012,
      h - 0.036,
      -0.172,
      0.151,
      0.222,
      0.159,
      this.variant === 'Veiled' ? 0x161419 : 0x695f55,
      -0.119,
    )
    for (const s of [-1, 1]) {
      // The sleeve follows the IK chain continuously, even for the taller builds.
      const pulse = Math.sin(t * 1.56 + s)
      const x = s * (0.317 + 0.014 * pulse)
      const y = h - 0.21 - 0.877 + s * 0.023 + 0.019 * pulse
      const z = -0.126 + 0.037 * Math.sin(t * 1.44 + 0.61 * s)
      const shoulder = joint(s * 0.236 + sway, h - 0.21, -0.039)
      const elbow = arm(shoulder, joint(x, y, z), 0.93, s, this.entity.form, -0.03).hinge
      const between = (
        a: typeof elbow,
        b: typeof elbow,
        f: number,
        r: number,
      ): [number, number, number, number] => [
        a.x + (b.x - a.x) * f,
        a.y + (b.y - a.y) * f,
        a.z + (b.z - a.z) * f,
        r,
      ]
      const end = joint(x, y, z)
      this.cord(0x353034, [
        [shoulder.x * 0.72, shoulder.y + 0.078, shoulder.z, 0.028],
        [shoulder.x * 0.91, shoulder.y + 0.04, shoulder.z, 0.079],
        [shoulder.x, shoulder.y, shoulder.z, 0.102],
        between(shoulder, elbow, 0.2, 0.117),
        between(shoulder, elbow, 0.54, 0.088),
        between(shoulder, elbow, 0.83, 0.076),
        between(shoulder, elbow, 0.96, 0.074),
        between(elbow, end, 0.09, 0.072),
        between(elbow, end, 0.31, 0.083),
        between(elbow, end, 0.69, 0.058),
        between(elbow, end, 0.88, 0.063),
        between(elbow, end, 0.94, 0.069),
        [x, y, z, 0.061],
        [x, y - 0.015, z, 0.039],
      ])
      const skin = 0x8b7c68
      this.skin(
        skin,
        [
          [x, y - 0.148, z - 0.026, 0.022, 0.046],
          [x, y - 0.13, z - 0.021, 0.036, 0.067],
          [x, y - 0.091, z - 0.016, 0.039, 0.062],
          [x, y - 0.049, z - 0.007, 0.035, 0.048],
          [x, y + 0.025, z, 0.036, 0.04],
        ],
        0.016,
      )
      for (let j = 0; j < 4; j++) {
        const fan = (j - 1.5) * 0.031
        const root = z + fan - 0.021
        const curl = 0.028 + 0.013 * Math.sin(t * 1.83 + 0.4 * j + s)
        const len = [0.142, 0.166, 0.152, 0.122][j]
        const Y = y - 0.122
        this.cord(skin, [
          [x + s * 0.018, y - 0.042, z + fan * 0.56, 0.009],
          [x + s * 0.028, Y + 0.018, root, 0.012],
          [x + s * 0.018, Y, root, 0.018],
          [x + s * 0.018, Y - 0.31 * len, root + fan * 0.18, 0.013],
          [x + s * 0.013, Y - 0.46 * len, root + fan * 0.24, 0.015],
          [x - s * curl * 0.57, Y - 0.78 * len, root + fan * 0.38, 0.011],
          [x - s * curl, Y - 0.9 * len, root + fan * 0.42, 0.012],
          [x - s * (curl + 0.026), Y - len, root + fan * 0.46, 0.008],
          [x - s * (curl + 0.032), Y - len + 0.004, root + fan * 0.46, 0.001],
        ])
      }
      this.cord(skin, [
        [x - s * 0.008, y - 0.053, z - 0.028, 0.025],
        [x - s * 0.03, y - 0.087, z - 0.062, 0.022],
        [x - s * 0.058, y - 0.132, z - 0.086, 0.016],
        [x - s * 0.077, y - 0.156, z - 0.081, 0.014],
        [x - s * 0.09, y - 0.18, z - 0.059, 0.009],
        [x - s * 0.093, y - 0.18, z - 0.056, 0.001],
      ])
    }
    if (this.variant === 'Listing') this.stoop(0, 0.97, 0.08, 0.218)
    if (this.variant === 'Veiled') this.stoop(0, 1.18, 0.29, 0)
  }
  private wick() {
    const t = this.t,
      alerted = this.entity.state === 'chase'
    const y = 1.17 + 0.048 * Math.sin(t * 4.3)
    const tremor = Math.cos(t * (alerted ? 31 : 12))
    // Tall pleated wings open like a pair of old curtains. The membrane
    // and its branching supports share the very same moving leading edge.
    for (const s of [-1, 1]) {
      const reach =
        (this.variant === 'Folded' ? 0.217 : this.variant === 'Spread' ? 0.534 : 0.47) +
        (alerted ? 0.17 : 0.055) +
        0.05 * tremor
      const tilt = (this.variant === 'Folded' ? 0.39 : 0.12) + 0.09 * tremor * s
      const rows: Ring[] = []
      for (let i = 0; i <= 34; i++) {
        const f = i / 34
        const w = 0.004 + 0.5 * reach * Math.sin(f * Math.PI) ** 0.75 * (0.53 + 0.57 * f)
        const x = s * (w + 0.074 + 0.19 * f ** 5)
        rows.push([x, y - 0.83 + 1.48 * f, tilt * f, w, 0.012 + 0.043 * Math.sin(f * Math.PI)])
      }
      this.skin(0x695748, rows, 0.043, M.Fabric, 'cowl')
      for (let j = 0; j < 6; j++) {
        const row = rows[4 + j * 5]
        this.cord(0x34291f, [
          [s * 0.06, y + 0.12, -0.035, 0.014],
          [s * (0.14 + j * 0.029), y - 0.26 + 0.084 * j, -0.04 + tilt * 0.42, 0.008],
          [row[0] + s * row[3] * 0.84, row[1], row[2] - 0.034, 0.002],
        ])
      }
      this.cord(0x514432, [
        [s * 0.069, y + 0.21, -0.076, 0.019],
        [s * 0.104, y + 0.39, -0.13, 0.012],
        [s * 0.21, y + 0.515, -0.22, 0.008],
        [s * 0.267, y + 0.534, -0.201, 0.001],
      ])
      this.bulb(0x201815, s * 0.078, y + 0.178, -0.192, 0.052, 0.085, 0.046, M.Plastic)
      for (let i = 0; i < 3; i++) {
        const dx = s * (0.16 + i * 0.064)
        this.cord(0x403227, [
          [s * 0.052, y - 0.033 * i, -0.044, 0.024],
          [dx, y - 0.11 * i, -0.176, 0.015],
          [dx + s * 0.066, y - 0.36 - 0.12 * i, -0.287, 0.009],
          [dx + s * 0.012, y - 0.53 - 0.136 * i, -0.281 + 0.04 * tremor, 0.002],
        ])
      }
    }
    this.skin(
      0x493932,
      [
        [0, y - 0.72, 0.05, 0.004, 0.005],
        [0, y - 0.41, 0.04, 0.101, 0.082],
        [0, y - 0.15, 0, 0.084, 0.092],
        [0, y + 0.07, 0, 0.146, 0.144],
        [0, y + 0.2, 0, 0.079, 0.077],
      ],
      0.08,
    )
    this.bulb(0xc1a17b, 0, y + 0.173, -0.102, 0.137, 0.156, 0.115)
    this.cord(0x231b18, [
      [0, y + 0.147, -0.204, 0.032],
      [0.016, y - 0.096, -0.264, 0.019],
      [-0.016, y - 0.29, -0.29, 0.012],
      [0.059, y - 0.37, -0.24, 0.002],
    ])
  }
  private bell() {
    const t = this.t,
      h = 1.36 + 0.034 * Math.cos(t * 2.17)
    const shift = 0.052 * Math.sin(t * 2.38)
    const brass = this.variant === 'Narrow' ? 0x4d514c : 0x907548
    // Hollow, oxidised brass hood. A loose clapper swings inside the skirt.
    this.skin(
      0x514636,
      [
        [0, h - 0.45, 0, 0.345, 0.305],
        [0, h - 0.408, 0, 0.348, 0.31],
        [0, h - 0.36, 0, 0.267, 0.241],
        [shift * 0.4, h - 0.19, 0, 0.178, 0.157],
        [shift, h + 0.15, 0, 0.126, 0.118],
        [shift, h + 0.227, 0, 0.099, 0.096],
        [shift, h + 0.26, 0, 0.022, 0.028],
        [shift, h + 0.39, 0, 0.037, 0.041],
        [shift, h + 0.421, 0, 0.002, 0.002],
      ],
      0.032,
      M.Rust,
    )
    this.skin(
      brass,
      [
        [0, h - 0.462, 0, 0.337, 0.3],
        [0, h - 0.448, 0, 0.361, 0.321],
        [0, h - 0.412, 0, 0.359, 0.32],
        [0, h - 0.4, 0, 0.334, 0.299],
      ],
      0.012,
      M.Metal,
    )
    this.bulb(0x181614, 0, h - 0.442, 0, 0.337, 0.036, 0.294)
    this.cord(0x393026, [
      [0, h - 0.33, 0, 0.081],
      [shift, h - 0.603, -0.01, 0.035],
      [2 * shift, h - 0.76, -0.04, 0.047],
    ])
    this.bulb(brass, 2 * shift, h - 0.76, -0.04, 0.081, 0.115, 0.089, M.Metal)
    for (let i = 0; i < 22; i++) {
      const a = (i * tau) / 22,
        x = Math.cos(a),
        z = Math.sin(a)
      const length = 0.32 + 0.52 * (1 + Math.sin(i * 18.2)) * 0.5
      this.cord(i % 4 ? 0x252522 : 0x574732, [
        [0.302 * x, h - 0.432, 0.277 * z, 0.018],
        [0.29 * x, h - 0.57, 0.264 * z, 0.016],
        [0.277 * x + shift, h - 0.481 - length * 0.48, 0.23 * z, 0.012],
        [
          0.316 * x + shift * 1.41,
          h - 0.434 - length,
          0.26 * z + 0.056 * Math.sin(t * 3 + i),
          0.002,
        ],
      ])
    }
    for (const s of [-1, 1]) {
      this.cord(0x403a2e, [
        [shift, h + 0.116, 0, 0.044],
        [s * 0.143, h + 0.132, 0, 0.031],
        [s * 0.264, h + 0.03, 0, 0.025],
        [s * 0.257, h - 0.16, 0, 0.018],
        [s * 0.2, h - 0.31, 0.02, 0.015],
      ])
    }
    // Scale the whole bell, including its rim, clapper and hanging cords.
    const width = this.variant === 'Narrow' ? 0.61 : this.variant === 'Flared' ? 1.21 : 1
    this.mesh.scale.x *= width
    this.mesh.scale.z *= width
  }
  update(nav: Navigation, camera: Point) {
    const e = this.entity,
      tile = nav.tile(e)
    if (!tile) return
    this.segments = distance(camera, e) > 12 * Math.max(e.form.x, e.form.y) ? 7 : 16
    this.t =
      (e.seed % 29) + (e.kind === 'watcher' ? e.stride / e.form.z : e.age / Math.sqrt(e.form.y))
    // Tag moving stair bodies separately from the two static flights. A
    // single limb can straddle the portal and must be clipped per fragment.
    const flight = e.stairs
    const remote = flight && flight.link.side * flight.position < 0
    this.layer =
      (flight ? 3072 : 0) +
      32 *
        (remote
          ? layerTag(flight.link.to, nav.space.storey + Number(flight.link.to === nav.space.level))
          : layerTag(nav.space.level, nav.space.storey))
    const pose = inversion(e, nav.ground(e))
    this.mesh.position.set(e.x, pose.y, e.z)
    this.mesh.rotation.set(0, e.yaw, pose.roll, 'YXZ')
    // Incline the tall silhouette at room thresholds so it clears the lowest headers.
    const edge = Math.min(
      Math.abs(e.x - Math.round(e.x / 12) * 12),
      Math.abs(e.z - Math.round(e.z / 12) * 12),
    )
    const duck =
      e.kind === 'watcher' && !e.form.large && nav.space.level < 4
        ? 0.166 * (1 - T.MathUtils.smoothstep(edge, 0.26, 0.91))
        : 0
    const peer = T.MathUtils.smoothstep(e.ventLook, 0, 1)
    this.duck = Math.max(
      e.stairs && e.kind === 'watcher' ? 0.21 : 0,
      duck / e.form.y,
      peer * Math.min(0.32, 2.01 - ventHeight / e.form.y),
    )
    this.mesh.scale.set(e.form.x, e.form.y, e.form.z)
    if (e.alpha < 1) {
      if (!this.translucent) {
        this.translucent = (this.mesh.material as T.MeshBasicNodeMaterial).clone()
        this.translucent.transparent = true
        this.mesh.material = this.translucent
      }
      this.translucent.opacity = Math.max(0, e.alpha)
    }
    this.cursor = this.count = 0
    let best = 0,
      phase = 0
    for (const l of tile.lamps) {
      const power = l.power / (2 + distance(l, e) ** 2)
      if (power > best) {
        best = power
        phase = l.phase
        this.lightAngle = -e.yaw - Math.atan2(l.z - e.z, l.x - e.x) + Math.PI / 2
      }
    }
    this.gain =
      (0.14 + Math.min(0.98, nav.light(e) * 1.21)) *
      (phase ? 1 - 0.17 * Math.max(0, Math.sin(e.age * 7 + phase)) ** 7 : 1)
    this.variant = appearanceOf(e)
    if (e.kind === 'listener') this.crawl()
    else if (e.kind === 'wick') this.wick()
    else if (e.kind === 'bell') this.bell()
    else if (e.kind === 'dark') this.mantle()
    else if (e.kind === 'watcher') this.watcher()
    else this.biped()
    if (e.climb) {
      const center = climbFrame(e.climb)
      const anchor = surfacePoint(e)
      this.mesh.position.set(anchor.x, anchor.y, anchor.z)
      // Bend each cross section in the plane of travel. Transform the
      // normals as well, accounting for the non-uniform body scale.
      const sy = e.form.y,
        sz = e.form.z
      for (let i = 0; i < this.cursor; i++) {
        const f = climbFrame(e.climb, e.climb.progress - this.pos.getZ(i) * sz)
        const lift = this.pos.getY(i) * sy
        this.pos.setY(i, (f.y + lift * f.cos - center.y) / sy)
        this.pos.setZ(i, (center.advance - f.advance + lift * f.sin) / sz)
        const y = this.normal.getY(i) / sy,
          z = this.normal.getZ(i) / sz
        this.normal.setY(i, (y * f.cos - z * f.sin) * sy)
        this.normal.setZ(i, (z * f.cos + y * f.sin) * sz)
      }
    }
    this.upload()
  }
  private upload() {
    this.geo.setDrawRange(0, this.count)
    for (const attr of [this.pos, this.normal, this.dye, this.surface, this.index]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, attr === this.index ? this.count : this.cursor * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  dispose() {
    this.mesh.removeFromParent()
    this.geo.dispose()
    this.mesh.dispose()
    this.translucent?.dispose()
  }
}
