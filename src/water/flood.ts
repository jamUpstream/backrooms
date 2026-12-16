import { hash, type Level } from '../gen/types'
import { openPit, passageAt, pit, floorSeed, ceiling } from '../gen/routes'
import { type Flood, Waters, well } from './volumes'
export type Frequency = 'off' | 'rare' | 'normal'
export type Safety = { noSource?: boolean; chase: boolean; scene: boolean; hidden: boolean }
import { safeTime } from './safety'
export { safeTime, solvable } from './safety'
export function forecast(
  seed: number,
  l: Level,
  s: number,
  i: number,
  j: number,
  headroom: number,
): Flood {
  const code = hash(floorSeed(seed, s) ^ l ^ 0x7842, i, j)
  return {
    level: l,
    storey: s,
    x: i * 12 + 6,
    z: j * 12 + 6,
    time: 0,
    peak: Math.min(headroom - 0.8, 1 + (code % 201) / 100),
    rest: code & 8 ? 0.38 : 0,
    rise: 60 + ((code >>> 8) % 121),
  }
}
export function floodSafe(f: Flood, headroom: number) {
  return headroom - f.peak >= 0.79 && f.peak >= 1 && f.peak <= 3 && safeTime(f.peak, 0)
}
export class Floods {
  elapsed = 0
  due: number
  constructor(public water: Waters) {
    // Older developer saves may have a second water plane over a permanent basin.
    water.floods = water.floods.filter(
      (f) =>
        f.level !== 1 &&
        !well(water.seed, f.level, f.storey, Math.floor(f.x / 12), Math.floor(f.z / 12)),
    )
    this.due = this.interval(0)
  }
  private interval(n: number) {
    return (
      224 + (hash(this.water.seed ^ 0x50ae, this.water.level + n * 37, this.water.storey) % 335)
    )
  }
  start(x: number, z: number, h: number, force = false) {
    const { seed, level, storey, floods } = this.water,
      i = Math.floor(x / 12),
      j = Math.floor(z / 12)
    if (level === 1 || this.water.at(x, z)) return
    if (
      !force &&
      (level === 10 ||
        passageAt(seed, i, j, level, storey) ||
        openPit(seed, i, j, level, storey) ||
        (level < 4 && pit(floorSeed(seed, storey), i, j)))
    )
      return
    const room = Math.min(h, ceiling(floorSeed(seed, storey), i, j, level))
    const f = forecast(seed, level, storey, i, j, room)
    if (!floodSafe(f, room)) return
    const k = floods.findIndex(
      (a) => a.level === level && a.storey === storey && a.x === f.x && a.z === f.z,
    )
    if (k >= 0) floods.splice(k, 1)
    floods.push(f)
    if (floods.length > 64) floods.shift()
    this.due = this.elapsed + 470 + this.interval(floods.length)
    return f
  }
  tick(dt: number, x: number, z: number, h: number, mode: Frequency, blocked: Safety) {
    const { water } = this
    this.elapsed += dt
    for (const f of water.floods)
      if (f.level === water.level && f.storey === water.storey)
        f.time = Math.min(f.time + dt, f.rise + 244)
    if (
      mode === 'off' ||
      blocked.noSource ||
      blocked.chase ||
      blocked.hidden ||
      blocked.scene ||
      this.elapsed < this.due * (mode === 'rare' ? 2 : 1)
    )
      return
    return this.start(x, z, h)
  }
}
