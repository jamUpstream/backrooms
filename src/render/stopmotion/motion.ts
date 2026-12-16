import { prefs } from '../../ui/accessibility'
import * as T from 'three/webgpu'
import { random } from '../../gen/types'
import { Ascent } from '../../levels/motion/ascent'
import { Reveal } from './reveal'
import { Plan, earth, tick, nightAt, type Piece } from '../../levels/motion/layout'
import { Company } from '../../levels/motion/actors'
import { Studio } from './studio'
import { village } from './models'
import { landscape, props } from './props'
import { Figure } from './figure'
import { Batch } from './kit'
import type { Player } from '../../player/player'
import type { Encounters } from '../../entities/encounters'
import { ease } from '../../player/opening'

export class Motion extends T.Group {
  readonly plan: Plan
  readonly ascent: Ascent
  readonly reveal: Reveal
  readonly company = new Company()
  readonly studio: Studio
  private stage: Batch[]
  private hills = new Map<string, { batch: Batch; signature: string }>()
  private earth: T.Mesh<T.PlaneGeometry>
  private sky: T.Mesh
  private cast: Figure[] = []
  private lastPose = -1
  private last = -1
  time = 0
  get night() {
    return nightAt(this.time)
  }
  constructor(readonly seed: number) {
    super()
    const studio = (this.studio = new Studio(random(seed ^ 823)))
    this.ascent = new Ascent(seed)
    this.plan = new Plan(seed, this.ascent.site.offset)
    studio.castle.value.x = this.ascent.site.z
    this.reveal = new Reveal(this.ascent, this.plan, studio)
    this.add(this.reveal)
    this.stage = [village(this.plan).build(studio), props(seed).build(studio)]
    this.sky = new T.Mesh(new T.SphereGeometry(123, 40, 24), studio.sky)
    this.sky.renderOrder = 10
    this.earth = new T.Mesh(
      new T.PlaneGeometry(216, 216, 180, 180).rotateX(-Math.PI / 2),
      studio.field,
    )
    this.add(this.sky, this.earth, ...this.stage)
    this.rebuild(0, 0)
    studio.shadows(this.plan.solids)
    for (let i = 0; i < 5; i++) {
      const figure = new Figure(studio, i >= 3, i)
      this.cast.push(figure)
      this.add(figure)
    }
  }
  private rebuild(x: number, z: number) {
    const geo = this.earth.geometry
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, earth(this.seed, x + pos.getX(i), z + pos.getZ(i)) - 0.016)
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    this.earth.position.set(x, 0, z)
    // Bound each draw to a cluster so the frustum can reject distant props.
    // Retain complete clusters across patch boundaries instead of re-uploading the hills.
    const clusters = new Map<string, { items: Piece[]; keys: string[] }>()
    for (const [id, items] of this.plan.patches) {
      if (!items.length) continue
      const [i, j] = id.split(',').map(Number)
      const key = Math.floor(i / 3) + ',' + Math.floor(j / 3)
      let cluster = clusters.get(key)
      if (!cluster) clusters.set(key, (cluster = { items: [], keys: [] }))
      cluster.keys.push(id)
      cluster.items.push(...items)
    }
    for (const [key, hill] of this.hills) {
      if (!clusters.has(key)) {
        hill.batch.dispose()
        this.hills.delete(key)
      }
    }
    for (const [key, { items, keys }] of clusters) {
      const prev = this.hills.get(key)
      const signature = keys.join(';')
      if (prev?.signature === signature) continue
      prev?.batch.dispose()
      const batch = landscape(items, this.seed).build(this.studio)
      this.hills.set(key, { batch, signature })
      this.add(batch)
    }
  }
  set(t: number, exposure: number) {
    this.studio.origin.value.copy(this.position)
    const f = tick(t)
    if (f !== this.last) {
      this.last = f
      this.earth.scale.y = 0.02 + 0.98 * ease(f, 4.9, 6.5)
      for (const b of this.stage) b.assemble(f)
      for (const h of this.hills.values()) h.batch.assemble(f)
    }
    this.studio.light.value.set(
      f,
      0,
      1 - ease(t, 4.7, 8.8),
      (exposure - 1) *
        0.27 *
        (prefs.steady || prefs.reduceGlitch ? 0.86 : 0.86 + Math.sin(f * 10) * 0.11),
    )
  }
  swing(x: number, z: number, a: number) {
    for (const { batch } of this.hills.values()) batch.swing(x, z, a)
  }
  play(dt: number, p: Player, encounters: Encounters, hidden = false, mercy = false) {
    this.time += dt
    this.reveal.update(p)
    if (this.plan.stream(p)) this.rebuild(Math.round(p.x / 1.2) * 1.2, Math.round(p.z / 1.2) * 1.2)
    const t = tick(this.time)
    this.sky.position.set(p.x, 0, p.z)
    this.studio.light.value.set(t + 23, this.night, 0, 0)
    const hit = this.company.update(
      this.plan,
      p,
      this.time,
      this.night,
      this.ascent.mounted || mercy ? 'off' : encounters.mode,
      encounters.visitors,
      encounters.hostileEnabled,
      hidden,
    )
    if (this.lastPose !== t || !this.company.figures.length) {
      this.lastPose = t
      this.studio.feet.forEach((u, i) => {
        const actor = this.company.figures[i]
        u.value.set(actor?.x ?? 1e5, actor?.z ?? 1e5)
      })
      this.cast.forEach((f) => (f.visible = false))
      this.company.figures.forEach((v, i) => this.cast[i + (v.enemy ? 3 : 0)].pose(v, this.seed))
    }
    return hit
  }
  dispose() {
    this.removeFromParent()
    for (const h of this.hills.values()) h.batch.dispose()
    this.hills.clear()
    for (const b of [...this.stage, ...this.cast]) b.dispose()
    this.reveal.dispose()
    this.sky.geometry.dispose()
    this.earth.geometry.dispose()
    this.studio.dispose()
    this.clear()
  }
}
