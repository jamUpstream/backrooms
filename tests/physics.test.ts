import { expect, it } from 'vitest'
import { Physics } from '../src/physics/scene'
import type { LooseKind, Loose } from '../src/gen/loose'
import { room } from '../src/gen/room'
import { meshRoom } from '../src/render/geometry'
import { Body } from 'cannon-es'

function spec(kind: LooseKind, x = 6, z = 6): Loose {
  return { kind, x, z, y: 0.002, size: kind === 'ball' ? 0.292 : 1 }
}
function walk(sim: Physics, speed = 1.88, rate = 60, x = 6, start = 7, seconds = 1) {
  let z = start
  for (let i = 0; i < rate * seconds; i++) {
    const next = z - speed / rate
    sim.step(1 / rate, { x, z }, { x, z: next })
    z = next
  }
}
function rest(sim: Physics, seconds = 10) {
  walk(sim, 0, 60, 6, 7, seconds)
}
it('rolls away from the player, rebounds against a wall in the next room and settles', () => {
  const sim = new Physics(2417, 7)
  const [p] = sim.mount(0, 0, [], [spec('ball', 6, 0.53)])
  sim.mount(0, -1, [{ x: 6, z: -1, w: 4, d: 0.18, a: 0 }])
  walk(sim, 1.88, 60, 6, 1.53, 0.5)
  expect(p.body.position.z).toBeLessThan(0.5)
  expect(Math.abs(p.body.angularVelocity.x)).toBeGreaterThan(2)
  let crossed = false,
    bounced = false
  for (let i = 0; i < 120; i++) {
    sim.step(1 / 60, { x: 6, z: 1.1 }, { x: 6, z: 1.1 })
    if (p.body.position.z < 0) crossed = true
    if (p.body.velocity.z > 0) bounced = true
    expect(p.body.position.z).toBeGreaterThan(-0.8)
  }
  expect(crossed && bounced).toBe(true)
  rest(sim)
  expect(p.body.sleepState).toBe(Body.SLEEPING)
  expect(p.body.position.y).toBeCloseTo(0.148, 2)
})
it('transfers momentum to another ball and hits harder when sprinting', () => {
  const hit = (speed: number) => {
    const sim = new Physics(4, 3)
    const [a, b] = sim.mount(0, 0, [], [spec('ball'), spec('ball', 6, 4.96)])
    walk(sim, speed, 120, 6, 7, 0.84 / speed)
    const velocity = -a.body.velocity.z
    rest(sim, 0.6)
    expect(b.body.position.z).toBeLessThan(4.9)
    return velocity
  }
  expect(hit(4.45)).toBeGreaterThan(hit(1.88))
})
it.each([
  'chair',
  'visitor',
  'case',
  'boot',
  'bucket',
  'clock',
  'birdhouse',
  'telephone',
  'cone',
  'carton',
  'television',
] as const)('responds to bump and settles on the floor: %s', (kind) => {
  const sim = new Physics(42, 0)
  const [p] = sim.mount(0, 0, [], [spec(kind)])
  walk(sim, 1.88)
  rest(sim)
  p.body.updateAABB()
  expect(p.body.position.z).toBeLessThan(5.7)
  expect(p.body.aabb.lowerBound.y).toBeCloseTo(0, 1)
  expect(p.body.sleepState).toBe(Body.SLEEPING)
  if (!['television', 'carton'].includes(kind))
    expect(Math.abs(p.body.quaternion.w)).toBeLessThan(0.86)
})
it('keeps the seeded ball and all its fittings in one batch and removes its old baked shadow', () => {
  const r = room(2417, 0, 0, 7)
  const b = meshRoom(r, [r])
  expect(r.loose?.some((p) => p.kind === 'ball')).toBe(true)
  expect(Object.keys(b.bodies!).length).toBeGreaterThanOrEqual(2)
  const i = Math.floor((7.16 * 128) / 12) * 128 + Math.floor((5.48 * 128) / 12)
  expect(b.contacts[i]).toBe(0)
})

it('keeps pushes consistent across render rates and stays still on a near miss', () => {
  const run = (rate: number, x: number) => {
    const sim = new Physics(2417, 7)
    const [p] = sim.mount(0, 0, [], [spec('ball')])
    walk(sim, 1.88, rate, x)
    return p.body.position.z
  }
  expect(run(30, 6)).toBeCloseTo(run(144, 6), 1)
  expect(run(60, 6.43)).toBe(6)
})

it('lets the chair spill its ball and reports separate contact sounds', () => {
  const sim = new Physics(2417, 7)
  const [chair, ball] = sim.mount(
    0,
    0,
    [],
    [spec('chair'), { ...spec('ball', 6.052, 6.043), size: 0.09, y: 0.303 }],
  )
  const heard = new Set<string>()
  for (let i = 0; i < 300; i++) {
    const z = Math.max(6.31, 7 - (i * 1.88) / 60)
    sim.step(1 / 60, { x: 6, z }, { x: 6, z: Math.max(6.31, z - 1.88 / 60) }, (kind) =>
      heard.add(kind),
    )
  }
  expect(heard.has('chair')).toBe(true)
  expect(ball.body.position.y).toBeCloseTo(0.047, 2)
  expect(Math.abs(chair.body.quaternion.w)).toBeLessThan(0.85)
})

it('removes bodies with their streamed room and regenerates the seed pose', () => {
  const sim = new Physics(2417, 7)
  const [p] = sim.mount(0, 0, [], [spec('ball')])
  walk(sim)
  sim.unload(0, 0)
  expect(p.body.world).toBeNull()
  const [fresh] = sim.mount(0, 0, [], [spec('ball')])
  rest(sim, 1)
  expect(fresh.body.position.z).toBe(6)
  expect(fresh.body.sleepState).toBe(Body.SLEEPING)
})

it('matches the chair pivots and directions in rotated office plans', () => {
  const directions = new Set<number>()
  for (let i = -6; i < 7; i++)
    for (let j = -6; j < 7; j++) {
      const r = room(2417, i, j, 7)
      for (const [id, p] of (r.loose ?? []).entries()) {
        if (p.kind !== 'visitor') continue
        const seat = r.boxes.find((b) => b.mobile === id && b.profile === 'upholstery')!
        expect(p.x).toBeCloseTo(seat.x)
        expect(p.z).toBeCloseTo(seat.z)
        expect(p.yaw).toBeCloseTo(seat.a)
        directions.add(p.yaw!)
      }
    }
  expect(directions.size).toBe(4)
})

it('retains collision with a tall cabinet pinned against a wall', () => {
  const sim = new Physics(1, 7)
  sim.mount(0, 0, [{ x: 6, z: 5.7, w: 3, d: 0.19, a: 0 }], [spec('telephone')])
  const player = { x: 6, z: 7 }
  for (let i = 0; i < 120; i++) {
    const before = { ...player }
    player.z -= 1.88 / 60
    sim.step(1 / 60, before, player)
  }
  expect(player.z).toBeGreaterThan(6.12)
  const before = { ...player }
  player.z += 0.02
  sim.step(1 / 60, before, player)
  expect(player.z).toBeGreaterThan(before.z)
})
