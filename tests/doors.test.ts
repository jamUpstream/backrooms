import { it, expect } from 'vitest'
import { blindDoor } from '../src/gen/joinery'
import { ajar } from '../src/gen/remnants'
import { passage } from '../src/gen/portals'
import { passageAt } from '../src/gen/routes'
import { locateExhibit } from '../src/gen/showcase'
import { M, type Room } from '../src/gen/types'
import { Player, resolve } from '../src/player/player'
import { Traversal } from '../src/player/travel'
import { TimberDoor, focusDoor, type DoorCue } from '../src/player/doors'
import { meshRoom } from '../src/render/geometry'
import { Deltas } from '../src/save/deltas'

const empty = (): Room => ({ x: 0, z: 0, h: 3, boxes: [], solids: [], cuts: [], lamps: [] })
const clear = { x: 6, z: 6 }
const quiet = () => {}
function mount(r: Room, changes = new Deltas(), seed = 1) {
  const angles: number[] = []
  const slab = r.boxes.find((b) => b.profile === 'woodLeaf')!
  const door = new TimberDoor(slab, seed, changes, '0/0/0/0', (_, angle) => angles.push(angle))
  return { door, angles, slab }
}
function framed(west = false, code = 0) {
  const r = empty()
  ajar(r, west, 5, code)
  return r
}
it('closes each seeded room opening on its frame and restores the same swung slab', () => {
  for (const west of [false, true])
    for (let code = 0; code < 8; code++) {
      const r = framed(west, code)
      const { door, slab, angles } = mount(r)
      const middle = west ? { x: 0.128, z: 5.61 } : { x: 5.61, z: 0.128 }
      expect(r.solids).toContain(slab)
      expect(resolve({ ...middle }, slab)).toBe(false)
      const rest = { ...slab }
      door.toggle(quiet)
      door.tick(1, clear, [], quiet, false)
      expect(resolve({ ...middle }, slab)).toBe(true)
      expect(slab.a).toBeCloseTo(west ? -Math.PI / 2 : 0)
      door.toggle(quiet)
      door.tick(1, clear, [], quiet, false)
      expect(slab).toEqual(rest)
      expect(angles.at(-1)).toBeCloseTo(0)
    }
})
it('keeps the false door and its lockset on one hinge, accessible only from the visible side', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const r = empty()
    blindDoor(r, 6, 6, yaw, 0x702b13, false)
    const pivots = Object.values(meshRoom(r, [r]).doors!)
    const { door } = mount(r)
    expect(pivots).toHaveLength(3)
    for (const pin of pivots) {
      expect(pin.timber).toBe(true)
      expect(pin.x).toBeCloseTo(door.pivot.x)
      expect(pin.z).toBeCloseTo(door.pivot.z)
    }
    const eye = (distance: number) => ({
      x: 6 + Math.sin(yaw) * distance,
      z: 6 + Math.cos(yaw) * distance,
      pitch: 0,
      yaw,
    })
    const wall = { x: 6, z: 6, w: 4, d: 0.2, a: yaw }
    const pick = (p: ReturnType<typeof eye>) => focusDoor([door], p, [door.slab, wall])
    expect(pick(eye(1.8))).toBe(door)
    expect(pick(eye(2.8))).toBeUndefined()
    expect(pick({ ...eye(-1), yaw: yaw + Math.PI })).toBeUndefined()
    expect(pick({ ...eye(1.3), yaw: yaw + Math.PI })).toBeUndefined()
    expect(focusDoor([door], eye(1.8), [{ ...wall, ...eye(1) }])).toBeUndefined()
    door.toggle(quiet)
    door.tick(1, eye(1.8), [], quiet, false)
    expect(door.open).toBe(true)
    expect(pick(eye(1.8))).toBe(door)
    expect(resolve(eye(0.15), wall)).toBe(true)
  }
})
it('pauses before a swing could hit the player and reverses away even on a long frame', () => {
  const { door, slab } = mount(framed())
  const player = { x: 5.6, z: 0.72 }
  door.toggle(quiet)
  door.tick(1, player, [], quiet, false)
  expect(door.blocked).toBe(true)
  expect(resolve({ ...player }, slab)).toBe(false)
  door.toggle(quiet)
  door.tick(1, player, [], quiet, false)
  expect(door.blocked).toBe(false)
  expect(door.open).toBe(true)
})
it('remounts the exact mid-swing angle, direction and endpoints from a sparse save', () => {
  let changes = new Deltas()
  let { door } = mount(framed(), changes)
  for (const open of [false, true]) {
    door.toggle(quiet)
    door.tick(0.31, clear, [], quiet, false)
    changes = new Deltas(JSON.parse(JSON.stringify(changes.snapshot())))
    const saved = mount(framed(), changes).door
    expect(saved.slab.a).toBeCloseTo(door.slab.a, 8)
    saved.tick(1, clear, [], quiet, false)
    expect(saved.moving).toBe(false)
    expect(changes.snapshot()).toHaveLength(1)
    door = mount(framed(), changes).door
    expect(door.open).toBe(open)
  }
})
it('blocks travel until opened, permits both crossings, and never closes on the seam', () => {
  const [i, j] = locateExhibit(2417, 'passageDoor')!.id.split(',').map(Number)
  const first = passageAt(2417, i, j, 0)!
  const owner = empty()
  passage(owner, first, M.Paper, 0xffeecc)
  const { door } = mount(owner)
  const back = empty()
  const second = passageAt(2417, i, j, first.to)!
  passage(back, second, M.Paper, 0xffeecc)
  expect(back.boxes.some((b) => b.timber)).toBe(false)
  for (const [r, link] of [
    [owner, first],
    [back, second],
  ] as const) {
    const l = { ...link, x: 3, z: 6 }
    const p = new Player()
    p.x = 3
    p.z = 6 + (l.side === 1 ? 1.94 : -1.5)
    p.yaw = l.side === 1 ? 0 : Math.PI
    p.keys.add('KeyW')
    const travel = new Traversal()
    const walk = () => {
      for (let n = 0; n < 120; n++) {
        const to = travel.update(
          p,
          1 / 60,
          2417,
          l.level,
          r.solids,
          () => true,
          false,
          l,
          door.open,
        )
        if (to !== undefined) return to
      }
    }
    if (door.open) {
      door.toggle(quiet)
      door.tick(1, p, [], quiet, false)
    }
    expect(focusDoor([door], p, r.solids)).toBe(door)
    const start = p.z
    expect(walk()).toBeUndefined()
    p.z = start
    door.toggle(quiet)
    door.tick(1, p, [], quiet, false)
    expect(walk()).toBe(l.to)
    door.toggle(quiet)
    door.tick(0.2, p, [], quiet, false)
    expect(door.open && door.blocked).toBe(true)
    door.toggle(quiet)
  }
})
it('respects mercy, lets a Listener knock, and gives warning before the Heavy pushes', () => {
  const { door } = mount(framed())
  const events: DoorCue[] = []
  const sound = (cue: DoorCue) => events.push(cue)
  door.toggle(quiet)
  door.tick(1, clear, [], quiet, false)
  const actor = {
    x: 5.57,
    z: -0.64,
    kind: 'listener',
    state: 'investigate',
    enemy: true,
    form: { radius: 0.35 },
  }
  door.tick(6, clear, [actor], sound, false)
  expect(events).toEqual([])
  door.tick(4, clear, [actor], sound, true, [{ x: 5.6, z: -0.21, a: 0, w: 2, d: 0.1 }])
  expect(events).toEqual([])
  door.tick(4, clear, [actor], sound, true)
  expect(events).toEqual(['knock'])
  const heavy = { ...actor, kind: 'watcher', species: 'heavy' }
  door.tick(10, clear, [], sound, true)
  door.tick(0.3, clear, [heavy], sound, true)
  expect(events).toEqual(['knock', 'knock'])
  expect(door.moving).toBe(false)
  for (let i = 0; i < 50; i++) door.tick(0.1, clear, [heavy], sound, true)
  expect(events.at(-1)).toBe('push')
  expect(door.open).toBe(true)
})

it('gives some false doors repeatable delayed knocks and leaves the rest quiet', () => {
  function listen(seed: number) {
    const r = empty()
    blindDoor(r, 3, 0, 0, 0x654312, true, seed)
    const { door } = mount(r, new Deltas(), seed)
    const heard: DoorCue[] = []
    door.toggle(quiet)
    door.tick(1, clear, [], quiet, false)
    for (let n = 0; n < 150; n++) door.tick(1 / 60, clear, [], (cue) => heard.push(cue), false)
    return heard
  }
  const sample = Array.from({ length: 32 }, (_, i) => listen(i))
  expect(sample.some((a) => !a.length)).toBe(true)
  expect(sample.some((a) => a.length === 1 && a[0] === 'knock')).toBe(true)
  expect(sample.map((_, i) => listen(i))).toEqual(sample)
})
