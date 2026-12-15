import { expect, it } from 'vitest'
import { limits, Cadence, performanceSample } from '../src/settings/pacing'
import { Adaptive } from '../src/settings/quality'
import { Player } from '../src/player/player'
import { motionDoor, outsideEnds } from '../src/gen/exit'
import { fitting } from '../src/render/fittings'
import { meshRoom } from '../src/render/geometry'
import { room } from '../src/gen/room'

it('does not round a non-divisor frame cap down to a lower divisor', () => {
  for (const hz of [60, 120, 144, 200]) {
    for (const cap of limits) {
      const c = new Cadence()
      let count = 0
      for (let n = 0; n < hz * 10; n++) if (c.due((1000 * n) / hz, cap)) count++
      expect(Math.abs(count / 10 - Math.min(hz, cap || hz))).toBeLessThan(0.21)
    }
  }
  const governor = new Adaptive()
  let q = 2
  for (let i = 0; i < 80; i++) q = governor.sample(q, performanceSample(30, 30))
  expect(q).toBe(2)
  for (let i = 0; i < 80; i++) q = governor.sample(q, performanceSample(14, 30))
  expect(q).toBe(0)
  expect(governor.suggest).toBe(true)
})
it('rolls a separate stable ending in about one percent of outside outcomes', () => {
  let outside = 0,
    credits = 0
  for (let seed = 0; seed < 100000; seed++) {
    if (motionDoor(seed)) continue
    outside++
    if (outsideEnds(seed)) {
      credits++
      if (!outsideEnds(seed)) throw Error('Unstable ending')
    }
  }
  expect(credits / outside).toBeGreaterThan(0.008)
  expect(credits / outside).toBeLessThan(0.012)
})
it.each([7, 9])('drains one full dry sprint over %i seconds and recovers', (seconds) => {
  const player = new Player()
  player.sprintSeconds = seconds
  player.keys.add('KeyW')
  player.keys.add('ShiftLeft')
  let frames = 0
  while (!player.exhausted && frames < 720) {
    player.update(1 / 60, [], () => true, false)
    frames++
  }
  expect(Math.abs(frames / 60 - seconds)).toBeLessThan(0.04)
  player.keys.clear()
  for (let n = 0; n < 670; n++) player.update(1 / 60, [], () => true, false)
  expect(player.exhausted).toBe(false)
  expect(player.stamina).toBe(1)
})
it('builds finite fitting geometry and transfers one lighting direction per detail', () => {
  for (let k = 11; k <= 19; k++) {
    const mesh = fitting(k)
    const { position, normal } = mesh.attributes
    expect(position.count).toBeGreaterThan(100)
    expect(position.array.every(Number.isFinite)).toBe(true)
    expect(normal.array.every(Number.isFinite)).toBe(true)
    mesh.dispose()
  }
  for (const level of [0, 2, 3, 7] as const) {
    const cell = room(2417, 0, 0, level)
    const data = meshRoom(cell, [cell])
    expect(data.keys.length * 13).toBe(data.details.length)
  }
})
