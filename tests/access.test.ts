import { expect, it } from 'vitest'
import { Player, resolve } from '../src/player/player'
import { wingLocation, wing, wings, names } from '../src/gen/routes'
import { room } from '../src/gen/room'
import { SIZE, type Level } from '../src/gen/types'

it('refills exhausted resources and sustains long sprints even in Lights Out', () => {
  const player = new Player()
  player.keys.add('KeyW')
  player.keys.add('ShiftLeft')
  player.stamina = player.battery = 0
  player.exhausted = true
  player.developer = true
  expect([player.stamina, player.battery, player.exhausted]).toEqual([1, 1, false])
  player.torch = true
  for (let i = 0; i < 60 * 150; i++) player.update(1 / 60, [], () => true, false, false, true)
  expect(player.z).toBeLessThan(-640)
  expect([player.stamina, player.battery, player.exhausted, player.torch]).toEqual([
    1,
    1,
    false,
    true,
  ])
  player.developer = false
  for (let i = 0; i < 60 * 35; i++) player.update(1 / 60, [], () => true, false, false, true)
  expect(player.torch).toBe(false)
  expect(player.stamina).toBeLessThan(1)
})
it('lands on clear ground on all floors and in the requested wings on 100 seeds plus the showcase', () => {
  const check = (seed: number, level: Level, point: { x: number; z: number }) => {
    const r = room(seed, Math.floor(point.x / SIZE), Math.floor(point.z / SIZE), level)
    expect(
      r.solids.some((b) => resolve({ ...point }, b, 0.32)),
      JSON.stringify({ seed, level, point }),
    ).toBe(false)
    expect(
      r.cuts.some(
        (c) => !c.ceiling && Math.abs(c.x - point.x) < c.w / 2 && Math.abs(c.z - point.z) < c.d / 2,
      ),
    ).toBe(false)
  }
  for (const seed of [2417, ...Array.from({ length: 100 }, (_, i) => i)]) {
    names.forEach((_, l) => check(seed, l as Level, new Player()))
    for (const id of wings) {
      const point = wingLocation(seed, id)!
      expect(point).toBeDefined()
      expect(wing(seed, Math.floor(point.x / SIZE), Math.floor(point.z / SIZE))).toBe(id)
      check(seed, 0, point)
    }
  }
})
