import { heavyBuild } from '../../entities/variants'
import { servicePhone } from '../inspection'
import { heavyPose, spindle, wallGrip } from '../../entities/creatures/rig'
import { smile } from '../../entities/peekers/sites'
import { Cloud } from '../smoke/cloud'
import { glimmers } from '../shade'
import * as T from 'three/webgpu'
import { Body } from '../bodies'
import { falloff } from '../entities'
import { grip, peeking, slit, walker } from '../../entities/peekers/rig'
import { Appearance, type Family } from '../../entities/peekers/family'
import type { Navigation } from '../../ai/navigation'
import type { View } from '../view'
import type { World } from '../world'
import type { Motion } from '../stopmotion/motion'
import { village } from '../stopmotion/models'
import { fault } from './signal'

const screen = new T.Vector3()
const contactSize = new T.Vector3()
const press = new T.Matrix4()
class Shape {
  group = new T.Group()
  body?: Body
  shade?: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>
  patch?: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>
  private fingerShade?: T.InstancedMesh<T.PlaneGeometry, T.MeshBasicMaterial>
  private last = -1
  private material?: T.MeshBasicNodeMaterial
  reusable(view: View) {
    return this.body && this.material === view.mats[1]
  }
  assign(e: Appearance) {
    this.e = e
    this.last = -1
  }
  constructor(
    public e: Appearance,
    private view: View,
    world: World,
    motion: Motion | undefined,
    shadow: T.Texture,
  ) {
    const { source } = e.site
    if (e.species === 'duplicate' && source) {
      if (source.kind === 'lamp' && motion) {
        const lamp = village({
          core: { items: [{ ...source, x: 0, y: 0, z: 0 }], door: motion.plan.core.door },
        })
        this.group.add(lamp.build(motion.studio))
      } else {
        for (const { moving } of world.tiles.values()) {
          const i = moving.props.findIndex((p) => p.spec === source)
          if (i >= 0) {
            this.group.add(moving.duplicate(i))
            break
          }
        }
      }
      this.group.position.set(e.x, e.site.y, e.z)
      this.group.rotation.z = Math.PI
    } else if (e.species === 'patch') {
      const mat = new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
      })
      const geo = new T.PlaneGeometry(1.47, 0.94, 8, 5)
      const pos = geo.getAttribute('position')
      const dye = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
      for (let i = 0; i < pos.count; i++) {
        const l = 0.052 + 0.046 * ((e.seed + i * 47) % 5) + 0.013 * Math.sin(e.seed + i * 32)
        dye.setXYZ(i, l, l * 0.95, l * 1.09)
        pos.setZ(i, 0.005 + 0.012 * Math.abs(Math.sin(i * 4.3)))
        if (i % 9 === 8 || i % 9 === 0)
          pos.setX(i, pos.getX(i) * (0.69 + 0.28 * Math.cos(e.seed + i)))
        if (i < 9 || i >= 45)
          pos.setY(i, pos.getY(i) * (0.76 + 0.235 * Math.sin(i * 1.42 + e.seed)))
      }
      // Lose isolated triangles along the boundary of the bad tile.
      const indices = geo.getIndex()!.array
      for (let i = 0; i < indices.length; i += 3) {
        const corner = indices[i] % 9
        if ((corner <= 1 || corner >= 6 || i < 48 || i >= 192) && Math.sin(e.seed + i) > 0.48)
          indices[i] = indices[i + 1]
      }
      geo.setAttribute('color', dye)
      this.patch = new T.Mesh(geo, mat)
      this.patch.rotation.set(-Math.PI / 2, e.yaw, 0, 'YXZ')
      this.patch.position.set(e.x, e.site.y + 0.014, e.z)
      this.patch.scale.setScalar(e.scale)
      this.group.add(this.patch)
    } else {
      this.material = motion?.studio.surface ?? view.mats[1]
      this.body = new Body(e, this.group, this.material)
      const mat = new T.MeshBasicMaterial({
        map: shadow,
        transparent: true,
        depthWrite: false,
        color: 0x090703,
        side: T.DoubleSide,
      })
      this.shade = new T.Mesh(new T.PlaneGeometry(), mat)
      this.group.add(this.shade)
    }
    view.scene.add(this.group)
  }
  draw(nav: Navigation, motion: boolean, power: number, artifacts = 1) {
    const e = this.e,
      k = e.species,
      s = e.scale
    const frame = motion
      ? Math.floor(e.age * 12)
      : k === 'static'
        ? Math.floor(e.age * 8)
        : Math.floor(e.age * 30)
    const t =
      (k === 'skipper' || e.frozen
        ? e.stride
        : motion
          ? frame / 12
          : k === 'static'
            ? frame / 8
            : e.age) /
        Math.sqrt(s) +
      (e.seed % 23)
    this.group.visible = e.reveal * e.reveal * (3 - 2 * e.reveal) > 0.06
    if (!this.group.visible || this.last === frame) return
    this.last = frame
    if (this.patch) {
      this.patch.material.opacity = 0.81 * e.reveal
      this.patch.geometry.setDrawRange(0, 3 * Math.ceil(80 * e.reveal))
    }
    if (!this.body) return
    const f = e.reveal * e.reveal * (3 - 2 * e.reveal)
    const rig = e.site.slit
      ? slit(f)
      : k === 'peeker' || k === 'under'
        ? peeking(f, k === 'under')
        : k === 'gripper'
          ? grip(t, e.seed % 2 === 0)
          : k === 'heavy'
            ? heavyPose(heavyBuild(e), e.stride / s, t, e.reach)
            : k === 'spindle'
              ? spindle(
                  e.stride / s,
                  e.stride / s,
                  e.reach,
                  e.roof ? wallGrip(e, nav) : undefined,
                  !e.roof,
                )
              : walker(e.stride / s, t, k === 'leaning' ? 0.16 * f : 0)
    this.body.sighting(e, rig, nav, motion, t, power, artifacts, this.view.camera.position)
    const shadow = this.shade!
    if (this.fingerShade) this.fingerShade.visible = !!(rig.digits || rig.smallDigits)
    if (rig.digits || rig.smallDigits) {
      // Project the bent fingers onto the front face. Occlusion is narrow at
      // the pinned tips and softens with distance from the contact plane.
      if (!this.fingerShade) {
        const material = shadow.material.clone()
        material.opacity = 0.47
        const pads = (this.fingerShade = new T.InstancedMesh(new T.PlaneGeometry(), material, 15))
        pads.frustumCulled = false
        this.group.add(pads)
      }
      const pads = this.fingerShade
      pads.rotation.y = e.yaw
      pads.position.set(e.x, e.site.y, e.z)
      pads.scale.setScalar(s)
      let n = 0
      for (const digit of rig.smallDigits ?? []) {
        // Each tiny hand bears weight at the palm and the tips. Keep
        // their shadows on the floor as the nail emerges under the door.
        const base = digit[1],
          pad = digit[3]
        press.makeRotationX(-Math.PI / 2)
        press.scale(contactSize.set(0.05, (base.z - pad.z) * 1.65, 0.05))
        press.setPosition((base.x + pad.x) / 2, 0.002, (base.z + pad.z) / 2)
        pads.setMatrixAt(n++, press)
      }
      for (const digit of rig.digits ?? []) {
        for (let i = 1; i <= 3; i++) {
          const a = digit[i],
            b = digit[i + 1],
            rise = (a.z + b.z) * 0.5
          const x = Math.max(0.016, a.x),
            dx = b.x - x,
            dy = b.y - a.y
          const width = 0.066 - rise * 0.63
          const span = Math.hypot(dx, dy) * 1.32 + width * 0.6
          const angle = Math.atan2(dy, dx)
          press.makeRotationZ(angle)
          press.elements[0] *= span
          press.elements[1] *= span
          press.elements[4] *= width
          press.elements[5] *= width
          press.setPosition((x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.38 * rise, -0.003)
          pads.setMatrixAt(n++, press)
        }
      }
      pads.count = n
      pads.instanceMatrix.needsUpdate = true
    }
    shadow.material.opacity = 0.72 * f
    if (k === 'gripper' || k === 'peeker') {
      shadow.position.set(
        e.x - 0.012 * Math.cos(e.yaw) + 0.082 * s * Math.sin(e.yaw),
        e.site.y,
        e.z + 0.012 * Math.sin(e.yaw) + 0.082 * s * Math.cos(e.yaw),
      )
      shadow.rotation.set(0, e.yaw - Math.PI / 2, 0)
      shadow.scale.set(0.43 * s, 0.54 * s, 1)
    } else {
      const depth = k === 'under' ? (rig.face?.z ?? 0.052) * s : 0
      shadow.position.set(
        e.x + depth * Math.sin(e.yaw),
        e.site.y + (k === 'under' ? 0.003 : 0.014),
        e.z + depth * Math.cos(e.yaw),
      )
      shadow.rotation.set(-Math.PI / 2, e.yaw, 0, 'YXZ')
      if (k === 'under') shadow.scale.set(0.57 * s, 0.49 * s, 1)
      else shadow.scale.set(0.83 * s, 1.22 * s, 1)
    }
  }
  dispose() {
    this.group.removeFromParent()
    this.group.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        if (obj.geometry === servicePhone) {
          obj.material.dispose()
          return
        }
        obj.geometry.dispose()
        obj.dispose()
      }
    })
    this.fingerShade?.material.dispose()
    this.shade?.material.dispose()
    this.patch?.material.dispose()
  }
}
export class Apparitions {
  private smoke = new Map<Appearance, Cloud>()
  private shapes = new Map<Appearance, Shape>()
  private pool: Shape[] = []
  private release(shape: Shape) {
    if (shape.reusable(this.view) && this.pool.length < 6) {
      shape.group.removeFromParent()
      this.pool.push(shape)
    } else shape.dispose()
  }
  private texture = falloff()
  constructor(private view: View) {}
  prepare(world: World, nav: Navigation) {
    // Submit the articulated and shadow pipelines under the opaque loader.
    for (let i = 0; i < 7; i++) {
      const k = i === 6 ? 'patch' : i % 2 ? 'static' : 'gripper'
      const actor = new Appearance(k, { x: 6, z: 9, y: 0, yaw: Math.PI }, world.seed, 1)
      actor.reveal = 1
      const shape = new Shape(actor, this.view, world, undefined, this.texture)
      shape.draw(nav, false, 0)
      this.shapes.set(actor, shape)
    }
  }
  clear(dispose = false) {
    for (const cloud of this.smoke.values()) cloud.dispose()
    this.smoke.clear()
    for (const lamp of glimmers) lamp.value.w = 0
    for (const shape of this.shapes.values()) this.release(shape)
    if (dispose) for (const shape of this.pool.splice(0)) shape.dispose()
    this.shapes.clear()
    fault.value.z = 0
  }
  draw(
    family: Family,
    world: World,
    motion: Motion | undefined,
    nav: Navigation,
    enabled: boolean,
    reduced: boolean,
  ) {
    for (const [e, shape] of this.shapes)
      if (!family.list.includes(e)) {
        this.release(shape)
        this.shapes.delete(e)
      }
    const director = family.director,
      owner = director.owner
    const power = enabled ? director.strength(reduced) : 0
    fault.value.z = 0
    if (owner && power > 0 && !owner.blocked && family.list.includes(owner)) {
      const cam = this.view.camera
      cam.updateMatrixWorld()
      screen.set(owner.x, owner.site.y + owner.form.height * 0.48, owner.z).project(cam)
      if (screen.z < 1 && screen.z > 0)
        fault.value.set(
          screen.x * 0.5 + 0.5,
          0.5 - screen.y * 0.5,
          power,
          Math.floor(director.age * 4) + (owner.seed % 179),
        )
    }
    // Limit first-time mesh uploads after a batch change, such as resuming
    // from settings. Existing actors continue to move on the same frame.
    for (const [e, cloud] of this.smoke)
      if (!family.list.includes(e) || cloud.low !== this.view.quality >= 4) {
        cloud.dispose()
        this.smoke.delete(e)
      }
    let index = 0
    for (const lamp of glimmers) lamp.value.w = 0
    let uploads = 0
    for (const e of family.list) {
      if (smile(e.species)) {
        let cloud = this.smoke.get(e)
        if (!cloud) {
          cloud = new Cloud(e, this.view.quality >= 4)
          this.smoke.set(e, cloud)
          this.view.scene.add(cloud.group)
        }
        cloud.draw(this.view.camera, !!motion)
        if (index < 2)
          glimmers[index++].value.set(
            e.x,
            cloud.group.position.y,
            e.z,
            e.reveal * e.scale * (0.029 + 0.089 * e.glow),
          )
        continue
      }
      let shape = this.shapes.get(e)
      if (!shape) {
        if (e.reveal <= 0 || (!e.enemy && uploads >= 2)) continue
        uploads++
        if (!motion && this.pool.length && e.species !== 'patch' && e.species !== 'duplicate') {
          shape = this.pool.pop()!
          shape.assign(e)
          this.view.scene.add(shape.group)
        } else shape = new Shape(e, this.view, world, motion, this.texture)
        this.shapes.set(e, shape)
      }
      shape.draw(nav, !!motion, e === owner ? power : 0, !enabled ? 0 : reduced ? 0.16 : 1)
    }
  }
}
