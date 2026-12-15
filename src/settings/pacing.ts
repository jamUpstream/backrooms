export const limits = [0, 30, 45, 60, 75, 90, 120, 144, 165, 240] as const
// Retain a fractional deadline instead of rounding each frame to the next refresh.
export class Cadence {
  private next = 0
  private lastLimit = -1
  due(now: number, limit: number) {
    if (limit !== this.lastLimit) {
      this.next = now
      this.lastLimit = limit
    }
    if (!limit) return true
    if (now + 0.35 < this.next) return false
    const period = 1000 / limit
    this.next = Math.max(this.next + period, now + period * 0.15)
    return true
  }
  delay(now: number) {
    return Math.max(0, this.next - now)
  }
}
// A deliberate 30 or 45 FPS target is not a GPU slowdown.
export function performanceSample(fps: number, limit: number) {
  if (!limit || limit >= 59) return fps
  return fps >= limit * 0.94 ? Math.max(48, fps) : fps
}
