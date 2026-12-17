import type { Mode } from './encounters'

// Seconds per normal second of encounter cooldown. Grace periods, warnings,
// creature lifetimes and capture timers always run in real time.
export const interval: Record<Mode, number> = { off: 1, rare: 2.4, normal: 1, relentless: 0.48 }

export function retime(due: number, now: number, before: Mode, after: Mode) {
  return now + (Math.max(0, due - now) * interval[after]) / interval[before]
}

// One clock across all floors and encounter modes. Count only controllable play,
// independent of movement and the physics step cap on slow devices.
export class QuietStart {
  private remainingMs = 60_000

  get ready() {
    return this.remainingMs <= 0
  }

  advance(elapsedMs: number, active: boolean) {
    if (active && !this.ready) this.remainingMs -= Math.min(250, Math.max(0, elapsedMs))
  }
}

// Natural sightings share one opening across the different simulation loops.
// Recheck occupancy between loops so even equal deadlines cannot double-book it.
export class EncounterGap {
  private remaining = 0
  private busy = false
  private mode: Mode = 'normal'
  advance(dt: number, mode: Mode, occupied: boolean) {
    if (mode === 'off') this.remaining = 0
    else if (occupied) this.remaining = 6 * interval[mode]
    else this.remaining = Math.max(0, retime(this.remaining, 0, this.mode, mode) - dt)
    this.mode = mode
    this.busy = occupied
  }
  available(...groups: readonly (readonly unknown[])[]) {
    if (groups.some((group) => group.length > 0)) this.busy = true
    return !this.busy && this.remaining === 0
  }
}
