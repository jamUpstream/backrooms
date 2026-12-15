import { expect, it } from 'vitest'
import { poolDepth, WATER_DEPTH } from '../src/gen/pool'
import { room } from '../src/gen/room'
import { duct, mouth, passageAt } from '../src/gen/routes'
import { M, SPAWN, SIZE } from '../src/gen/types'
import { Player } from '../src/player/player'
import { eye, Traversal } from '../src/player/travel'

it('places the pool bed and the standing camera half a metre below their dry positions', () => {
  const player = new Player()
  for (let seed = 0; seed < 100; seed++) {
    const r = room(seed, 0, 0, 1)
    const plane = r.boxes.find((b) => b.m === M.Water)!
    const floor = r.boxes.find((b) => b.m === M.Tile && b.w === SIZE && b.d === SIZE && b.y < 0)!
    expect(plane.y - floor.y).toBe(0.5)
    expect(poolDepth(seed, SPAWN.x, SPAWN.z)).toBe(0.5)
    expect(eye(player, seed, 1).y).toBeCloseTo(1.2)
    expect(eye(player, seed, 0).y).toBeCloseTo(1.7)
  }
})

it('keeps entrances and duct turns dry on different storeys and the central aisle flooded', () => {
  const types = new Set<string>()
  for (let seed = 0; seed < 100; seed++) {
    const storey = (seed % 5) - 2
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        const l = passageAt(seed, i, j, 1, storey)
        if (!l) continue
        types.add(l.kind)
        for (const b of [l, mouth(l), ...(l.kind === 'vent' ? duct(l) : [])]) {
          if (poolDepth(seed, b.x, b.z, storey) !== 0)
            throw Error(JSON.stringify({ seed, storey, l, b }))
        }
        expect(poolDepth(seed, i * SIZE + 6, j * SIZE + 6, storey)).toBe(WATER_DEPTH)
      }
  }
  for (const kind of ['stairs', 'vent', 'ladder', 'drop', 'lift', 'wall', 'door'])
    expect(types.has(kind), kind).toBe(true)
})
it('wades out and back without a camera jump, restoring dry footsteps at the landing', () => {
  const p = new Player(),
    walk = new Traversal()
  p.z = 7.3
  for (const key of ['KeyD', 'KeyA']) {
    p.keys.add(key)
    let peak = 0
    for (let i = 0; i < 200; i++) {
      const prev = eye(p, 2417, 1).y
      walk.update(p, 1 / 60, 2417, 1, [], () => true, false)
      const y = eye(p, 2417, 1).y
      peak = Math.max(peak, Math.abs(y - prev))
      if (key === 'KeyD' ? p.x >= 8 : p.x < 6.4) break
    }
    expect(peak).toBeLessThan(0.025)
    const dry = key === 'KeyD'
    expect(eye(p, 2417, 1).y).toBeCloseTo(dry ? 1.7 : 1.2)
    expect(p.immersion).toBe(dry ? 0 : 1)
    expect(p.wakeStrength > 0).toBe(!dry)
    p.keys.clear()
  }
  walk.update(p, 1 / 60, 2417, 1, [], () => true, false)
  expect(p.wakeStrength).toBe(0)
})
it('scales speed and sprint effort with immersion, respecting developer stamina', () => {
  const run = (depth: number, sprint = false, developer = false) => {
    const p = new Player()
    p.developer = developer
    p.keys.add('KeyW')
    if (sprint) p.keys.add('ShiftLeft')
    for (let i = 0; i < 120; i++) p.update(1 / 60, [], () => true, false, false, false, depth)
    return { distance: SPAWN.z - p.z, stamina: p.stamina, wake: p.wakeStrength }
  }
  expect(run(0).distance).toBeGreaterThan(run(0.25).distance)
  expect(run(0.25).distance).toBeGreaterThan(run(0.5).distance)
  expect(run(0.5).wake).toBeCloseTo(1.08)
  expect(run(0.5, true).distance).toBeLessThan(run(0).distance)
  expect(run(0.5, true).stamina).toBeLessThan(run(0, true).stamina)
  expect(run(0.5, true, true).stamina).toBe(1)
})
