import { expect, it } from 'vitest'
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
