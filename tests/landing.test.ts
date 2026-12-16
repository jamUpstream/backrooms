import { it, expect } from 'vitest'
import { landingDoor } from '../src/gen/elevator'
import { room } from '../src/gen/room'
import { findApproach } from '../src/gen/approach'
import { passageAt } from '../src/gen/routes'
import { SPAWN } from '../src/gen/types'
import { Traversal } from '../src/player/travel'
import { Player } from '../src/player/player'
import { LensSpray, lensWidth, lensHeight } from '../src/water/spray'
import { synthWater, type WaterSound } from '../src/audio/water/surf'

it('keeps the elevator closed until called, protects the sill, then closes behind a rider', () => {
  const seed = 2417,
    at = findApproach(seed, 0, 0, SPAWN, 'lift')!
  const i = Math.floor(at.x / 12),
    j = Math.floor(at.z / 12)
  const l = passageAt(seed, i, j, 0)!
  const r = room(seed, i, j, 0),
    p = Object.assign(new Player(), at),
    travel = new Traversal()
  const tick = (n: number) => {
    let cross
    for (let t = 0; t < n; t++)
      cross = travel.update(p, 1 / 60, seed, 0, r.solids, () => true, false, l, true) ?? cross
    return cross
  }
  expect(l.kind).toBe('lift')
  r.solids.push(landingDoor(l))
  p.keys.add('KeyW')
  tick(120)
  expect(p.z - l.z).toBeGreaterThan(2.7)
  expect(travel.shutter).toBe(1)
  p.keys.clear()
  p.yaw = Math.PI
  p.keys.add('Space')
  tick(1)
  p.keys.clear()
  tick(60)
  expect(travel.shutter).toBe(1)
  p.yaw = 0
  p.keys.add('Space')
  tick(1)
  p.keys.clear()
  tick(65)
  expect(travel.shutter).toBe(0)
  tick(440)
  expect(travel.shutter).toBe(0)
  p.z = l.z + 4.2
  tick(390)
  expect(travel.shutter).toBe(1)
  p.keys.add('Space')
  tick(1)
  p.keys.clear()
  tick(65)
  p.keys.add('KeyW')
  tick(76)
  p.keys.clear()
  expect(p.z - l.z).toBeLessThan(2)
  p.keys.add('Space')
  tick(1)
  p.keys.clear()
  expect(tick(48)).toBe(l.to)
  expect(travel.shutter).toBe(1)
  tick(58)
  expect(travel.shutter).toBe(0)
})
it('forms a reproducible raised bead map when looking level, then drains fully', () => {
  const pixels = new Uint8Array(lensWidth * lensHeight),
    a = new LensSpray(923),
    b = new LensSpray(923)
  for (const lens of [a, b]) {
    lens.splash(1.6, 1)
    for (let i = 0; i < 30; i++) lens.step(1 / 60, 0, 1.6)
  }
  expect(a.drops).toEqual(b.drops)
  expect(a.drops.some((d) => d.speed > 0.04)).toBe(true)
  a.draw(pixels, 1.6)
  expect(pixels.some((v) => v > 160)).toBe(true)
  for (let i = 0; i < 390; i++) a.step(1 / 60, 0, 1.6)
  expect(a.drops).toHaveLength(0)
  a.draw(pixels, 1.6)
  expect(pixels.every((v) => v === 0)).toBe(true)
})
it('keeps seeded water samples finite with a decaying tail and distinct timbres', () => {
  const sounds: WaterSound[] = ['surface', 'plunge', 'wash', 'stroke', 'drip', 'bubbles']
  const peaks = new Set<number>()
  for (const kind of sounds) {
    const wave = synthWater(kind, 402)
    expect(wave.every(Number.isFinite)).toBe(true)
    expect(wave.slice(0, 120)).toEqual(synthWater(kind, 402).slice(0, 120))
    const peak = wave.reduce((v, x) => Math.max(v, Math.abs(x)), 0)
    expect(peak).toBeLessThan(1)
    expect(peak).toBeGreaterThan(0.01)
    expect(Math.abs(wave.at(-1)!)).toBeLessThan(0.001)
    peaks.add(peak)
  }
  expect(peaks.size).toBe(sounds.length)
})
