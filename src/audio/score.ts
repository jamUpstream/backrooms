import { hash } from '../gen/types'

export function scoreCell(seed: number, level: number, x: number, z: number) {
  const k = hash(seed ^ 0x78a3 ^ level, Math.floor(x / 24), Math.floor(z / 24))
  return level !== 9 && k % 6 === 0 ? [(k >>> 7) % 5, (k >>> 12) % 5] : undefined
}

export type Listening = {
  seed: number
  level: number
  storey: number
  x: number
  z: number
  submerged: boolean
  hall: boolean
  moving: boolean
  sprint: boolean
  pursuit: boolean
  duck: boolean
}

// Phrase intervals in semitones. Leave rests between fragments so the room
// and directional cues still occupy most of the soundtrack.
const phrases = [
  [0, 7, 13, 12, 3, 7, 0, -5],
  [12, 7, 14, 15, 7, 2, 3, -5],
  [0, 1, 7, 6, 12, 1, -5, 0],
  [7, 10, 14, 12, 7, 3, 2, 0],
]

export class RoomScore {
  private last?: number
  private next = 0
  private beat = 0
  private nextPulse = 0
  private tension = 0

  update(now: number, p: Listening, enabled: boolean) {
    if (!enabled || p.level === 9) {
      this.last = undefined
      this.beat = this.tension = 0
      return { gain: 0 }
    }
    const key = hash(p.seed, p.level, p.storey)
    const cell = scoreCell(p.seed, p.level, p.x, p.z)
    if (this.last === undefined) {
      this.next = now + (cell ? 2 : 9 + (key % 12))
      this.nextPulse = now
    }
    const dt = Math.max(0, Math.min(0.25, now - (this.last ?? now)))
    this.last = now
    this.tension += (Number(p.pursuit) - this.tension) * -Math.expm1(-dt / (p.pursuit ? 0.75 : 4.2))
    const pressure = this.tension
    const root = 55 * 2 ** (((key >>> 8) % 6) / 12)
    const gain = p.duck ? 0.19 : p.submerged ? 0.53 : 1
    // No proximity radar. The low rhythm enters only after a chase starts.
    let pulse
    if (pressure > 0.065 && now >= this.nextPulse) {
      this.nextPulse = now + 1.28 - pressure * (p.sprint ? 0.79 : 0.61)
      pulse = { hz: root, weight: pressure }
    }
    let note
    if (now >= this.next && !p.pursuit) {
      const index = this.beat++
      const phrase = index % 8
      const wet = p.level === 1 || p.submerged
      const industrial = [3, 4, 5, 6].includes(p.level)
      const palette = wet ? 1 : industrial ? 2 : p.hall || p.level === 10 ? 3 : 0
      const shift = cell?.[0] ?? 0
      const hz = 2 * root * 2 ** ((phrases[palette][phrase] + shift) / 12)
      const accent = hash(key, index, 737)
      note = {
        hz,
        first: phrase === 0,
        pan: ((accent % 201) - 100) * 0.003,
        span: p.hall ? 8.2 : wet ? 6.7 : 4.8,
        overtone: industrial ? 2.72 : wet ? 3.012 : 2.003,
        weight: (cell ? 1 : 0.73) * (1 - 0.74 * pressure),
      }
      const interval = p.sprint ? 1.68 : p.moving ? 2.38 : 3.46
      const rest = phrase === 7 ? (cell ? 6 : 19) + (accent % 12) : 0
      this.next = now + interval + 0.13 * (cell?.[1] ?? accent % 5) + rest
    }
    return { gain, pulse, note }
  }
}
