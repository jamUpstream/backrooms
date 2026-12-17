import { expect, it } from 'vitest'
import { Player } from '../src/player/player'
import { startupQuality } from '../src/settings/quality'
import { pickPad, padKeys } from '../src/player/bindings'
import { stickKeys, touchHint } from '../src/player/stick'

it('keeps a dead zone, resolves diagonals and lets go of every movement key on release', () => {
  expect([...stickKeys(0.07, -0.08, true)]).toEqual([])
  expect([...stickKeys(0.1, -0.58, false)]).toEqual(['KeyW'])
  expect([...stickKeys(-0.54, 0.5, false)]).toEqual(['KeyA', 'KeyS'])
  expect([...stickKeys(0.59, -0.6, false)]).toEqual(['KeyD', 'KeyW'])
  expect([...stickKeys(0, 0, true)]).toEqual([])
})
it('keeps the walk and sprint thresholds separate so the rim does not stutter', () => {
  expect(stickKeys(1, 0, false).has('ShiftLeft')).toBe(false)
  expect(stickKeys(1.2, 0, false).has('ShiftLeft')).toBe(true)
  expect(stickKeys(1, 0, true).has('ShiftLeft')).toBe(true)
  expect(stickKeys(0.8, 0, true).has('ShiftLeft')).toBe(false)
})
it('converts controls in mobile prompts without rewriting the surrounding clues', () => {
  expect(touchHint('Space / Enter locker')).toBe('Hand / Enter locker')
  expect(touchHint('Hold Tab to check progress.')).toBe('Hold the clipboard to check progress.')
  expect(touchHint('Hold C to enter the duct')).toBe('Hold Crouch to enter the duct')
  expect(touchHint('WASD to crawl / Mouse to turn')).toBe('Stick to crawl / Swipe to turn')
  expect(touchHint('W to continue / S to reverse')).toBe('Forward to continue / Back to reverse')
  expect(touchHint('Space / Call elevator')).toBe('Hand / Call elevator')
})

it('uses independent mobile and desktop defaults and honours saved tiers and adaptive opt-in', () => {
  expect(startupQuality(true, null, false)).toEqual({ tier: 4, adaptive: false })
  expect(startupQuality(false, null, false)).toEqual({ tier: 0, adaptive: false })
  expect(startupQuality(true, 'High', true)).toEqual({ tier: 2, adaptive: false })
  expect(startupQuality(false, 'Very Low', false)).toEqual({ tier: 4, adaptive: false })
  expect(startupQuality(true, null, true)).toEqual({ tier: 0, adaptive: true })
})
it('recognizes mobile dual sticks without a mapping and prefers a standard layout', () => {
  const buttons = Array.from({ length: 16 }, (_, i) => ({
    pressed: i === 9,
    value: i === 6 ? 0.8 : 0,
    touched: false,
  }))
  const raw = { mapping: '', buttons, axes: [0, -1, 0, 0], connected: true } as unknown as Gamepad
  const standard = { ...raw, mapping: 'standard' as const }
  expect(pickPad([null, raw], true)).toBe(raw)
  expect(pickPad([raw, standard], true)).toBe(standard)
  expect(pickPad([raw], false)).toBeUndefined()
  expect(pickPad([{ ...raw, axes: [0, 0] }], true)).toBeUndefined()
  expect(pickPad([{ ...raw, connected: false }], true)).toBeUndefined()
  expect(padKeys(raw)).toEqual(new Set(['KeyW', 'Escape', 'ShiftLeft']))
})

it('keeps hold as the default and toggles land posture across releases and pause', () => {
  const p = new Player()
  const step = () => p.update(1 / 60, [], () => true, false)
  p.press('KeyC', false)
  expect(p.crouching).toBe(true)
  p.keys.delete('KeyC')
  expect(p.crouching).toBe(false)
  p.toggleCrouch = true
  p.press('KeyC', false)
  p.keys.delete('KeyC')
  p.releaseInput()
  p.keys.add('ShiftLeft')
  p.keys.add('KeyW')
  for (let i = 0; i < 60; i++) step()
  expect(p.height).toBeCloseTo(1.12)
  expect(p.running).toBe(false)
  p.press('ControlRight', false)
  for (let i = 0; i < 60; i++) step()
  expect(p.height).toBeCloseTo(1.7)
  expect(p.running).toBe(true)
  p.press('ControlLeft', false)
  p.finishPassage(false)
  expect(p.crouching).toBe(false)
})
it('keeps dive and free camera descent momentary with toggle crouch enabled', () => {
  const p = new Player()
  p.toggleCrouch = true
  for (const key of ['KeyC', 'ControlLeft', 'ControlRight']) {
    for (const swimming of [true, false]) {
      p.photo = !swimming
      p.press(key, swimming)
      expect(p.keys.has(key)).toBe(true)
      p.keys.delete(key)
      expect(p.crouching).toBe(false)
    }
  }
})
it('leans in both directions while crouched and recenters on release', () => {
  const p = new Player()
  p.toggleCrouch = true
  p.press('KeyC', false)
  const settle = () => {
    for (let i = 0; i < 60; i++) p.update(1 / 60, [], () => true, false)
  }
  for (const key of ['KeyQ', 'KeyE']) {
    p.press(key, false)
    settle()
    expect(p.lean).toBeCloseTo(key === 'KeyQ' ? -0.35 : 0.35)
    p.keys.delete(key)
    settle()
    expect(p.lean).toBeCloseTo(0)
    expect(p.crouching).toBe(true)
  }
})
