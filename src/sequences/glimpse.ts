import type { DoorSite } from '../gen/exit'
import { hash } from '../gen/types'
import { ease } from '../player/opening'
export type Eye = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number }
export const length = 23
export function entering(s: DoorSite, p: Eye) {
  return (
    Math.abs(p.x - s.x) < 0.48 &&
    p.z > s.z &&
    p.z < s.z + 1.51 &&
    Math.cos(p.yaw) > 0.74 &&
    Math.abs(p.pitch) < 0.86
  )
}
export class Glimpse {
  time = 0
  held = 0
  skipped = false
  private phase: number
  constructor(
    readonly site: DoorSite,
    readonly start: Eye,
    seed: number,
  ) {
    this.phase = hash(seed, 19, 31) * 1.46e-9
  }
  advance(dt: number, holding: boolean) {
    this.held = holding ? this.held + dt : 0
    if (this.held >= 0.58) this.skipped = true
    this.time = this.skipped ? length : Math.min(length, this.time + dt)
    return this.time >= length
  }
  sample(t: number, motion = 1) {
    const { site, start, phase } = this
    const center = ease(t, 0, 1.3),
      open = ease(t, 0.92, 3.42)
    // Integrate a trapezoidal speed profile so the stride stays even.
    const u = Math.min(7, Math.max(0, t - 2.73))
    const walk = (u < 1 ? 0.5 * u * u : u < 6 ? u - 0.5 : 6 - 0.5 * (7 - u) ** 2) * 1.15
    const gait = ease(u, 0, 0.92) * (1 - ease(u, 5.9, 7)) * motion
    const up = ease(t, 10.9, 16.15),
      hold = ease(t, 16.5, 21.5)
    const breath = Math.sin(t * 1.49 + phase) * motion * center
    const pose = {
      x:
        start.x +
        (site.x - start.x) * center +
        0.029 * gait * Math.sin(4.35 * walk) +
        0.006 * breath,
      y:
        start.y +
        (1.67 - start.y) * center +
        0.022 * gait * Math.sin(8.7 * walk) +
        0.008 * breath +
        0.045 * up -
        0.026 * hold,
      z: start.z + (site.z + 1.43 - start.z) * center - walk,
      yaw:
        start.yaw +
        Math.atan2(-Math.sin(start.yaw), Math.cos(start.yaw)) * center +
        0.113 * ease(t, 5, 9) -
        0.245 * ease(t, 9, 15) -
        0.04 * hold +
        0.005 * breath,
      pitch:
        start.pitch +
        (-0.183 - start.pitch) * center +
        0.147 * open -
        0.165 * ease(t, 4.7, 6.7) +
        0.177 * ease(t, 7, 10) +
        0.38 * up -
        0.057 * hold +
        0.005 * breath,
      roll: start.roll * (1 - center) + 0.009 * gait * Math.sin(4.35 * walk + 0.8) + 0.004 * breath,
    }
    return {
      pose,
      open,
      walk,
      exposure: 1 + 3.45 * ease(t, 1.25, 2.63) * (1 - ease(t, 2.65, 5.91)),
      sun: 1 - 0.44 * ease(t, 17.8, 21.6),
      fade: 1 - ease(t, 19.75, length),
    }
  }
}
