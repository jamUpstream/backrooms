import { expect, it } from 'vitest'
import { Color } from 'three/webgpu'
import { room } from '../src/gen/room'
import { leakSite, dripAt } from '../src/water/leak'
import { CeilingLeak } from '../src/render/water/leak'
import { forecast, Floods } from '../src/water/flood'
import { Waters } from '../src/water/volumes'

it('anchors leaks to clear ceiling joints and reproduces them after regeneration', () => {
  let found = 0
  for (let seed = 0; seed < 100; seed++) {
    const r = room(seed, -1, 2)
    const s = leakSite(seed, r)
    expect(s).toEqual(leakSite(seed, room(seed, -1, 2)))
    if (!s) continue
    found++
    expect(s.y).toBeCloseTo(r.h, 1)
    for (const v of [s.x, s.z]) expect(v / 0.6).toBeCloseTo(Math.round(v / 0.6))
    for (const b of r.boxes) {
      if (!b.h) continue
      const x = s.x - b.x,
        z = s.z - b.z,
        c = Math.cos(b.a),
        a = Math.sin(b.a)
      expect(
        Math.abs(c * x - a * z) > b.w / 2 + 0.4 ||
          Math.abs(a * x + c * z) > (b.d * Math.abs(Math.cos(b.pitch ?? 0))) / 2 + 0.4,
      ).toBe(true)
    }
  }
  expect(found).toBeGreaterThan(50)
})
it('rejects missing ceilings, shafts and blocked falls', () => {
  const r = room(2417)
  expect(leakSite(2417, r)).toBeDefined()
  expect(leakSite(2417, { ...r, boxes: [] })).toBeUndefined()
  for (const ceiling of [true, false])
    expect(leakSite(2417, { ...r, cuts: [{ x: 6, z: 6, w: 12, d: 12, ceiling }] })).toBeUndefined()
  expect(
    leakSite(2417, {
      ...r,
      boxes: [...r.boxes, { ...r.boxes[0], x: 6, z: 6, h: 1, w: 12, d: 12, a: 0 }],
    }),
  ).toBeUndefined()
})
it('accelerates small drops under gravity and impacts the rising surface earlier', () => {
  const s = leakSite(2417, room(2417))!
  const heights = [0.4, 0.55, 0.7].map((t) => {
    const d = dripAt(s, t, 0, 0)!
    expect(d.length).toBeLessThan(0.05)
    expect(d).toEqual(dripAt(s, t, 0, 0))
    return d.y + d.length
  })
  expect(heights[0] - 2 * heights[1] + heights[2]).toBeCloseTo(-9.81 * 0.15 ** 2)
  const dry = dripAt(s, 0.94, 0, 0)!,
    wet = dripAt(s, 0.94, 2, 0)!
  expect(dry.impact).toBeLessThan(0)
  expect(wet.impact).toBeGreaterThan(0)
  expect(wet.y - wet.length).toBeCloseTo(2)
})
it('defers new leaks in unsuitable rooms without pausing active floods', () => {
  const w = new Waters(2417, 0, 0),
    floods = new Floods(w)
  const f = floods.start(18, 6, 3, true)!
  floods.elapsed = floods.due
  expect(
    floods.tick(1, 6, 6, 3, 'normal', {
      chase: false,
      scene: false,
      hidden: false,
      noSource: true,
    }),
  ).toBeUndefined()
  expect(f.time).toBe(1)
  expect(w.floods).toHaveLength(1)
})
it('plays spaced impacts on both detail paths, with no replay while paused or on restore', () => {
  const s = leakSite(2417, room(2417))!,
    color = new Color(0xffffff)
  for (const low of [true, false]) {
    const effect = new CeilingLeak(),
      f = forecast(2417, 0, 0, 0, 0, 3)
    const hits: number[] = []
    const draw = () => effect.update(f, s, low, color, () => hits.push(f.time))
    f.time = 9
    draw()
    expect(hits).toHaveLength(0)
    for (let i = 1; i <= 480; i++) {
      f.time = 9 + i / 60
      draw()
      draw()
    }
    expect(hits.length).toBeGreaterThan(8)
    for (let i = 1; i < hits.length; i++) expect(hits[i] - hits[i - 1]).toBeGreaterThan(0.19)
    f.time += f.rise
    draw()
    expect(effect.group.visible).toBe(false)
  }
})
