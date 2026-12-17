export const labels = ['Low', 'Medium', 'High', 'Ultra', 'Very Low', 'Ultra Low'] as const
export function startupQuality(mobile: boolean, saved: string | null, adaptive: boolean) {
  const index = labels.findIndex((label) => label === saved)
  return {
    tier: index >= 0 ? index : mobile && !adaptive ? 4 : 0,
    adaptive: index < 0 && adaptive,
  }
}
export type Profile = {
  ms: number
  width: number
  height: number
  ratio: number
  cores: number
  memory?: number
  maxTexture: number
  maxBuffer: number
}
export function initialTier(p: Profile) {
  const area = (p.width * p.height) / 2073600
  const adjusted = p.ms * (0.85 + 0.15 * area) * Math.min(1.3, 1 + 0.1 * (p.ratio - 1))
  const gpu = adjusted < 6 ? 3 : adjusted < 10 ? 2 : adjusted < 20 ? 1 : 0
  const constrained =
    (p.memory ?? 8) < 4 || p.maxTexture < 8192 || p.maxBuffer < 134217728 || p.cores < 4
  return constrained ? Math.min(1, gpu) : gpu
}
export function resolution(q: number, w: number, h: number) {
  const scale = [0.72, 1, 1.25, 1.5, 0.625, 0.5][q]
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) }
}
// Samples are half-second averages. Slowdowns react faster than promotions.
export class Adaptive {
  private low = 0
  private high = 0
  private slow = 0
  private hold = 0
  private retry = 0
  suggest = false
  private dismissed = false
  dismiss() {
    this.dismissed = true
    this.suggest = false
  }
  sample(q: number, fps: number) {
    q = Math.min(3, Math.max(0, q))
    this.slow = q === 0 && fps < 29 ? this.slow + 1 : 0
    this.suggest = !this.dismissed && this.slow >= 10
    if (this.retry > 0) this.retry--
    if (this.hold > 0) {
      this.hold--
      return q
    }
    this.low = fps < 47 ? this.low + 1 : 0
    this.high = fps >= 59 ? this.high + 1 : 0
    if (this.low >= 6 && q > 0) {
      this.low = 0
      this.hold = 10
      this.retry = 120
      return q - 1
    }
    if (this.high >= 28 && !this.retry && q < 3) {
      this.high = 0
      this.hold = 12
      return q + 1
    }
    return q
  }
}
