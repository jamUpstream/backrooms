import { hash } from '../../gen/types'
import type { Point } from '../../ai/navigation'
import { ease } from '../../player/opening'
import { earth, tick } from './layout'

export function destination(seed: number) {
  const side = hash(seed, 714, -1) % 2 ? 1 : -1
  const z = -392 - (hash(seed, 805, 12) % 41)
  return {
    side,
    z,
    offset: z + 60,
    wait: 180 + (hash(seed, 73, 44) % 18),
    distance: 209 + (hash(seed, 11, 35) % 69),
  }
}
export type ReelCue = { gain: number; pan: number }
export class Ascent {
  readonly site
  elapsed = 0
  travelled = 0
  reveal = 0
  mounted = false
  private drift?: { x: number; to: number; time: number }
  visitDeck() {
    this.mounted = true
    this.reveal = 5
    this.drift = undefined
  }
  get floating() {
    return !!this.drift
  }
  constructor(readonly seed: number) {
    this.site = destination(seed)
  }
  center(z: number) {
    const u = Math.min(1, Math.max(0, (this.site.z + 54 - z) / 47))
    return (
      this.site.side *
      (18 * (1 - ease(u, 0, 1)) + 5.4 * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u))
    )
  }
  point(i: number) {
    const z = this.site.z + 54 - i * 0.5
    const x = this.center(z)
    return { x, z, y: this.deck(x, z) }
  }
  private deck(x: number, z: number) {
    const f = ease(this.site.z + 54 - z, 0, 46)
    return earth(this.seed, x, z) * (1 - f) + 10 * f
  }
  height(x: number, z: number) {
    if (!this.mounted) return earth(this.seed, x, z)
    const t = this.drift?.time ?? 0
    return this.deck(this.center(z), z) + 0.26 * Math.sin(t * Math.PI)
  }
  get assembly() {
    return tick(Math.min(5, this.reveal))
  }
  // Lead the listener to the walkable flank first. Under the deck, running
  // straight at the studio would leave them ten metres below the door.
  reel(p: Point & { yaw: number }, door: Point): ReelCue | undefined {
    if (this.reveal < 4.6) return
    const dx = (this.mounted ? door.x : this.site.side * 18) - p.x
    const dz = (this.mounted ? door.z + this.site.offset : this.site.z + 54) - p.z
    const distance = Math.hypot(dx, dz)
    const gain = this.mounted
      ? 0.23 + 0.42 * (1 - ease(distance, 3, 54)) + 0.35 * (1 - ease(distance, 1, 12))
      : Math.max(
          0.23 * (1 - ease(distance, 1, 24)),
          0.115 * (1 - ease(Math.hypot(p.x, p.z - this.site.z), 15, 67)),
        )
    if (!gain) return
    return {
      gain,
      pan: (0.86 * (dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw))) / Math.max(1, distance),
    }
  }
  update(p: Point, previous: Point, dt: number) {
    this.elapsed += dt
    if (Math.abs(p.x) > 16 || p.z < -28 || p.z > 10)
      this.travelled += Math.hypot(p.x - previous.x, p.z - previous.z)
    const { z, wait, distance } = this.site
    if (
      this.reveal > 0 ||
      (this.elapsed >= wait && this.travelled >= distance && Math.hypot(p.x, p.z - z) < 96)
    )
      this.reveal += dt
    const dz = p.z - z
    if (!this.mounted) {
      if (this.reveal >= 4.6 && dz <= 55 && dz >= 52 && Math.abs(p.x - this.center(p.z)) < 1.35)
        this.mounted = true
      return
    }
    if (dz > 55) {
      this.mounted = false
      this.drift = undefined
      return
    }
    if (this.drift) {
      const d = this.drift
      d.time = Math.min(1, d.time + dt / 0.88)
      p.z = previous.z
      p.x = d.x + (d.to - d.x) * ease(d.time, 0, 1)
      if (d.time >= 1) this.drift = undefined
    } else if (dz > 6.55 && Math.abs(p.x - this.center(p.z)) > 1.52) {
      this.drift = { x: p.x, to: this.center(p.z), time: 0 }
    }
  }
}
