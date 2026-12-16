import { expect, it } from 'vitest'
import { shelf } from '../src/gen/pool'
import { room } from '../src/gen/room'
import { M } from '../src/gen/types'
import { meshRoom, stride } from '../src/render/geometry'
import { basinRadius } from '../src/water/layout'
import { inside, site, Waters, well, wetLevels } from '../src/water/volumes'

it('separates deep basins and keeps the Pool Rooms wetter than other floors', () => {
  for (const level of wetLevels) {
    for (const s of level === 1 ? [-2, -1, 0, 1, 2] : [0]) {
      let count = 0
      for (let seed = 0; seed < 100; seed++)
        for (let i = -5; i <= 5; i++)
          for (let j = -5; j <= 5; j++) {
            const w = well(seed, level, s, i, j)
            if (!w) continue
            count++
            if (
              well(seed, level, s, i + 1, j) ||
              well(seed, level, s, i, j + 1) ||
              (!w.pool &&
                (well(seed, level, s, i + 1, j + 1) || well(seed, level, s, i + 1, j - 1)))
            )
              throw Error(JSON.stringify({ seed, level, s, i, j }))
            if (w.pool && shelf(seed, i, j, s)) throw Error('Unexpected dry shelf on pool rim')
          }
      const fraction = count / 12100
      expect(fraction).toBeGreaterThan(level === 1 ? 0.08 : 0.01)
      expect(fraction).toBeLessThan(level === 1 ? 0.23 : 0.05)
    }
  }
})

it('lines up the openings on both sides of the basin, including walls owned by the next room', () => {
  for (const level of wetLevels) {
    if (level === 4) continue // Open warehouse bays have no boundary walls.
    for (let seed = 0; seed < 12; seed++) {
      const w = site(seed, level, 0)
      const i = Math.floor(w.x / 12),
        j = Math.floor(w.z / 12)
      for (const west of [false, true])
        for (const next of [0, 1]) {
          const r = room(seed, i + (west ? next : 0), j + (west ? 0 : next), level)
          const header = r.boxes.find(
            (b) =>
              !b.detail &&
              b.y > 1.8 &&
              (west
                ? b.x === r.x * 12 && b.d > 1 && b.w === 0.2
                : b.z === r.z * 12 && b.w > 1 && b.d === 0.2) &&
              b.y - b.h / 2 > 1.5,
          )
          expect(west ? header?.z : header?.x).toBe(west ? w.z : w.x)
        }
    }
  }
})

it('matches water mesh edges and stair heights to the playable opening', () => {
  for (const level of [1, 3] as const) {
    const w = site(2417, level, 0)
    const r = room(2417, Math.floor(w.x / 12), Math.floor(w.z / 12), level)
    const water = new Waters(2417, level, 0)
    const { vertices: v } = meshRoom(r, [r])
    let limit = 0
    for (let n = 0; n < v.length; n += stride)
      if (v[n + 8] % 32 === M.Water) limit = Math.max(limit, inside(w, v[n], v[n + 2]))
    expect(limit).toBeCloseTo(w.pool ? 6 : basinRadius)
    const steps = r.boxes.filter((b) => b.w === 3.1 && b.d === 0.38)
    expect(steps.length).toBe(3)
    for (const b of steps) expect(water.sample(b.x, b.z).floor).toBeCloseTo(b.y + b.h / 2)
    for (const mark of r.boxes.filter((b) => b.color === 0xfed878)) {
      expect(inside(w, mark.x, mark.z)).toBeGreaterThan(basinRadius + mark.w / 2)
      expect(inside(w, mark.x, mark.z)).toBeLessThan(basinRadius + 0.4 - mark.w / 2)
    }
  }
})
