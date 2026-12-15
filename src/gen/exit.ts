import { exitSites } from './exitSites'
import { hash, SIZE, SPAWN } from './types'
import { room } from './room'
import { distance, Navigation } from '../ai/navigation'
import { refuge } from '../ai/refuge'

export type DoorSite = { x: number; z: number; i: number; j: number }

// North partition, with enough room to swing a leaf and align the eye.
// Test the actual seed's furniture, secondary trim and walkable perimeter.
export function doorSite(seed: number, i: number, j: number): DoorSite | undefined {
  const cell = room(seed, i, j)
  if (cell.cuts.length || cell.solids.some((s) => s.gate || s.duct || s.guard)) return
  const nav = new Navigation({
    seed,
    level: 0,
    storey: 0,
    tiles: new Map([[i + ',' + j, cell]]),
  })
  nav.sync()
  const z = j * SIZE + 0.13
  for (const wall of cell.solids) {
    if (wall.z !== j * SIZE || wall.a || wall.w < 1.63 || wall.d !== 0.2 || (wall.h ?? 0) < 2.26)
      continue
    for (const off of [0, -0.55, 0.55, -1.12, 1.12, -1.7, 1.7]) {
      const x = wall.x + off
      if (Math.abs(off) + 0.76 > wall.w / 2 || x - i * SIZE < 1.2 || x - i * SIZE > 10.8) continue
      if (
        cell.boxes.some(
          (b) =>
            b !== wall &&
            b.y - b.h / 2 < 2.2 &&
            b.y + b.h / 2 > 0.12 &&
            b.z + b.d / 2 > z - 0.029 &&
            b.z - b.d / 2 < z + 1.68 &&
            Math.abs(b.x - x) < 0.69 + b.w / 2,
        )
      )
        continue
      const near = { x, z: z + 0.74 },
        approach = { x, z: z + 2.1 },
        aisle = { x: i * SIZE + 6, z: j * SIZE + 0.84 }
      if (
        nav.clear(near, approach, 0.67, 0, 2.1) &&
        nav.clear(near, aisle, 0.29) &&
        nav.ground(near) === 0 &&
        nav.ground(approach) === 0
      )
        return { x, z, i, j }
    }
  }
}

export function rareExit(seed: number, debug = false) {
  // Independent channels keep room generation and visit order out of the rolls.
  const sites = debug
    ? Array.from({ length: 48 }, (_, k) => ({
        i: k === 0 ? 0 : ((k - 1) % 7) - 3,
        j: k === 0 ? 0 : -1 - Math.floor((k - 1) / 7),
      }))
    : exitSites(seed)
  for (const { i, j } of sites) {
    const site = doorSite(seed, i, j)
    if (site && (debug || distance(site, SPAWN) >= 150)) return site
  }
}

export function exitReturn(seed: number, site: DoorSite) {
  return refuge({ seed, level: 0, storey: 0 }, site, [], 0x619e, 101)
}

export type Outcome = 'mixed' | 'outside' | 'motion'
export function motionDoor(seed: number, outcome: Outcome = 'mixed') {
  return outcome === 'motion' || (outcome === 'mixed' && hash(seed ^ 217, 91, 734) % 4 === 0)
}

// Independent of placement, destination, and visit order. Only applied on the outside branch.
export function outsideEnds(seed: number) {
  return hash(seed ^ 0x77359, 825, -311) % 100 === 0
}
