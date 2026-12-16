import { reserved } from './halls/layout'
import { SIZE, type Level } from './types'
import {
  duct,
  ladderFace,
  floorSeed,
  mouth,
  nearest,
  passageAt,
  pit,
  openPit,
  STAIRS,
} from './routes'

export const approaches = {
  lift: 'Elevator',
  vent: 'Wall vent',
  stairwell: 'Level stairwell',
  upstairs: 'Stairs up',
  downstairs: 'Stairs down',
  climb: 'Ladder up',
  descend: 'Ladder down',
  pit: 'Stair pit',
  plunge: 'Open pit',
  winding: 'Switchback stairs',
  longLadder: 'Long ladder',
  longVent: 'Long vent',
} as const
export type Approach = keyof typeof approaches
export type Arrival = { x: number; z: number; yaw: number; pitch: number }
export function availableApproaches(level: Level) {
  return (Object.keys(approaches) as Approach[]).filter((k) => k !== 'pit' || level < 4)
}

// Find an actual entrance. Search the current floor outward by cell rings,
// skipping the entrance underfoot so a second click can show another example.
export function findApproach(
  seed: number,
  level: Level,
  storey: number,
  from: { x: number; z: number },
  kind: Approach,
) {
  const cx = Math.floor(from.x / SIZE),
    cz = Math.floor(from.z / SIZE),
    pattern = floorSeed(seed, storey)
  let best: Arrival | undefined,
    distance = Infinity
  function consider(i: number, j: number) {
    const link = passageAt(seed, i, j, level, storey)
    const x = i * SIZE + 3,
      z = j * SIZE
    let point: Arrival
    if (kind === 'pit') {
      if (reserved(seed, i, j) || link || level >= 4 || !pit(pattern, i, j)) return
      point = { x, z: z + STAIRS.z + 1.5, yaw: 0, pitch: -0.52 }
    } else if (kind === 'plunge') {
      const hole = openPit(seed, i, j, level, storey)
      if (!hole || ('fatal' in hole && hole.fatal)) return
      point = { x: i * SIZE + hole.x, z: z + hole.z + 2.27, yaw: 0, pitch: -0.77 }
    } else {
      if (!link) return
      const { side, offset } = link
      if (kind === 'lift') {
        if (link.kind !== 'lift') return
        point = { x, z: link.z + 4.86, yaw: 0, pitch: -0.19 }
      } else if (kind === 'vent' || kind === 'longVent') {
        if (link.kind !== 'vent' || (kind === 'longVent' && duct(link).length < 6)) return
        const m = mouth(link)
        point = { x: m.x, z: m.z + side * 2.03, yaw: side === 1 ? 0 : Math.PI, pitch: -0.58 }
      } else if (kind === 'climb' || kind === 'descend' || kind === 'longLadder') {
        if (
          link.kind !== 'ladder' ||
          (kind === 'longLadder'
            ? !link.extension
            : link.storey === undefined || offset > 0 !== (kind === 'climb'))
        )
          return
        const face = ladderFace(link)
        point = {
          x,
          z: link.z + face * 1.81,
          yaw: face === 1 ? 0 : Math.PI,
          pitch: offset > 0 ? 0.55 : -0.83,
        }
      } else if (kind === 'winding') {
        if (!link.returns) return
        const end = mouth(link)
        point = {
          x: end.x,
          z: end.z - side * 0.91,
          yaw: side === 1 ? Math.PI : 0,
          pitch: offset > 0 ? 0.23 : -0.49,
        }
      } else {
        if (link.kind !== 'stairs' || link.returns) return
        if (
          kind === 'stairwell'
            ? link.storey !== undefined
            : link.storey === undefined || offset > 0 !== (kind === 'upstairs')
        )
          return
        point = {
          x,
          z: mouth(link).z + side * 0.76,
          yaw: side === 1 ? 0 : Math.PI,
          pitch: offset > 0 ? 0.28 : -0.54,
        }
      }
      const active = nearest(seed, point.x, point.z, level, 22, storey)
      if (active?.x !== link.x || active.z !== link.z) return
    }
    const d = Math.hypot(from.x - point.x, from.z - point.z)
    if (d < distance && d > 2) {
      distance = d
      best = point
    }
  }
  consider(cx, cz)
  for (let r = 1; r <= 96 && distance > (r - 1) * SIZE; r++)
    for (let t = -r; t < r; t++) {
      consider(cx + t, cz - r)
      consider(cx + r, cz + t)
      consider(cx - t, cz + r)
      consider(cx - r, cz - t)
    }
  return best
}
