import type { Mooring } from '../gen/types'

type Wake = { x: number; y: number; z: number; w: number }
export type Wader = { x: number; z: number; immersion: number }
export const linkCount = 64

// Sample the same moving front as poolWaves. The divider doesn't read its
// own outbound wave, preventing perpetual feedback when the player stops.
function height(x: number, z: number, time: number, wakes: readonly Wake[]) {
  let h = 0.008 * Math.sin(2.9 * x + 4.8 * z - 1.13 * time + Math.sin(x * 1.43 + time * 0.46))
  for (const w of wakes) {
    const age = time - w.z
    if (age < 0 || age > 3.2 || w.w === 0) continue
    const radius = Math.hypot(x - w.x, z - w.y),
      front = radius - 0.125 - age * 1.97
    h +=
      0.059 *
      w.w *
      Math.exp(-5 * front * front - age * 1.23) *
      Math.cos(20 * front + Math.sin(radius * 3))
  }
  return h
}

export class Divider {
  nodes: { x: number; y: number; z: number; rest: number; vx: number; vy: number }[]
  constructor(readonly anchor: Mooring) {
    this.nodes = Array.from({ length: linkCount + 1 }, (_, i) => {
      const u = i / linkCount
      const x = anchor.x - anchor.bow * 4 * u * (1 - u)
      return {
        x,
        y: i === 0 || i === linkCount ? 0.07 : 0,
        z: anchor.z + u * anchor.length,
        rest: x,
        vx: 0,
        vy: 0,
      }
    })
  }
  step(time: number, dt: number, wakes: readonly Wake[], player?: Wader) {
    const count = Math.ceil(Math.min(dt, 0.1) * 120)
    let speed = 0.014,
      emit = -1
    if (!count) return
    const step = Math.min(dt, 0.1) / count
    for (let n = 0; n < count; n++) {
      for (let i = 1; i < linkCount; i++) {
        const p = this.nodes[i],
          a = this.nodes[i - 1],
          b = this.nodes[i + 1]
        const surface = height(p.x, p.z, time - (count - 1 - n) * step, wakes)
        const contact = player
          ? player.immersion * Math.max(0, 1 - Math.hypot(p.rest - player.x, p.z - player.z) / 0.53)
          : 0
        const push = player && player.x > p.rest ? -1 : 1
        // Lateral tension propagates along the slack line. Floats pull up
        // on the intervening links, which sag just beneath the surface.
        const tension = a.x - a.rest + (b.x - b.rest) - 2 * (p.x - p.rest)
        p.vx += step * (119 * tension + 21 * (p.rest - p.x) + push * contact * 6.3 - 4.8 * p.vx)
        const buoyancy = (i % 8 === 4 ? 0.032 : -0.007) + surface - contact * 0.061
        p.vy += step * (201 * (a.y + b.y - 2 * p.y) + 114 * (buoyancy - p.y) - 6.7 * p.vy)
        const energy = Math.abs(p.vy) + Math.abs(p.vx) * 0.48
        if (i % 8 === 4 && energy > speed) {
          speed = energy
          emit = i
        }
      }
      for (let i = 1; i < linkCount; i++) {
        const p = this.nodes[i]
        p.x += p.vx * step
        p.y += p.vy * step
      }
    }
    if (emit !== -1) {
      const p = this.nodes[emit]
      return { x: p.x, z: p.z, strength: Math.min(0.86, speed * 2.9) }
    }
  }
}
