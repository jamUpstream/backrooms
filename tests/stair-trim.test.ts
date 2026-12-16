import { expect, it } from 'vitest'
import { room } from '../src/gen/room'
import { passageAt, TURN } from '../src/gen/routes'
import { meshRoom, stride } from '../src/render/geometry'

// The warehouse stripe and the two carpet borders used to span the air
// directly above the seven-step flight and the landing.
for (const [level, i, j, paintHeight] of [
  [4, -10, -4, 0.006],
  [8, -5, 11, 0.008],
] as const) {
  it(
    'cuts level ' + level + ' floor markings at the top step and resumes them beyond the landing',
    () => {
      const link = passageAt(2417, i, j, level)!
      expect(link.returns && link.side === 1).toBe(true)
      const r = room(2417, i, j, level)
      const { vertices, indices } = meshRoom(r, [r])
      const left = link.x + TURN.x - TURN.width / 2
      const right = left + TURN.width
      let before = false,
        after = false
      for (let k = 0; k < indices.length; k += 3) {
        const a = indices[k] * stride,
          b = indices[k + 1] * stride,
          c = indices[k + 2] * stride
        if (Math.abs(vertices[a + 1] - paintHeight) > 0.00001 || vertices[a + 4] < 0.99) continue
        const x = (vertices[a] + vertices[b] + vertices[c]) / 3
        if (x < left || x > right) continue
        const start = Math.min(vertices[a + 2], vertices[b + 2], vertices[c + 2]) - link.z
        const end = Math.max(vertices[a + 2], vertices[b + 2], vertices[c + 2]) - link.z
        if (end > TURN.entry + 0.0001 && start < TURN.back - 0.0001)
          throw Error('Marking across stairwell')
        before ||= Math.abs(end - TURN.entry) < 0.0001
        after ||= Math.abs(start - TURN.back) < 0.0001
      }
      expect(before && after).toBe(true)
    },
  )
}

it('joins both ends of each landing elbow to the rails on both floors', () => {
  for (const level of [4, 1] as const) {
    const r = room(2417, -10, -4, level)
    const elbows = r.boxes.filter((b) => b.stairSide && b.profile === 'bend')
    expect(elbows).toHaveLength(4)
    for (const e of elbows) {
      const radius = e.w * 0.86
      for (const angle of [e.a, e.a - Math.PI / 2]) {
        const x = e.x + radius * Math.cos(angle)
        const z = e.z - radius * Math.sin(angle)
        expect(
          r.boxes.some(
            (b) =>
              b.round &&
              b.color === e.color &&
              b.y === e.y &&
              Math.abs(x - b.x) <= (Math.abs(Math.sin(b.a)) * b.d) / 2 + 0.0001 &&
              Math.abs(z - b.z) <= (Math.abs(Math.cos(b.a)) * b.d) / 2 + 0.0001,
          ),
        ).toBe(true)
      }
    }
  }
})
