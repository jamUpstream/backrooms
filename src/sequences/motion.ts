import { ease } from '../player/opening'
import { type Glimpse } from './glimpse'
import { tick } from '../levels/motion/layout'
export function assemble(g: Glimpse, bob: number) {
  const t = g.time
  const f = g.sample(t, bob)
  const settle = ease(t, 18.3, 23)
  f.fade = 1
  f.open = g.sample(tick(t), 0).open
  f.pose.pitch += 0.215 * ease(t, 12, 16.5)
  f.pose.pitch += (-0.075 - f.pose.pitch) * settle
  f.pose.yaw *= 1 - settle
  f.pose.roll *= 1 - settle
  f.pose.x += (g.site.x - f.pose.x) * settle
  f.pose.y += (1.7 - f.pose.y) * settle
  return f
}
