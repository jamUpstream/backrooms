import { expect, it } from 'vitest'
import { Navigation, distance } from '../src/ai/navigation'
import { floorName, names, passageAt, wing, wings } from '../src/gen/routes'
import { room } from '../src/gen/room'
import { SPAWN, type Level } from '../src/gen/types'
import { emptyBook, kinds, type Floor, type Task } from '../src/save/schema'
import { entry } from '../src/journal/book'
import { generate } from '../src/objectives/plan'
import { connection, lead } from '../src/objectives/lead'
import { clueRoom, fragment, RoomHints } from '../src/objectives/rooms'
import { floors, survey } from '../src/objectives/survey'
import { ObjectiveView } from '../src/render/objective'

const start: Floor = { ...SPAWN, level: 0, storey: 0 }
const status = survey(emptyBook())
const task: Task = { kind: 'Fuse chain', difficulty: 1, step: 0, hints: [] }

it('changes focus from a search to the real crossing, then a new search or survey', () => {
  for (const kind of kinds) {
    const plan = generate(2417, kind)
    const first = plan.steps[0]
    const current = { ...task, kind }
    expect(lead(2417, plan, current, start, status, 'Subtle')?.goal).toBe(first)
    current.step++
    const surveyDone = { ...status, left: 0, missingFloors: [], missingWings: [] }
    const crossing = lead(2417, plan, current, first, surveyDone, 'Clear')!
    expect(crossing.link).toEqual(first.link)
    expect(crossing.goal).toEqual(first.approach)
    expect(crossing.action).toContain(names[first.link!.to])
    const next = plan.steps[1]
    if (next.via) {
      const landing = { ...first, level: first.link!.to }
      expect(lead(2417, plan, current, landing, surveyDone, 'Subtle')?.link).toEqual(next.via.link)
    }
    expect(lead(2417, plan, current, next, surveyDone, 'Subtle')?.goal).toBe(next)
    current.step = plan.steps.length
    expect(lead(2417, plan, current, start, status, 'Clear')).toBeUndefined()
  }
})
it('uses reciprocal passages on detours and returns from sublevels one storey at a time', () => {
  for (let seed = 0; seed < 10; seed++) {
    for (let level = 0; level < names.length; level++) {
      const p = { ...start, level: level as Level, x: seed * 12 - 48, z: -63 }
      const dest = { level: ((level + 4) % names.length) as Level, storey: 0 }
      for (const storey of [-2, 0, 1]) {
        const s = { ...p, storey }
        const l = connection(seed, s, dest)!
        expect(l.kind).not.toBe('drop')
        expect(l.to).toBe(storey ? level : dest.level)
        expect(l.storey ?? 0).toBe(storey - Math.sign(storey))
        const back = passageAt(seed, Math.floor(l.x / 12), Math.floor(l.z / 12), l.to, l.storey)
        expect(back?.to).toBe(level)
        expect(back?.storey ?? 0).toBe(storey)
      }
    }
  }
})
it('retargets missing wings and named floors, releasing the exit only after the last discovery', () => {
  const plan = generate(2417, task.kind)
  const final = { ...task, step: 3 }
  const book = emptyBook()
  const visit = (id: string) => entry(book.places, id, () => '').count++
  const remaining = floorName(0, -1)
  for (const f of floors) if (f !== remaining) visit(f)
  for (let i = 0; i < wings.length; i++) {
    const a = lead(2417, plan, final, start, survey(book), 'Subtle')!
    const { x, z } = a.goal!
    const id = wing(2417, Math.floor(x / 12), Math.floor(z / 12))
    expect(survey(book).missingWings).toContain(id)
    expect(a).toEqual(
      lead(2417, plan, final, start, survey(JSON.parse(JSON.stringify(book))), 'Subtle'),
    )
    visit(id)
  }
  const last = lead(2417, plan, final, start, survey(book), 'Clear')!
  expect(last.link?.storey).toBe(-1)
  expect(last.action).toContain('The Icy Rooms')
  visit(remaining)
  const door = plan.steps.at(-1)!
  expect(lead(2417, plan, final, door, survey(book), 'Clear')?.goal).toBe(door)
})
it('selects isolated rooms per seed, with no markers or reminders in None', () => {
  for (const x of [-6, 4, 10])
    for (const z of [-2, 8]) {
      const rooms = [0, 1, 2, 3].map((n) => ({
        ...start,
        x: (x + (n % 2)) * 12,
        z: (z + (n >> 1)) * 12,
      }))
      const count = (mode: string) => rooms.filter((p) => clueRoom(2417, p, mode)).length
      expect(count('Subtle')).toBe(1)
      expect(count('Clear')).toBe(2)
      expect(count('None')).toBe(0)
    }
  expect(clueRoom(2417, start, 'Clear')).toBe(false)
  expect(lead(2417, generate(2417), task, start, status, 'None')).toBeUndefined()
})
it('checks loaded obstacles and suppresses dead ends, repeated cues and marks after a change', () => {
  const seed = 2417,
    plan = generate(seed, task.kind)
  const tiles = new Map()
  for (let i = -2; i <= 2; i++)
    for (let j = -4; j <= 0; j++) tiles.set(i + ',' + j, room(seed, i, j))
  const nav = new Navigation({ seed, level: 0, storey: 0, tiles })
  const p = { ...start, z: -15 }
  const hints = new RoomHints()
  const tick = (mode: string, active = true) =>
    hints.update(nav, plan, task, p, status, mode, 100, active)
  expect(tick('Clear', false)).toBeUndefined()
  expect(hints.spots).toHaveLength(0)
  expect(tick('Clear')).toMatch(/Fuse 1/)
  expect(hints.spots.length).toBeGreaterThan(0)
  for (const q of hints.spots) {
    expect(nav.clear(q, q, 0.49)).toBe(true)
    expect(distance(q, plan.steps[0])).toBeGreaterThan(6)
  }
  expect(tick('Clear')).toBeUndefined()
  const view = new ObjectiveView()
  const draw = (mode: string) => view.update(plan, 0, seed, p, mode, true, false, hints.spots)
  draw('Clear')
  expect(view.group.children[0].children.length).toBe(3)
  expect(tick('None')).toBeUndefined()
  expect(hints.spots).toHaveLength(0)
  draw('None')
  expect(view.group.children[0].children.length).toBe(1)
  expect(fragment(nav, p, { x: 6, z: -14 }, true)).toEqual([])
  const blocked = new Navigation({ seed, level: 0, storey: 0, tiles: new Map() })
  expect(fragment(blocked, p, plan.steps[0], true)).toEqual([])
})
