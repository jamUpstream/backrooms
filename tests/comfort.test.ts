import { describe, expect, it } from 'vitest'
import { Bindings, padKeys } from '../src/player/bindings'
import { Pack, supply } from '../src/player/supplies'
import { room } from '../src/gen/room'
import type { Level } from '../src/gen/types'
import { resolve } from '../src/player/player'
import { scoreCell } from '../src/audio/rooms'
describe('comfort controls', () => {
  it('swaps occupied keys and leaves escape, developer and browser shortcuts alone', () => {
    const b = new Bindings()
    expect(b.assign(0, 'KeyF')).toBe(true)
    expect(b.action('KeyF')).toBe('KeyW')
    expect(b.action('KeyW')).toBe('KeyF')
    for (const key of ['Escape', 'Backquote', 'F5']) expect(b.assign(0, key)).toBe(false)
    b.assign(0, 'KeyJ')
    expect(b.action('KeyF')).toBe('')
    expect(b.action('KeyJ')).toBe('KeyW')
    expect(b.physical('KeyW')).toBe('KeyJ')
  })
  it('keeps existing shortcuts when merging pickup into Space', () => {
    const b = new Bindings()
    const legacy = [...b.keys]
    legacy[legacy.indexOf('KeyI')] = 'KeyB'
    legacy.splice(legacy.indexOf('KeyB'), 0, 'KeyG')
    b.restore(legacy)
    expect(b.action('Space')).toBe('Space')
    expect(b.physical('KeyI')).toBe('KeyB')
    expect(b.physical('Digit1')).toBe('Digit1')
    expect(b.assign(b.keys.indexOf('Space'), 'KeyJ')).toBe(true)
    expect(b.action('KeyJ')).toBe('Space')
  })
  it('filters stick drift and maps standard buttons', () => {
    const buttons = Array.from({ length: 16 }, (_, i) => ({
      pressed: i === 2 || i === 6,
      value: 0,
      touched: false,
    }))
    expect(padKeys({ buttons, axes: [0.05, -0.74] })).toEqual(
      new Set(['PadTake', 'ShiftLeft', 'KeyW']),
    )
  })
})
it('keeps supply spawns deterministic and clear of collisions, gaps and start', () => {
  const kinds = new Set<number>()
  for (let l = 0; l < 11; l++) {
    for (let j = 0; j < 100; j++) {
      const r = room(64, 0, j, l as Level),
        a = supply(64, r)
      if (a) {
        expect(j).toBeGreaterThan(0)
        expect(supply(64, room(64, 0, j, l as Level))).toEqual(a)
        expect(r.cuts).toHaveLength(0)
        expect(r.solids.some((b) => resolve({ ...a }, b, 0.7))).toBe(false)
        kinds.add(a.kind)
      }
    }
  }
  expect(kinds.size).toBe(3)
})
it('explains unavailable actions without spending stock', () => {
  const pack = new Pack()
  const player = { hasTorch: false, battery: 1, stamina: 1, exhausted: false }
  expect(pack.blocked(0, player)).toBe('No batteries')
  expect(pack.blocked(1, player)).toBe('No almond water')
  pack.count = [1, 1]
  expect(pack.blocked(0, player)).toBe('Flashlight missing')
  expect(pack.use(0, player)).toBe(false)
  player.hasTorch = true
  expect(pack.blocked(0, player)).toBe('Fully charged')
  expect(pack.blocked(1, player)).toBe('Stamina full')
  expect(pack.count).toEqual([1, 1])
})
it('persists items once per room and only spends supplies when useful', () => {
  const pack = new Pack()
  for (const kind of [0, 1, 2]) {
    const item = { x: 0, z: 0, y: 0, kind, page: 3, id: String(kind) }
    expect(pack.take(item)).toBe(true)
    expect(pack.take(item)).toBe(false)
  }
  const loaded = Pack.load(pack.save())
  const p = { hasTorch: true, battery: 1, stamina: 1, exhausted: false }
  expect(loaded.use(0, p)).toBe(false)
  expect(loaded.use(1, p)).toBe(false)
  p.battery = 0.1
  p.stamina = 0.1
  p.exhausted = true
  expect(loaded.use(0, p)).toBe(true)
  expect(loaded.use(1, p)).toBe(true)
  expect(loaded.use(1, p)).toBe(false)
  expect(p).toEqual({ hasTorch: true, battery: 0.75, stamina: 1, exhausted: false })
  expect(loaded.pages.has(3)).toBe(true)
  expect(Pack.load(loaded.save()).count).toEqual([0, 0])
})
it('scores a minority of districts and leaves Lights Out silent', () => {
  let n = 0
  for (let x = 0; x < 24000; x += 24) {
    if (scoreCell(1, 0, x, 0)) n++
    expect(scoreCell(1, 9, x, 0)).toBeUndefined()
  }
  expect(n).toBeGreaterThan(90)
  expect(n).toBeLessThan(230)
})
