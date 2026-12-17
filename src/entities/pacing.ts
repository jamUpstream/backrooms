import type { Mode } from './encounters'

// Seconds per normal second of encounter cooldown. Grace periods, warnings,
// creature lifetimes and capture timers always run in real time.
export const interval: Record<Mode, number> = { off: 1, rare: 2.4, normal: 1, relentless: 0.48 }

export function retime(due: number, now: number, before: Mode, after: Mode) {
  return now + (Math.max(0, due - now) * interval[after]) / interval[before]
}
