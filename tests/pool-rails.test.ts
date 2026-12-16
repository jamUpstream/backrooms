import { expect, it } from 'vitest'
import { room } from '../src/gen/room'
import { furniture } from '../src/render/furniture'
import { site, wetLevels } from '../src/water/volumes'

it('seats both handrails on the deck and keeps every wall bracket below the rim', () => {
  const arc = furniture.poolRail()
  const vertices = arc.attributes.position
  const ends = new Set<number>()
  for (let i = 0; i < vertices.count; i++) {
    if (Math.abs(vertices.getY(i)) < 1e-6) ends.add(Math.sign(vertices.getZ(i)))
  }
  expect(ends.size).toBe(2)
  for (const level of wetLevels)
    for (const floor of level === 1 ? [-2, -1, 0, 1, 2] : [0]) {
      const w = site(2417, level, floor)
      const { boxes } = room(2417, Math.floor(w.x / 12), Math.floor(w.z / 12), level, floor)
      const deck = w.pool ? -0.5 : 0.018
      const rails = boxes.filter((b) => b.profile === 'poolRail')
      expect(rails).toHaveLength(2)
      for (const rail of rails) {
        const tubes = boxes.filter((b) => b.round && b.x === rail.x)
        for (const side of ends) {
          const z = rail.z + side * rail.d * arc.parameters.radius
          const post = tubes.find((b) => Math.abs(b.z - z) < 0.001 && b.pitch && b.d > 0.5)!
          expect(post.y + post.d / 2).toBeCloseTo(rail.y)
          expect(post.y - post.d / 2).toBeCloseTo(side < 0 ? deck : -w.depth)
          if (side < 0) {
            const foot = tubes.find((b) => b.pitch && b.z === post.z && b.w > 0.1)!
            expect(foot.z + foot.w / 2).toBeLessThan(w.z - 4.8)
            expect(foot.y - foot.d / 2).toBeLessThanOrEqual(deck)
          }
        }
        const brackets = tubes.filter((b) => !b.pitch && b.w > 0.1 && b.d < 0.1)
        expect(brackets.length).toBeGreaterThanOrEqual(2)
        for (const b of brackets) {
          expect(b.y + b.w / 2).toBeLessThan(deck)
          expect(b.z - b.d / 2).toBeLessThan(w.z - 4.8)
          expect(b.z + b.d / 2).toBeGreaterThan(w.z - 4.8)
        }
      }
    }
  arc.dispose()
})
