import { distance, type Point } from '../ai/navigation'
import {
  district,
  floorName,
  names,
  passageAt,
  wing,
  wingLocation,
  wingNames,
  type SpecialWing,
  type Link,
} from '../gen/routes'
import { sublevels } from '../gen/sublevels'
import { hash, SIZE, type Level } from '../gen/types'
import type { Floor, Task } from '../save/schema'
import { approach, type Plan } from './plan'
import { same, target } from './progress'
import type { survey } from './survey'

type Address = Pick<Floor, 'level' | 'storey'>
type Survey = ReturnType<typeof survey>
export type Lead = {
  action: string
  clue: string
  goal?: Point
  link?: Link
}

// Prioritize unfinished work on this level before another trip across levels.
// A seed breaks ties so the suggestion stays stable while crossing rooms.
function remaining(seed: number, p: Floor, status: Survey) {
  const unvisited = new Set(status.missingFloors)
  const options: Address[] = [
    ...names.map((_, level) => ({ level: level as Level, storey: 0 })),
    ...sublevels,
  ].filter((s) => unvisited.has(floorName(s.level, s.storey)) && !same(s, p))
  if (status.missingWings.length && (p.level || p.storey)) options.push({ level: 0, storey: 0 })
  const rank = (s: Address) =>
    (s.level === p.level ? 0 : 10) +
    Math.abs(s.storey - (s.level === p.level ? p.storey : 0)) +
    hash(seed, s.level, s.storey) / 4294967296
  return options.sort((a, b) => rank(a) - rank(b))[0]
}

// Only consider actual two-way connections. Change storeys one at a time,
// and return to the base before changing environments.
export function connection(seed: number, p: Floor, dest: Address) {
  const vertical = p.level === dest.level || p.storey !== 0
  const next = vertical
    ? p.storey + Math.sign((dest.level === p.level ? dest.storey : 0) - p.storey)
    : 0
  const level = vertical ? p.level : dest.level
  const i = Math.floor(p.x / SIZE),
    j = Math.floor(p.z / SIZE)
  let best: Link | undefined,
    score = Infinity
  function consider(x: number, z: number) {
    const l = passageAt(seed, x, z, p.level, p.storey)
    if (!l || l.kind === 'drop' || l.to !== level || (l.storey ?? p.storey) !== next) return
    const back = passageAt(seed, x, z, level, next)
    if (back?.to !== p.level || (back.storey ?? next) !== p.storey || back.kind !== l.kind) return
    const d = distance(p, approach(l))
    if (d < score) {
      best = l
      score = d
    }
  }
  if (vertical) {
    for (let x = i - 7; x <= i + 7; x++) for (let z = j - 7; z <= j + 7; z++) consider(x, z)
  } else {
    // Cross-level junctions are spaced one per five-room district.
    const u = Math.round(i / 5),
      v = Math.round(j / 5)
    for (let x = u - 6; x <= u + 6; x++)
      for (let z = v - 6; z <= v + 6; z++) {
        const q = district(seed, x, z)
        consider(q.x, q.z)
      }
  }
  return best
}

const landmarks: Record<SpecialWing, string> = {
  arcade: 'Look for a counter under a row of arches.',
  atrium: 'Two tiers of balconies overlook the floor.',
  manila: 'Look for a long table and a board covered in papers.',
  shafts: 'Watch for openings beside the centre aisle.',
  pitfield: 'Look for rows of pits. Stay on the perimeter.',
  colonnade: 'Cream bands wrap the square pillars.',
  shutters: 'Metal shutters line both sides of the aisle.',
  blackout: 'Red lamps break up the dark wallpaper.',
  showroom: 'Look for staggered partitions with cream trim.',
}

function missingWing(seed: number, p: Floor, missing: SpecialWing[]) {
  const i = Math.floor(p.x / SIZE),
    j = Math.floor(p.z / SIZE)
  let best: { id: SpecialWing; q: Point } | undefined
  function consider(id: SpecialWing, q?: Point) {
    if (q && (!best || distance(p, q) < distance(p, best.q))) best = { id, q }
  }
  for (let x = i - 5; x <= i + 5; x++)
    for (let z = j - 5; z <= j + 5; z++) {
      const id = wing(seed, x, z)
      if (id !== 'classic' && missing.includes(id))
        consider(id, { x: (x + 0.5) * SIZE, z: (z + 0.5) * SIZE })
    }
  if (!best) for (const id of missing) consider(id, wingLocation(seed, id))
  return best
}

const signs: Record<Link['kind'], string> = {
  stairs: 'Dust has been tracked across the steps.',
  ladder: 'The ladder rungs are worn smooth.',
  door: 'Look for a door with a worn latch.',
  wall: 'A draught slips through a wall seam.',
  vent: 'Something scraped the inside of a duct.',
  lift: 'Look for an elevator call panel.',
  drop: 'Look for a two-way passage.',
}
const floorLabel = (s: Address) => floorName(s.level, s.storey).split(' / ').at(-1)!

export function lead(
  seed: number,
  plan: Plan,
  t: Task,
  where: Floor,
  status: Survey,
  mode: string,
): Lead | undefined {
  const step = plan.steps[t.step]
  if (!step || mode === 'None') return
  const p = {
    ...where,
    x: (Math.floor(where.x / SIZE) + 0.5) * SIZE,
    z: (Math.floor(where.z / SIZE) + 0.5) * SIZE,
  }
  const surveying = step.door && status.left > 0
  const clear = mode === 'Clear'
  if (surveying && !p.level && !p.storey && status.missingWings.length) {
    const choice = missingWing(seed, p, status.missingWings)
    if (choice)
      return {
        action: 'Survey the ' + wingNames[choice.id] + '.',
        clue: landmarks[choice.id],
        goal: choice.q,
      }
  }
  const dest = surveying ? remaining(seed, p, status) : step
  if (!dest) return
  if (same(dest, p)) {
    const close = distance(p, step) < 21
    const area = close ? 'these rooms' : 'this floor'
    const action = step.door
      ? 'Search ' + area + ' for the unsealed exit.'
      : t.kind === 'Signal'
        ? 'Listen for ' + step.label + (close ? ' in these rooms.' : ' on this floor.')
        : 'Search ' +
          area +
          ' for ' +
          (t.kind === 'Deep descent' ? 'the service keycard' : step.label) +
          '.'
    const clue = step.door
      ? 'The lock has released. Look for a green panel.'
      : t.kind === 'Signal'
        ? 'Answer the ringing phone on the service stand.'
        : 'Look for a stand with an amber stripe.'
    return { action, clue, goal: step }
  }
  // Keep the validated crossing when coming from a completed stand. A detour
  // through a different floor can rejoin the search by another passage.
  const original = !surveying && target(plan, t.step, p)
  const link = original ? original.link : connection(seed, p, dest)
  const goal = original ? original.q : link && approach(link)
  const next = link ? { level: link.to, storey: link.storey ?? p.storey } : dest
  const vertical = next.level === p.level
  const action = surveying
    ? 'Survey ' +
      floorLabel(dest) +
      '.' +
      (clear && link && !same(next, dest) ? ' First reach ' + floorLabel(next) + '.' : '')
    : clear
      ? 'Find a passage to ' + floorLabel(next) + '.'
      : vertical
        ? next.storey > p.storey
          ? 'Find a way up one floor.'
          : 'Find a way down one floor.'
        : step.door
          ? 'Find a passage back to the exit floor.'
          : t.kind === 'Signal'
            ? 'Find a crossing to the next active line.'
            : 'The search for ' +
              (t.kind === 'Deep descent' ? 'the keycard' : step.label) +
              ' continues on another floor.'
  return {
    action,
    clue: link ? signs[link.kind] : 'Check the visited-floor directory.',
    goal,
    link,
  }
}
