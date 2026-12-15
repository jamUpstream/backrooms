import { Ascent } from '../../levels/motion/ascent'
import { earth, type Plan } from '../../levels/motion/layout'
import { random } from '../../gen/types'
import { ease } from '../../player/opening'
import { Kit, iron, ivory, gold, type Batch } from './kit'
import { village } from './models'
import type { Studio } from './studio'
import type { Point } from '../../ai/navigation'
import * as T from 'three/webgpu'

export class Reveal extends T.Group {
  private castle: Batch
  private clouds: Batch[] = []
  private steps: { batch: Batch; at: Point }[] = []
  private trail: Batch
  private frame = -1
  constructor(
    private route: Ascent,
    plan: Plan,
    private studio: Studio,
  ) {
    super()
    const { seed, site } = route,
      r = random(seed ^ 4401)
    const castle = (this.castle = village(plan, true).build(studio))
    castle.position.z = site.offset
    castle.visible = false
    this.add(castle)
    for (const s of [-1, 1]) {
      const kit = new Kit()
      for (let i = 0; i < 14; i++) {
        const x = s * (r() * 36 - 3),
          z = site.z + 10 + r() * 12,
          y = 6 + r() * 13
        for (let j = 0; j < 16; j++)
          kit.ball(
            0xf6e4cd,
            x + r() * 6,
            y + r() * 4,
            z + r() * 4,
            7 + r() * 7,
            4 + r() * 5,
            6 + r() * 4,
          )
        kit.post(iron, x, y + 17, z, 0.046, 34, 0.046)
      }
      for (let j = 0; j < 17; j++) {
        const dx = s * r() * 31
        kit.ball(0xffecca, dx, 7 + r() * 11, site.z + r() * 15, 3 + r() * 6, 2.5 + r() * 4, 5)
      }
      const cloud = kit.build(studio)
      this.clouds.push(cloud)
      this.add(cloud)
    }
    // A line of bent brass lanterns continues past the last high street shop.
    const kit = new Kit()
    for (let i = 0; i < 36; i++) {
      const t = i / 35,
        z = -32 + (site.z + 86) * t,
        x = site.side * (2.35 + 13.7 * ease(t, 0.9, 1))
      kit.move(x, earth(seed, x, z), z)
      kit.post(iron, 0, 0.59, 0, 0.08, 1.7, 0.08)
      kit.post(gold, 0, 1.36, 0, 0.29, 0.064, 0.29)
      kit.ball(0xffc050, 0, 1.54, 0, 0.27, 0.38, 0.27, 0, 0, 0, 1)
      kit.cone(iron, 0, 1.8, 0, 0.44, 0.26, 0.44)
    }
    this.trail = kit.build(studio)
    this.add(this.trail)
    for (let i = 0; i < 96; i += 6) {
      const k = new Kit()
      for (let j = i; j < i + 6; j++) {
        const a = route.point(j),
          b = route.point(j + 1)
        const slope = Math.atan2(b.y - a.y, 0.5)
        k.move((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.045, (a.z + b.z) / 2)
        k.soft(
          j % 3 ? 0x60868b : 0x8caca9,
          0,
          0,
          0,
          2.95,
          0.084,
          0.465 / Math.cos(slope),
          0,
          slope,
          0,
          -0.25,
        )
        for (const s of [-1, 1]) k.ball(ivory, s * 1.33, 0.063, 0, 0.09, 0.054, 0.09, 0, 0, 0, 1)
      }
      const batch = k.build(studio)
      for (const { mesh } of batch.layersOfPaint) mesh.material = studio.tread
      batch.visible = false
      this.steps.push({ batch, at: route.point(i + 3) })
      this.add(batch)
    }
  }
  update(p: Point) {
    const a = this.route.assembly
    if (a !== this.frame) {
      this.frame = a
      this.clouds.forEach((c, i) => (c.position.x = (i ? 1 : -1) * 47 * ease(a, 0, 4.7)))
      this.castle.visible = a > 0
      if (a > 0) this.castle.assemble(8.42 + a)
      this.studio.castle.value.y = ease(a, 0, 4.8)
    }
    for (const { batch, at } of this.steps)
      batch.visible = a >= 4.5 && Math.hypot(p.x - at.x, p.z - at.z) < 21
  }
  dispose() {
    for (const batch of [
      this.castle,
      ...this.clouds,
      this.trail,
      ...this.steps.map((o) => o.batch),
    ])
      batch.dispose()
    this.removeFromParent()
  }
}
