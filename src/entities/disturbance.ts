import { hash, type Level, SIZE } from '../gen/types'
import { distance, type Point } from '../ai/navigation'
import type { Entity } from './encounters'

export function mark(seed: number, level: Level, storey: number, p: Point) {
  const x = Math.floor(p.x / SIZE),
    z = Math.floor(p.z / SIZE)
  return hash(hash(seed ^ 0x5e37, level, storey), x, z)
}

// Visual events never feed player movement, AI noise or encounter scheduling.
export class Disturbance {
  elapsed = -1
  bend = 0
  side = 1
  variation = 0
  glitch = 0
  private interference = 0
  private quiet = 0
  private cooldown = 24
  private impulse = 0
  private last?: number
  private seen = new WeakSet<Entity>()
  get hush() {
    return this.elapsed >= 0 && this.elapsed < 0.34
  }
  get image() {
    if (this.elapsed < 0.34) return 0
    const t = this.elapsed - 0.34
    return Math.min(1, t / 0.032) * Math.max(0, Math.min(1, (0.36 - t) / 0.19))
  }
  clear() {
    this.elapsed = -1
    this.bend = 0
    this.impulse = this.glitch = this.interference = 0
  }
  update(
    dt: number,
    p: Point,
    list: Entity[],
    key: number,
    allowed: boolean,
    scares: boolean,
    distort: boolean,
    glitches = true,
  ) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.impulse = Math.max(0, this.impulse - dt)
    this.quiet = Math.max(0, this.quiet - dt)
    this.interference = Math.max(0, this.interference - dt)
    let burst = false
    let unsafe = !allowed,
      strength = 0
    for (const e of list) {
      const d = distance(p, e)
      if (e.enemy && (d < 13 || e.state === 'chase')) unsafe = true
      if (e.observed && (e.enemy || e.kind === 'standing') && !this.seen.has(e)) {
        this.seen.add(e)
        burst = true
        if (e.form.large || hash(e.seed, 9, 51) % 3 !== 0) this.impulse = 0.74
      }
      if (e.enemy && !e.blocked && e.observed && d < 7 && e.state === 'chase') burst = true
      if (e.enemy && !e.blocked && e.observed)
        strength = Math.max(strength, Math.max(0, 1 - d / 12) * (e.kind === 'dark' ? 0.61 : 0.39))
    }
    if (unsafe || !scares) this.elapsed = -1
    else if (key !== this.last && !this.cooldown && key % 6 === 0) {
      this.cooldown = 92 + (key % 43)
      this.elapsed = 0
      this.variation = (key >>> 8) % 137
      this.side = key & 8 ? 1 : -1
    }
    this.last = key
    const before = this.elapsed
    if (before >= 0) this.elapsed += dt
    if (this.elapsed > 1.15) this.elapsed = -1
    const hit = before >= 0 && before < 0.34 && this.elapsed >= 0.34
    if (hit) this.impulse = 0.97
    if (!glitches) this.interference = 0
    else if (hit || (burst && !this.quiet)) {
      this.interference = 0.46
      this.quiet = 3.6 + (key % 5)
    }
    // A strong initial tear, a clean gap and a weaker tracking correction.
    const left = this.interference
    this.glitch = left > 0.24 ? Math.min(1, (left - 0.24) * 9) : left < 0.16 ? left * 3.6 : 0
    const pressure = Math.max(strength, this.impulse ** 2)
    this.bend = distort ? this.bend + (pressure - this.bend) * -Math.expm1(-dt * 19) : 0
    return hit
  }
}
