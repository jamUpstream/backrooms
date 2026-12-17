import { expect, it } from 'vitest'
import { room } from '../src/gen/room'
import { ladderFace, ladderShift, passageAt, type Link } from '../src/gen/routes'
import { Player } from '../src/player/player'
import { Traversal } from '../src/player/travel'
import { LadderClimb, ladderApproach, ladderFloor } from '../src/player/ladder'

const lower = passageAt(2417, 0, 2, 0)!
const upper = passageAt(2417, 0, 2, 0, 1)!
function approach(l: Link, gap: number, dx = 0) {
  const side = ladderFace(l)
  return Object.assign(new Player(), {
    x: l.x + dx,
    z: l.z + side * gap,
    yaw: side === 1 ? 0 : Math.PI,
  })
}

it('walks on the solid floor until within reach and never drags a passing player to the centre', () => {
  const p = approach(lower, 1.4, 0.16),
    t = new Traversal()
  const r = room(2417, 0, 2, 0)
  const tick = () => t.update(p, 1 / 60, 2417, 0, r.solids, () => true, false, lower, true)
  p.keys.add('KeyW')
  for (let i = 0; i < 26; i++) {
    tick()
    expect(t.active).toBe(false)
    expect(t.sound).toBeUndefined()
    expect(p.x - lower.x).toBeCloseTo(0.16)
  }
  for (let i = 0; i < 65 && !t.active; i++) tick()
  expect(t.active).toBe(true)
  expect(Math.abs(p.z - lower.z)).toBeLessThan(0.09)
  expect(p.x - lower.x).toBeCloseTo(0.16)
  p.keys.clear()
  p.keys.add('KeyA')
  for (let i = 0; i < 12; i++) tick()
  expect(p.x - lower.x).toBeLessThan(0.1)

  const blocked = approach(lower, 0, 0.33)
  blocked.keys.add('KeyW')
  expect(ladderApproach(lower, blocked)?.grab).toBe(false)
  blocked.x = lower.x
  blocked.keys.add('KeyD')
  expect(ladderApproach(lower, blocked)?.grab).toBe(false)
  blocked.yaw += Math.PI / 2
  expect(ladderApproach(lower, blocked)).toBeUndefined()
  const body = ladderFloor(lower, r.solids)
  expect(body.find((b) => b.guard)?.d).toBeLessThan(0.1)
  expect(r.solids.find((b) => b.guard)?.d).toBeGreaterThan(1)
})

it('can back onto the upper grips, look freely, let go of movement, then climb back out', () => {
  const p = approach(upper, 1.2)
  p.yaw += Math.PI
  p.keys.add('KeyS')
  const grip = ladderApproach(upper, p)!
  expect(grip.grab && grip.back).toBe(true)
  const climb = new LadderClimb(upper, p, grip.back)
  for (let i = 0; i < 95; i++) climb.advance(p, 1 / 60, 0)
  p.keys.clear()
  p.yaw += 1.1
  p.pitch = -1.2
  const held = [p.x, p.z, p.eye, p.yaw, p.pitch]
  for (let i = 0; i < 120; i++) {
    climb.advance(p, 1 / 60, 0)
    expect(climb.rung).toBeUndefined()
  }
  expect([p.x, p.z, p.eye, p.yaw, p.pitch]).toEqual(held)
  p.keys.add('KeyW')
  for (let i = 0; i < 160 && !climb.done; i++) climb.advance(p, 1 / 60, 0)
  expect(climb.done).toBe(true)
  expect(p.eye).toBeCloseTo(1.7)
  expect(Math.abs(p.z - upper.z)).toBeCloseTo(1.2)
})

it('strikes each generated tread exactly once, including on offset shafts and at sprint speed', () => {
  for (const code of [0, 1]) {
    for (const reverse of [false, true]) {
      const l = { ...lower, code, offset: 8.32, extension: 5.84 }
      const start = reverse ? { ...upper, code, offset: -8.32, extension: 5.84 } : l
      const run = (fast: boolean) => {
        const p = approach(start, reverse ? 1.22 : 0)
        const climb = new LadderClimb(start, p, false)
        const contacts: number[] = []
        let n = 0,
          cross = false
        p.keys.add('KeyW')
        if (fast) p.keys.add('ShiftLeft')
        let last = p.eye + (reverse ? l.offset : 0)
        while (!climb.done && n++ < 800) {
          const swap = climb.advance(p, 1 / 60, 0)
          if (swap !== undefined) cross = !cross
          const y = p.eye + (cross !== reverse ? l.offset : 0)
          expect(Math.abs(y - last)).toBeLessThan(0.05)
          last = y
          expect(Math.abs(climb.sway)).toBe(0)
          if (climb.rung !== undefined) {
            const rung = climb.rung
            contacts.push(rung)
            expect(Math.abs(p.x - l.x - ladderShift(l, 0.24 + 0.292 * rung))).toBeLessThan(0.02)
          }
        }
        expect(cross && climb.done).toBe(true)
        const expected = Array.from({ length: 28 }, (_, i) => i)
        expect(contacts).toEqual(reverse ? expected.reverse() : expected)
        return n
      }
      expect(run(true)).toBeLessThan(run(false))
    }
  }
})
