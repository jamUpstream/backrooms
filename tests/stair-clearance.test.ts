import { expect, it } from 'vitest'
import {
  BufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  Raycaster,
  Vector3,
} from 'three/webgpu'
import { room } from '../src/gen/room'
import { passageAt, stairFloor, TURN } from '../src/gen/routes'
import { type Level } from '../src/gen/types'
import { resolve } from '../src/player/player'
import { opening } from '../src/player/travel'
import { meshRoom, stride } from '../src/render/geometry'

it('keeps both adjoining room openings clear across straight stair landings', () => {
  let checked = 0
  for (let seed = 0; seed < 100; seed++) {
    for (let id = 0; id < 11; id++) {
      const level = id as Level
      const l = passageAt(seed, 2, 0, level, 0)!
      expect(l.returns).toBeFalsy()
      expect(l.kind).toBe('stairs')
      expect(l.side).toBe(-1)
      for (const floor of [0, 1]) {
        const r = room(seed, 2, floor, level, floor)
        for (const offset of [-0.85, 0, 0.85]) {
          const p = { x: l.x + offset, z: 12 * floor }
          const wall = r.solids.find((b) => resolve({ ...p }, b, 0.28))
          if (wall) throw Error(JSON.stringify({ seed, level, floor, p, wall }))
        }
        checked++
      }
    }
  }
  expect(checked).toBe(2200)
})

it('joins the rendered ceiling to the room and both portal views without hanging panels', () => {
  for (const level of [0, 1, 3, 4, 5] as const)
    for (const turn of [false, true]) {
      const j = turn ? 2 : 0
      const seed = Array.from({ length: 100 }, (_, i) => i).find((i) => {
        const l = passageAt(i, 2, j, level, 0)
        return l?.kind === 'stairs' && l.side === -1 && !!l.returns === turn
      })
      if (seed === undefined) throw Error('No matching stair fixture')
      const l = passageAt(seed, 2, j, level, 0)!
      const r = room(seed, 2, j, level)
      const { vertices, indices } = meshRoom(r, [r])
      const geometry = new BufferGeometry()
      geometry.setAttribute(
        'position',
        new InterleavedBufferAttribute(new InterleavedBuffer(vertices, stride), 3, 0),
      )
      geometry.setIndex(Array.from(indices))
      const mesh = new Mesh(geometry)
      const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0))
      function height(dx: number, u: number) {
        const floor = turn ? stairFloor(-1, dx, u) : (4.76 - u) / 2
        ray.ray.origin.set(l.x + dx, floor + 1.6, l.z - u)
        const hit = ray.intersectObject(mesh)[0]
        expect(hit.point.y - floor).toBeGreaterThan(2.15)
        return hit.point.y
      }
      const lower = opening(l),
        upper = opening(passageAt(seed, 2, j, level, 1)!)
      expect(height(0, 0.001)).toBeCloseTo(lower.y + lower.h, 2)
      expect(lower.y + lower.h).toBeCloseTo(upper.y + upper.h + l.offset, 5)
      const runs = turn
        ? [
            [0, 0, TURN.back],
            [TURN.x, TURN.entry, TURN.back],
          ]
        : [[0, 0, 4.76]]
      for (const [dx, from, to] of runs) {
        let previous = height(dx, from + 0.001)
        for (let i = 1; i <= 48; i++) {
          const current = height(dx, from + 0.001 + ((to - from - 0.002) * i) / 48)
          expect(Math.abs(previous - current)).toBeLessThan(0.14)
          previous = current
        }
        if (!turn) expect(previous).toBeCloseTo(r.h, 2)
      }
      if (turn) {
        expect(height(TURN.x, TURN.entry + 0.001)).toBeCloseTo(r.h, 2)
        expect(height(0, 4)).toBeCloseTo(height(TURN.x / 2, 4), 3)
        expect(height(0, 4)).toBeCloseTo(height(TURN.x, 4), 3)
      }
      expect(r.boxes.some((b) => b.stairSide && b.detail && b.w > 1 && b.h > 1 && b.d < 0.2)).toBe(
        false,
      )
      geometry.dispose()
    }
})
