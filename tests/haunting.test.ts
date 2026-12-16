import { it, expect } from 'vitest'
import { Body } from 'cannon-es'
import { Physics } from '../src/physics/scene'
import { topple, PropEvents } from '../src/sequences/props'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { Navigation } from '../src/ai/navigation'
import type { World } from '../src/render/world'
import { Telephone, lineAudio } from '../src/audio/telephone'
import { move, Player } from '../src/player/player'

function exhibit(key: 'parcels' | 'truck' | 'chair' | 'telephone') {
  const p = locateExhibit(2417, key)!
  const [x, z] = p.id.split(',').map(Number)
  const r = room(2417, x, z, p.level)
  const sim = new Physics(2417, p.level)
  const solids = r.solids.filter((b) => b.mobile === undefined)
  const props = sim.mount(x, z, solids, r.loose)
  const tile = {
    ...r,
    solids,
    moving: { props, moveReceiver: () => {} },
    phone: r.loose?.find((p) => p.kind === 'telephone'),
  }
  const world = {
    seed: 2417,
    level: 0,
    storey: 0,
    tiles: new Map([[p.id, tile]]),
  } as unknown as World
  const nav = new Navigation(world)
  nav.sync()
  return { p, r, props, world, nav, sim }
}

it('waits for a clear view and tips the little chair once, releasing its ball', () => {
  const { p, sim, world, nav, props } = exhibit('chair')
  const event = new PropEvents()
  const chair = props.find((p) => p.spec.kind === 'chair')!
  const ball = props.find((p) => p.spec.kind === 'ball' && p.spec.size === 0.09)!
  let count = 0
  for (let i = 0; i < 360; i++) {
    if (
      event.update(
        1 / 60,
        world,
        i < 60 ? { ...p, yaw: p.yaw + Math.PI } : p,
        nav,
        i >= 60 || i < 30,
      )
    )
      count++
    if (i < 60) expect(chair.body.sleepState).toBe(Body.SLEEPING)
    sim.step(1 / 60, p, p)
  }
  expect(count).toBe(1)
  expect(Math.abs(chair.body.quaternion.w)).toBeLessThan(0.85)
  expect(ball.body.position.y).toBeCloseTo(0.047, 2)
})

it('tips a rotated visitor chair and settles it on its side', () => {
  const sim = new Physics(2417, 7)
  const [chair] = sim.mount(
    0,
    0,
    [],
    [{ kind: 'visitor', x: 6, y: 0, z: 6, size: 1, yaw: Math.PI / 2 }],
  )
  topple(chair)
  const p = { x: 5, z: 6 }
  for (let i = 0; i < 360; i++) sim.step(1 / 60, p, p)
  expect(Math.abs(chair.body.quaternion.w)).toBeLessThan(0.85)
  expect(chair.body.position.x).toBeGreaterThan(6.25)
  expect(chair.body.sleepState).toBe(Body.SLEEPING)
})

it.each(['parcels', 'truck'] as const)('moves the labelled cartons separately in %s', (key) => {
  const { p, sim, r, props } = exhibit(key)
  const boxes = props.filter((p) => p.spec.kind === 'carton')
  expect(boxes.length).toBeGreaterThanOrEqual(key === 'parcels' ? 3 : 2)
  for (const box of boxes) {
    const parts = r.boxes.filter((b) => b.mobile === props.indexOf(box))
    expect(parts.length).toBeGreaterThanOrEqual(3)
    expect(box.body.aabb.upperBound.y).toBeCloseTo(parts[0].y + parts[0].h / 2)
  }
  const top = boxes.at(-1)!

  topple(top)
  for (let i = 0; i < 360; i++) sim.step(1 / 60, p, p)

  expect(top.body.position.z).toBeGreaterThan(top.spec.z + 0.42)
  expect(top.body.aabb.lowerBound.y).toBeCloseTo(0, 1)
  expect(top.body.sleepState).toBe(Body.SLEEPING)
  expect(boxes[0].body.position.z).not.toBeCloseTo(top.body.position.z, 1)
})

it('lets a walking player brush the load off the hand truck without crossing the frame', () => {
  const { r, props, sim } = exhibit('truck')
  const [box] = props.filter((p) => p.spec.kind === 'carton')
  const solids = r.solids.filter((b) => b.mobile === undefined && !b.supportOnly)
  const player = { x: box.spec.x - 1, z: box.spec.z + 0.095 }
  for (let i = 0; i < 180; i++) {
    const before = { ...player }
    if (i < 50) move(player, 1.88 / 60, 0, solids, () => true)
    sim.step(1 / 60, before, player)
  }
  expect(box.body.position.x).toBeGreaterThan(box.spec.x + 0.4)
  expect(box.body.aabb.lowerBound.y).toBeCloseTo(0.002, 2)
})

it('wakes the top carton when a support slides away', () => {
  const { sim, p, props } = exhibit('parcels')
  const [, base, top] = props.filter((p) => p.spec.kind === 'carton')
  base.body.wakeUp()
  base.body.velocity.z = -5

  for (let i = 0; i < 300; i++) sim.step(1 / 60, p, p)

  expect(top.body.position.y).toBeLessThan(0.4)
})

it('slides a freestanding warehouse crate under sustained pressure', () => {
  const sim = new Physics(2417, 4)
  const [crate] = sim.mount(0, 0, [], [
    { kind: 'crate', x: 6, y: 0, z: 6, size: 1, dimensions: [1.37, 0.86, 1.18] },
  ])
  const p = { x: 6, z: 7 }
  for (let i = 0; i < 60; i++) {
    const before = { ...p }
    p.z -= 1.88 / 60
    sim.step(1 / 60, before, p)
  }
  expect(crate.body.position.z).toBeLessThan(5.75)
  expect(crate.body.position.z).toBeGreaterThan(4)
  expect(crate.body.position.z).toBeLessThan(p.z - 0.58)
})

it('rings only within earshot, requires reach and clear access, and disconnects on timeout', () => {
  const { world, p, props } = exhibit('telephone')
  const lifts: number[] = []
  const tile = [...world.tiles.values()][0]
  tile.moving.moveReceiver = (y) => lifts.push(y)
  const ctx = {
    currentTime: 0,
    createPanner: () => ({ positionX: {}, positionZ: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({ connect() {}, start() {}, stop() {} }),
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
  }
  const phone = new Telephone(ctx as unknown as AudioContext, {} as GainNode, {} as GainNode)
  const player = Object.assign(new Player(), p)
  const at = props.find((p) => p.spec.kind === 'telephone')!.spec
  player.z += 21
  phone.update(world, player)
  player.z = p.z
  ctx.currentTime = 0.21
  expect(phone.active).toBe(false)
  phone.update(world, player)
  expect(phone.reachable({ ...p, z: p.z + 2 }, [])).toBe(false)
  expect(phone.reachable(p, [{ x: at.x, z: at.z + 0.5, w: 2, d: 0.1, a: 0.2 }])).toBe(false)
  expect(phone.reachable(p, [])).toBe(true)
  phone.answer()
  expect(phone.reachable(p, [])).toBe(false)
  ctx.currentTime = 1
  phone.update(world, player)
  expect(lifts.at(-1)).toBeCloseTo(0.19)
  ctx.currentTime = 3.3
  phone.update(world, player)
  expect(lifts.at(-1)).toBe(0)
  expect(phone.active).toBe(false)
  ctx.currentTime = 50
  phone.update(world, player)
  expect(phone.active).toBe(false)
  ctx.currentTime = 180
  phone.update(world, player)
  expect(phone.reachable(p, [])).toBe(true)
  ctx.currentTime = 199
  phone.update(world, player)
  expect(phone.active).toBe(false)
})

it.each(['buzz', 'laugh'] as const)(
  'generates a finite audible %s with a closing click and silent tail',
  (kind) => {
    const data = lineAudio(kind)
    const rms = (a: number, b: number) =>
      Math.sqrt(data.slice(a * 22050, b * 22050).reduce((v, s) => v + s * s, 0) / ((b - a) * 22050))
    expect(rms(0.4, 2.5)).toBeGreaterThan(0.015)
    expect(rms(2.8, 2.88)).toBeGreaterThan(0.03)
    expect(rms(2.97, 3)).toBe(0)
    expect(data.every((v) => Math.abs(v) < 1)).toBe(true)
  },
)
