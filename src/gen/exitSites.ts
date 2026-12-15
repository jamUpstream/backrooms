import { hash } from './types'

// The decorator and hall generators reserve the same original candidate cells.
export function* exitSites(seed: number) {
  for (let k = 0; k < 48; k++) {
    if (hash(seed ^ 0x43e71, k, -91) % 400 !== 0) continue
    const r = 15 + (hash(seed, k, 702) % 12)
    const a = (k * Math.PI) / 24
    yield { i: Math.round(Math.cos(a) * r), j: Math.round(Math.sin(a) * r) }
  }
}
export function reservedExit(seed: number, x: number, z: number) {
  const distance = Math.hypot(x, z)
  if (distance < 14 || distance > 27) return false
  for (const site of exitSites(seed)) if (site.i === x && site.j === z) return true
  return false
}
