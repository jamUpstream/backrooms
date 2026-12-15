import { expect, it } from 'vitest'
import { Encounters, Entity, type Observer } from '../src/entities/encounters'
import { heading, distance, type Point } from '../src/ai/navigation'
import { type Rect } from '../src/gen/types'

function scene(solids: Rect[] = []) {
  const tile = { x: 0, z: 0, solids, lamps: [], cuts: [], h: 3 }
  const ai = new Encounters({ seed: 2417, level: 0, storey: 0, tiles: new Map([['0,0', tile]]) })
  ai.nextVisitor = ai.nextThreat = ai.nextWitness = ai.grace = Infinity
  const p: Observer = {
    x: 6,
    z: 6,
    yaw: 0,
    pitch: 0,
    half: 1,
    eye: 1.7,
    torch: false,
    sprint: true,
    crouch: false,
    hidden: false,
    click: false,
    step: false,
  }
  function listener(x: number, z: number, target: Point) {
    const e = new Entity('listener', { x, z }, 103 + ai.list.length)
    e.set('patrol')
    e.aim(target)
    e.yaw = heading(e, target)
    e.nextClimb = Infinity
    ai.list.push(e)
    return e
  }
  const tick = (seconds: number, hz = 40) => {
    for (let i = 0; i < seconds * hz; i++) {
      const prev = ai.list.map(({ x, z }) => ({ x, z }))
      ai.update(p, 1 / hz)
      for (const [j, e] of ai.list.entries()) {
        if (distance(prev[j], e) > 3.111 / hz || !ai.nav.clear(prev[j], e, e.form.radius))
          throw Error('invalid step')
        for (const o of ai.list.slice(0, j))
          if (distance(o, e) < o.form.radius + e.form.radius) throw Error('overlap')
      }
    }
  }
  return { ai, p, listener, tick }
}

it('replans when the sound moves within the same chase', () => {
  const { listener, p, tick } = scene()
  const a = listener(2, 6, p)
  p.step = true
  tick(0.65)
  p.z = 10
  tick(2.4)
  expect(distance(a, p)).toBeLessThan(0.95)
})
it('both hunters leave the old sound when the player sprints around the corner', () => {
  const { listener, p, tick } = scene([{ x: 6, z: 8, w: 2, d: 1, a: 0 }])
  const a = listener(2, 6, p),
    b = listener(10, 6, p)
  p.step = true
  tick(1.6)
  p.z = 10
  tick(3)
  expect(Math.max(distance(a, p), distance(b, p))).toBeLessThan(1.9)
})
it('passes a stationary hunter on the open side of a column', () => {
  const { listener, p, tick } = scene([{ x: 6, z: 4.6, w: 2.4, d: 1, a: 0 }])
  p.x = 10
  const a = listener(2, 6, p)
  const b = listener(6, 6, a)
  b.test = 'hold'
  p.step = true
  tick(4.5)
  expect(b.x).toBe(6)
  expect(distance(a, p)).toBeLessThan(0.95)
})
it.each([20, 60, 120])('passes head on at %i Hz', (hz) => {
  const { listener, tick } = scene()
  const a = listener(4.9, 6, { x: 10, z: 6 }),
    b = listener(7.1, 6, { x: 2, z: 6 })
  tick(4.5, hz)
  expect(a.x).toBeGreaterThan(7)
  expect(b.x).toBeLessThan(5)
})
it('backs out to pass when meeting inside a one-body doorway', () => {
  const { listener, tick } = scene([3.5, 8.5].map((z) => ({ x: 6, z, w: 1.4, d: 3, a: 0 })))
  const a = listener(4.9, 6, { x: 10, z: 6 }),
    b = listener(7.1, 6, { x: 2, z: 6 })
  tick(8)
  expect(a.x).toBeGreaterThan(7)
  expect(b.x).toBeLessThan(5)
})
