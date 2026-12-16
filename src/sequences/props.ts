import { at, distance, type Navigation, type Point } from '../ai/navigation'
import { hash } from '../gen/types'
import type { World } from '../render/world'
import type { Prop } from '../physics/props'
import { Body, Vec3 } from 'cannon-es'

export function topple(p: Prop) {
  // A shove at the top starts the rotation. Gravity and actual contacts
  // decide where the object lands, including collisions with other chairs.
  const { body, spec } = p
  const yaw = spec.yaw ?? 0
  const box = spec.kind === 'carton'
  const strength = body.mass * (box ? 1.92 : 1.52)
  body.wakeUp()
  body.applyImpulse(
    new Vec3(Math.sin(yaw) * strength, 0, Math.cos(yaw) * strength),
    new Vec3(0, box ? 0.18 : spec.kind === 'visitor' ? 0.43 : 0.245, 0),
  )
}

export class PropEvents {
  private spent = new WeakSet<object>()
  private target?: Prop
  private wait = 0
  private cooldown = 0

  update(dt: number, world: World, p: Point & { yaw: number }, nav: Navigation, allowed: boolean) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    const tile = world.tiles.get(at(p.x, p.z))
    if (!allowed || this.cooldown || !tile || this.spent.has(tile)) {
      this.target = undefined
      return
    }
    const roll = hash(world.seed ^ 0x347d ^ world.storey, tile.x, tile.z)
    const target = tile.moving.props.find(({ body, spec, lastBump }) => {
      if (
        spec.kind !== 'chair' &&
        !(spec.kind === 'visitor' && roll % 3 === 0) &&
        !(spec.kind === 'carton' && spec.y > 0.3 && roll % 2 === 0)
      )
        return false
      if (lastBump >= 0 || body.sleepState !== Body.SLEEPING || Math.abs(body.quaternion.w) < 0.99)
        return false
      const d = distance(p, body.position)
      if (d < 1.25 || d > 6.4) return false
      const forward =
        (p.x - body.position.x) * Math.sin(p.yaw) + (p.z - body.position.z) * Math.cos(p.yaw)
      return forward > 0.7 * d && nav.sight(p, body.position, 0.64)
    })
    if (!target || this.target !== target) {
      this.target = target
      this.wait = 0.48 + (roll % 57) * 0.01
      return
    }
    this.wait -= dt
    if (this.wait > 0) return
    this.spent.add(tile)
    this.target = undefined
    this.cooldown = 28 + (roll % 18)
    topple(target)
    return target.spec.kind
  }
}
