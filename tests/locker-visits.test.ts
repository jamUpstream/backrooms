import { it, expect } from 'vitest'
import { Encounters, Entity, type Observer, type Kind } from '../src/entities/encounters'
import { distance, type Cell } from '../src/ai/navigation'
import { hash } from '../src/gen/types'
import { ventHeight } from '../src/props/lockers/placement'

function setup(kind: Kind, seed = 1) {
  const cell: Cell = {
    x: 0,
    z: 0,
    h: 4,
    solids: [{ x: 6, z: 10, w: 0.94, d: 1.76, h: 2, a: Math.PI / 2, shelter: 'locker' }],
    lamps: [],
    cuts: [],
  }
  const system = new Encounters({ level: 0, storey: 0, seed, tiles: new Map([['0,0', cell]]) })
  system.time = 11
  system.nextThreat = system.nextVisitor = system.nextWitness = Infinity
  const inside = { x: 6, z: 9.8 }
  const locker = { wait: { x: 6, z: 8.9 }, inside, face: 0 }
  const p: Observer = {
    ...inside,
    yaw: 0,
    pitch: 0,
    half: 1,
    eye: ventHeight,
    torch: false,
    hidden: true,
    crouch: true,
    step: false,
    click: false,
    sprint: false,
    locker,
  }
  const e = new Entity(kind, { x: 6, z: 3 }, 31)
  e.yaw = Math.PI
  system.list.push(e)
  function run(n: number) {
    for (let i = 0; i < n; i++) {
      const caught = system.update(p, 1 / 60)
      if (caught) throw Error('Caught during locker visit')
    }
  }
  return { e, system, cell, p, run }
}
const seeds = Array.from({ length: 100 }, (_, i) => i + 1)
const chosen = seeds.find((seed) => hash(seed ^ 0x1f047, 1, Math.round(600 + 47 * 9.8)) % 100 < 60)!
it('makes one seeded decision per occupancy, with no instant spawning', () => {
  const check = (seed: number) => {
    const { system, run } = setup('watcher', seed)
    run(2)
    return system.visits.active?.duration
  }
  const result = seeds.map(check)
  expect(result).toEqual(seeds.map(check))
  expect(result.filter(Boolean).length).toBeGreaterThan(30)
  expect(result.filter(Boolean).length).toBeLessThan(85)
  const { system, run } = setup('watcher', chosen)
  system.list = []
  run(600)
  expect(system.list).toHaveLength(0)
})
it('approaches from the aisle, peers in and vanishes while the compartment remains occupied', () => {
  const { system, e, p, run } = setup('watcher', chosen)
  run(6)
  expect(system.visits.active?.phase).toBe('approach')
  run(250)
  expect(system.visits.active?.phase).toBe('wait')
  expect(e.ventLook).toBe(1)
  expect(e.z).toBeCloseTo(7.85, 0)
  expect(Math.cos(e.yaw)).toBeCloseTo(-1)
  const stride = e.stride
  run(100)
  expect(e.stride).toBe(stride)
  expect(system.list).toContain(e)
  run(275)
  expect(system.list).not.toContain(e)
  expect(p.hidden).toBe(true)
})
it('lets the Bell and a grounded Listener linger, then walk away', () => {
  for (const kind of ['bell', 'listener'] as const) {
    const { system, e, run, p } = setup(kind, chosen)
    run(285)
    expect(system.visits.active?.phase).toBe('wait')
    const d = distance(e, p)
    run(525)
    expect(system.list).toContain(e)
    expect(distance(e, p)).toBeGreaterThan(d + 2)
    expect(system.visits.active).toBeUndefined()
  }
})
it('respects mercy, held previews, blocked aisles, other hiding spots and an early exit', () => {
  for (const flag of ['mercy', 'held', 'blocked', 'desk', 'off']) {
    const { system, cell, p, e, run } = setup('watcher', chosen)
    if (flag === 'mercy') system.grace = 50
    if (flag === 'held') e.test = 'hold'
    if (flag === 'blocked') cell.solids.push({ x: 6, z: 6, w: 11, d: 0.2, a: 0, h: 3 })
    if (flag === 'desk') p.locker = undefined
    if (flag === 'off') system.configure('off', false)
    run(60)
    expect(system.visits.active).toBeUndefined()
  }
  const { system, p, e, run } = setup('watcher', chosen)
  run(250)
  p.locker = undefined
  p.hidden = false
  run(75)
  expect(e.lockerGrace).toBeGreaterThan(e.age)
  expect(system.visits.active).toBeUndefined()
  expect(e.ventLook).toBe(0)
})
