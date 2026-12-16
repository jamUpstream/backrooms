import { expect, it } from 'vitest'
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
