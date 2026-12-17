import { hash } from '../gen/types'
import { names, wings } from '../gen/routes'
import { sublevels } from '../gen/sublevels'
import { names as extra } from '../entities/peekers/sites'
import type { Book, Entry } from '../save/schema'
export const roster: Record<string, string> = {
  drift: 'The Drift',
  lurker: 'The Lurker',
  undertow: 'The Undertow',
  swimmer: 'The Long Swimmer',
  watcher: 'The Watcher',
  listener: 'The Listener',
  wick: 'The Wick',
  bell: 'The Bell',
  dark: 'The Dark Thing',
  passerby: 'Passerby',
  sitter: 'Sitter',
  crawler: 'Ceiling Crawler',
  drifter: 'Lantern Drifter',
  echo: 'Echo',
  standing: 'The Standing Room',
  witness: 'The Witness',
  ...extra,
  puppet: 'Motion / Wanderer',
  pursuer: 'Motion / Pursuer',
}
const clues: Record<string, string> = {
  drift: 'It sinks as I draw near.',
  lurker: 'Something enormous passed below me.',
  undertow: 'The drain pulls. Swim away from the grate.',
  swimmer: 'It follows splashing. Float still or shine a light.',
  watcher: 'It stops while I keep it in sight.',
  listener: 'It turns towards footsteps. Stay quiet.',
  wick: 'It followed the flashlight. Switch it off.',
  bell: 'The two notes follow movement. Stand still.',
  dark: 'It kept to the dark. Look for a working lamp.',
  passerby: 'It keeps crossing the room.',
  sitter: 'It faces the wall.',
  crawler: 'A shadow moves over the lights.',
  drifter: 'The glow fades at close range.',
  echo: 'A second set of footsteps copies mine.',
  standing: 'It slips away at the edge of sight.',
  witness: 'Its head follows me across the room.',
  leaning: 'It keeps its distance.',
  peeker: 'It slides behind cover.',
  gripper: 'The fingers tighten before letting go.',
  under: 'Something cuts off the light under the furniture.',
  stretch: 'It waits in the dark. Keep it in sight.',
  skipper: 'It moves with the distortion. Break sight.',
  static: 'The outline breaks apart when watched.',
  duplicate: 'The extra object disappears when I turn away.',
  patch: 'The surface repairs itself.',
  smiler: 'The light makes it fade.',
  hunter: 'It closes in darkness. Keep the beam on it.',
  follower: 'It follows at a distance.',
  heavy: 'It listens for movement. Hide and stay still.',
  puppet: 'It walks in short, uneven steps.',
  pursuer: 'It follows in the dark. Hide or break sight.',
}
export const events = [
  'Ringing telephone',
  'A chair tipped over',
  'A carton fell',
  'Pressure valve burst',
  'A rush of wings',
  'A face at the lens',
  'Footsteps outside the locker',
  'The line went dead',
  'A fatal fall',
  'A smile filled the lens',
  'Flood warning',
  'Swim-through passage',
  'Air pocket',
]
export const specials = [
  'Flooded section',
  'Deep basin',
  'Vast hall',
  'Floating Castle',
  ...wings,
  'party',
  'market',
  'storage',
  'lounge',
  'plant',
  'waiting',
  'play',
  'tunnel',
]
export function once(rows: string[], id: string) {
  if (!rows.includes(id)) rows.push(id)
}
export function entry(rows: Entry[], id: string, picture: () => string) {
  let row = rows.find((e) => e.id === id)
  if (!row) {
    row = { id, picture: picture(), count: 0, caught: 0, facts: [] }
    rows.push(row)
  }
  return row
}
export function observe(
  b: Book,
  id: string,
  photo: () => string,
  isNew: boolean,
  study: boolean,
  state: string,
  ground = false,
) {
  const row = entry(b.actors, id, photo)
  if (!row.picture) row.picture = photo()
  if (isNew) row.count++
  if (study)
    once(
      row.facts,
      id === 'spindle'
        ? ground
          ? 'On the floor it can chase in light. Aim at its head.'
          : 'It grips the ceiling. Looking at it stops it.'
        : (clues[id] ?? 'It moves just beyond the light.'),
    )
  if (state === 'retreat') once(row.facts, 'I saw it retreat.')
  if (state === 'chase') once(row.facts, 'It pursued me.')
  return row
}
export function caught(b: Book, id: string) {
  const e = entry(b.actors, id, () => '')
  if (!e.count) e.count++
  e.caught++
}
export function description(seed: number, id: string) {
  const key = hash(seed, id.length, id.charCodeAt(0))
  const tone = [
    'The way back was hard to recognise.',
    'I kept to the edges.',
    'The far end seemed to repeat.',
    'Distance was hard to judge.',
  ][key % 4]
  const words = [
    'Yellow paper and damp carpet',
    'Tiled pools and reflected light',
    'Partitions and low ceilings',
    'Concrete bays and long sight lines',
    'Tall columns under sodium lights',
    'Hot pipes and service ducts',
    'Conduit and relay cabinets',
    'Abandoned desks and glass',
    'Repeating hotel corridors',
    'Rooms without working lights',
    'Empty streets and tall facades',
  ]
  const i = names.findIndex((n) => id.startsWith(n))
  return (
    (id === 'Motion'
      ? 'A miniature landscape moving frame by frame'
      : id === 'Outside'
        ? 'Open sky beyond the last door'
        : i >= 0
          ? words[i]
          : 'A break in the repeating rooms') +
    '. ' +
    tone
  )
}
export function completion(b: Book, finished: boolean, slips: number) {
  const floors = names.length + sublevels.length + 2 + specials.length
  const n =
    Math.min(floors, b.places.length) +
    b.actors.length +
    b.events.length +
    slips +
    b.goods.length +
    Number(finished)
  return Math.min(
    100,
    Math.floor((100 * n) / (floors + Object.keys(roster).length + events.length + 6 + 4 + 1)),
  )
}
