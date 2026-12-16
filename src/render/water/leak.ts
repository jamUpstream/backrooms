import * as T from 'three/webgpu'
import { dripAt, type LeakSite } from '../../water/leak'
import { hash, random } from '../../gen/types'
import { rise, type Flood } from '../../water/volumes'

function dampSpot() {
  const pixels = new Uint8Array(128 * 128 * 4)
  for (let i = 0; i < 128 * 128; i++) {
    const x = ((i % 128) - 63.5) / 64,
      y = (Math.floor(i / 128) - 63.5) / 64
    const grain = hash(128, i, 17) / 4294967296
    const d =
      Math.hypot(x, y) +
      0.09 * Math.sin(11 * x + 4 * Math.sin(3 * y)) * Math.cos(12 * y) +
      0.04 * Math.sin(31 * y + 7 * x) +
      0.05 * grain
    const edge = 1 - T.MathUtils.smoothstep(d, 0.58, 0.84)
    const dark = 1 - T.MathUtils.smoothstep(d, 0.15, 0.65)
    pixels.set([5, 3, 1, Math.round(255 * edge * (0.55 + dark * 0.36 - grain * 0.12))], 4 * i)
  }
  const map = new T.DataTexture(pixels, 128, 128)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

function beads() {
  const g = new T.SphereGeometry(1, 10, 10)
  const p = g.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      width = 1 - y * 0.48
    p.setXYZ(i, p.getX(i) * width, y, p.getZ(i) * width)
    // A bright lower meniscus, a dark middle and a narrow ceiling reflection.
    const v =
      0.035 + 0.83 * Math.exp(-((y + 0.67) ** 2) * 22) + 1.4 * Math.exp(-((y - 0.32) ** 2) * 22)
    colors.push(v, v, v)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.79,
      depthWrite: false,
    }),
    96,
  )
}

function ripple() {
  const geometry = new T.RingGeometry(0.94, 1, 40).rotateX(-Math.PI / 2)
  const p = geometry.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    // Only the part of the crest facing the light catches a strong reflection.
    const v = 0.12 + 0.88 * Math.pow(Math.abs(p.getX(i) * 0.8 + p.getZ(i) * 0.6), 3)
    colors.push(v, v, v)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    16,
  )
}

export class CeilingLeak {
  group = new T.Group()
  private drops = beads()
  private rings = ripple()
  private glint = new T.Color()
  private damp = new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: dampSpot(),
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  private stain = new T.Mesh(this.damp.geometry, this.damp.material.clone())
  private m = new T.Matrix4()
  private last?: Flood
  private previous = 0
  private lastSound = -1
  constructor() {
    this.group.add(this.stain, this.damp, this.rings, this.drops)
    this.rings.frustumCulled = this.drops.frustumCulled = false
    this.rings.setColorAt(0, this.glint)
    this.rings.renderOrder = 3
    this.drops.renderOrder = 4
    this.damp.renderOrder = 1
  }
  update(
    f: Flood | undefined,
    site: LeakSite | undefined,
    low: boolean,
    reflect: T.Color,
    impactSound: () => void,
  ) {
    this.group.visible = !!f && !!site && f.time < f.rise + 15
    if (!f || !site || !this.group.visible) return
    const age = f.time,
      top = rise(f)
    const fade = Math.min(1, Math.max(0, 15 + f.rise - age))
    const { drops, rings, damp, stain, m } = this
    if (this.last !== f) {
      this.last = f
      this.previous = age
      this.lastSound = -1
    }
    const size = 0.18 + 0.72 * Math.min(1, age / 13)
    stain.position.set(site.x, site.y, site.z)
    stain.scale.set(size, 1, size * 0.68)
    stain.material.opacity = Math.min(1, age * 1.4) * 0.76 * fade
    damp.visible = top < 0.05
    damp.material.opacity =
      0.79 * Math.min(1, Math.max(0, age - 0.85)) * Math.max(0, 1 - top / 0.05)
    damp.scale.set(size * 1.3, 1, size * 1.12)
    damp.position.set(site.x, 0.004, site.z)
    drops.material.color.copy(reflect).multiplyScalar(site.light)
    drops.material.opacity = 0.79 * fade
    rings.material.color.copy(reflect).multiplyScalar(0.65 * site.light)
    rings.material.opacity = 0.41 * fade
    drops.count = rings.count = 0
    const bead = (x: number, y: number, z: number, r: number, h: number) => {
      drops.setMatrixAt(drops.count++, m.makeScale(r, h, r).setPosition(x, y, z))
    }
    const surface = top + 0.009
    for (let i = 0; i < (low ? 9 : 16); i++) {
      const d = dripAt(site, age, surface, i)
      if (!d) continue
      if (d.impact < 0) {
        bead(d.x, d.y, d.z, Math.min(d.size, d.length), d.length)
        continue
      }
      if (
        d.impact < age - this.previous &&
        age - this.previous < 0.15 &&
        age - this.lastSound > 0.19
      ) {
        impactSound()
        this.lastSound = age
      }
      const t = d.impact
      const rng = random(hash(site.code, i, 109))
      if (!low)
        for (let k = 0; k < 5; k++) {
          const a = (k + rng()) * Math.PI * 0.4
          const dy = t * (0.48 + 0.86 * rng() - 4.905 * t)
          const r = t * (0.18 + 0.68 * rng())
          if (dy <= 0) continue
          bead(d.x + Math.cos(a) * r, surface + dy, d.z + Math.sin(a) * r, 0.0026, 0.004)
        }
      if (top > 0.001) {
        const r = 0.009 + t * 0.41
        rings.setColorAt(rings.count, this.glint.setScalar(1 - t / 0.43))
        rings.setMatrixAt(rings.count++, m.makeScale(r, 1, r).setPosition(d.x, surface, d.z))
      }
    }
    this.previous = age
    drops.instanceMatrix.needsUpdate = true
    rings.instanceMatrix.needsUpdate = true
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true
  }
}
