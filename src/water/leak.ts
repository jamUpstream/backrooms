import { hash, M, random, SIZE, type Room } from '../gen/types'

// The same site is reconstructed by the chunk worker after a save or unload.
// Use a ceiling joint with enough uninterrupted space for the entire fall.
export function leakSite(seed: number, room: Room) {
  const { x, z, h, boxes, cuts, lamps } = room
  const lid = boxes.find((b) => !b.h && b.y === h && b.w === SIZE && b.d === SIZE)
  if (!lid) return
  const code = hash(seed ^ 0x73ac ^ (room.level ?? 0), x, z)
  const rng = random(code)
  for (let n = 0; n < 32; n++) {
    const step = n < 10 ? 7 : 15
    const px = lid.x + 0.6 * (Math.floor(rng() * step) - (step - 1) / 2)
    const pz = lid.z + 0.6 * (Math.floor(rng() * step) - (step - 1) / 2)
    if (cuts.some((b) => Math.abs(px - b.x) < b.w / 2 + 0.6 && Math.abs(pz - b.z) < b.d / 2 + 0.6))
      continue
    const blocked = boxes.some((b) => {
      if (b === lid || (b.y <= 0 && !b.h)) return false
      const dx = px - b.x,
        dz = pz - b.z
      const pitch = b.pitch ?? 0
      const depth = Math.abs(b.d * Math.cos(pitch)) + Math.abs(b.h * Math.sin(pitch))
      const c = Math.cos(b.a),
        s = Math.sin(b.a)
      return (
        Math.abs(dx * c - dz * s) < b.w / 2 + 0.53 && Math.abs(dx * s + dz * c) < depth / 2 + 0.53
      )
    })
    if (blocked) continue
    const light = lamps.reduce((a, l) => a + l.power / (2 + (l.x - px) ** 2 + (l.z - pz) ** 2), 0)
    return {
      x: px,
      z: pz,
      y: h - (lid.m === M.Ceiling ? 0.011 : 0.002),
      code,
      light: Math.min(1, 0.09 + light * 0.73),
    }
  }
}
export type LeakSite = NonNullable<ReturnType<typeof leakSite>>

// Independent intermittent sources along the joint. Solve from flood time so
// pausing, loading and changing graphics quality cannot move the leak.
export function dripAt(site: LeakSite, time: number, surface: number, lane: number) {
  const rng = random(hash(site.code, lane, 52))
  const period = 1.46 + rng() * 0.73
  const start = lane === 0 ? 0 : 0.32 + lane * 0.78 + rng() * 0.56
  if (time < start) return
  const cycle = Math.floor((time - start) / period)
  const jitter = random(hash(site.code, cycle, lane))
  const age = time - start - period * cycle - 0.19 * jitter()
  if (age <= 0) return
  const offset = lane === 0 ? 0 : (rng() - 0.5) * 0.38
  const x = site.x + offset,
    z = site.z + (rng() - 0.5) * 0.022
  const size = 0.0032 + 0.0031 * jitter()
  const fall = age - 0.145
  const distance = site.y - surface
  const flight = Math.sqrt(Math.max(0, distance) / 4.905)
  const impact = fall - flight
  if (impact > 0.43 || distance < 0.04) return
  const elapsed = Math.min(flight, Math.max(0, fall))
  const drop = 4.905 * elapsed * elapsed
  const length = Math.min(distance / 2, size * (1.3 + elapsed * 9)) * Math.min(1, age / 0.13)
  return {
    x: x + (jitter() - 0.5) * elapsed * 0.06,
    z: z + (jitter() - 0.5) * elapsed * 0.045,
    y: Math.max(surface + length, site.y - drop - length),
    size,
    length,
    impact,
  }
}
