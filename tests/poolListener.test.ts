import { it, expect } from 'vitest'
import { room } from '../src/gen/room'
import { Encounters, Entity, place, type Observer } from '../src/entities/encounters'
import { type Cell, distance } from '../src/ai/navigation'
import { surfacePoint, planClimb, advanceClimb } from '../src/ai/climb'
import { supported } from '../src/ai/poolListener'
const eye = (): Observer => ({
  x: 6,
  z: 10.95,
  yaw: 0,
  pitch: 0,
  half: 1,
  eye: 1.2,
  torch: false,
  crouch: false,
  step: false,
  sprint: false,
  click: false,
  hidden: false,
})
function system(tiles: Map<string, Cell>, seed = 2417, storey = 0) {
  const s = new Encounters({ seed, level: 1, storey, tiles })
  s.nav.sync()
  s.nextThreat = s.nextVisitor = s.nextWitness = Infinity
  s.time = 10
  return s
}
it('patrols above the water in every pool variant, including wall sweeps', () => {
  for (const floor of [0, 1, -1, 2, -2]) {
    let ticks = 0,
      high = 0,
      walls = 0,
      placed = 0,
      travel = 0
    for (let i = 1; i <= 8; i++) {
      const tiles = new Map<string, Cell>()
      for (let x = -3; x <= 3; x++)
        for (let z = -3; z <= 3; z++) tiles.set(x + ',' + z, room(i, x, z, 1, floor))
      const s = system(tiles, i, floor)
      const p = eye()
      p.yaw = i * 1.54
      const e = place(s.nav, p, 'listener', i * 123)
      if (!e) continue
      placed++
      expect(e.roof).toBeDefined()
      s.list = [e]
      for (let f = 0; f < 600 && s.list.length; f++) {
        const before = { x: e.x, z: e.z }
        s.update(p, 0.05)
        travel += distance(before, e)
        if (e.roof && !supported(s.nav, e, e.form.radius, e.roof)) throw Error('lost ceiling')
        if (e.roof || (e.climb && surfacePoint(e).y > 0.6)) high++
        if (e.climb && Math.abs(surfacePoint(e).angle - Math.PI / 2) < 0.05) walls++
        ticks++
      }
    }

    expect(placed).toBeGreaterThanOrEqual(6)
    expect(high / ticks).toBeGreaterThan(0.8)
    expect(travel).toBeGreaterThan(12)
    expect(walls).toBeGreaterThan(0)
  }
}, 30000)
it('takes off from a submerged bottom, follows the wall and finishes on the ceiling', () => {
  const s = system(
    new Map([
      [
        '0,0',
        {
          x: 0,
          z: 0,
          h: 3,
          lamps: [],
          cuts: [],
          solids: [{ x: 4, z: 1, w: 7, d: 0.2, h: 3, a: 0 }],
        },
      ],
    ]),
  )
  const e = new Entity('listener', { x: 4, z: 5 }, 73)
  e.climb = planClimb(s.nav, e, [])
  expect(e.climb).toBeDefined()
  expect(surfacePoint(e).y).toBeCloseTo(-0.5)
  let last = surfacePoint(e)
  for (let i = 0; i < 600 && e.climb; i++) {
    advanceClimb(e, 0.02, 2, false)
    if (!e.climb) break
    const q = surfacePoint(e)
    expect(Math.hypot(distance(q, last), q.y - last.y)).toBeLessThan(0.042)
    last = q
  }
  expect(e.roof).toBeCloseTo(2.96)
})
it('tracks splashes overhead, never catches in midair and lets a quiet player escape', () => {
  const s = system(new Map([['0,0', { x: 0, z: 0, h: 4, lamps: [], cuts: [], solids: [] }]]))
  const p = { ...eye(), x: 4, z: 9, step: true, sprint: true }
  const e = new Entity('listener', { x: 4, z: 2 }, 55)
  e.yaw = Math.PI
  s.list = [e]
  for (let i = 0; i < 80 && !e.drop; i++) {
    expect(s.update(p, 0.05)).toBeUndefined()
    if (!e.drop) expect(e.roof).toBeDefined()
  }
  expect(e.drop).toBeDefined()
  expect(distance(p, e)).toBeLessThan(3)
  p.z = e.z
  p.crouch = true
  p.step = p.sprint = false
  for (let i = 0; i < 40; i++) expect(s.update(p, 0.05)).toBeUndefined()
  expect(e.splash).toBe(true)
  expect(e.drop).toBeUndefined()
  expect(e.state).toBe('lost')
})
