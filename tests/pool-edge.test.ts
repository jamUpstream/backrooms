import { it, expect } from 'vitest'
import { Player } from '../src/player/player'
import { Traversal } from '../src/player/travel'
import { Swim } from '../src/player/swim/controller'
import { Waters, site } from '../src/water/volumes'

const loaded = () => true

it('keeps the eye above the water when walking into a basin and climbing out', () => {
  for (const storey of [-2, -1, 0, 1, 2]) {
    const water = new Waters(2417, 1, storey)
    const w = site(2417, 1, storey)
    for (const dt of [1 / 30, 1 / 120])
      for (const [u, v, yaw] of [
        [-3, -5.2, Math.PI],
        [5.2, 1, Math.PI / 2],
        [0, 5.2, 0],
      ]) {
        const p = new Player(),
          swim = new Swim(),
          travel = new Traversal()
        p.x = w.x + u
        p.z = w.z + v
        p.yaw = yaw
        p.keys.add('KeyW')
        let previous = 1.2
        const tick = () => {
          if (!swim.update(dt, p, water, [], loaded))
            travel.update(p, dt, water.seed, 1, [], loaded, false, undefined, false, storey)
          const y = swim.y ?? travel.pose(p, water.seed, 1, undefined, storey).y
          if (Math.abs(y - previous) > 3 * dt + 0.011 || y < 0)
            throw Error(JSON.stringify({ storey, u, v, dt, y, previous }))
          previous = y
        }
        for (let t = 0; t < 1.55; t += dt) tick()
        expect(swim.active).toBe(true)
        p.yaw += Math.PI
        p.swimUp = true
        for (let t = 0; t < 2.3; t += dt) tick()
        expect(swim.active).toBe(false)
        expect(previous).toBeCloseTo(1.2, 2)
      }
  }
})

it('stops a diver at the deep wall, stair riser and ladder without forcing them up', () => {
  const water = new Waters(2417, 1, -1)
  const w = site(2417, 1, -1)
  for (const [u, v, yaw] of [
    [3.7, 1, -Math.PI / 2],
    [-3, -3.6, 0],
    [0, 3.32, Math.PI],
  ]) {
    const p = new Player(),
      swim = new Swim()
    p.x = w.x + u
    p.z = w.z + v
    p.yaw = yaw
    p.keys.add('KeyW')
    p.keys.add('ControlLeft')
    swim.y = -w.depth + 0.26
    for (let i = 0; i < 100; i++) swim.update(1 / 60, p, water, [], loaded)
    expect(swim.y).toBeCloseTo(-w.depth + 0.26, 4)
    expect(swim.diving).toBe(true)
    expect(water.sample(p.x, p.z, swim.y, 0.24).floor).toBe(-w.depth)
  }
})
