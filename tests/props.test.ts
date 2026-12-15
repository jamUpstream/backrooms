import { it, expect } from 'vitest'
import { playground, slideBed, slideThickness } from '../src/gen/playground'
import { trolley } from '../src/gen/fixtures'
import { builder } from '../src/gen/build'
import { propNames, type Room } from '../src/gen/types'
import { forms, chute } from '../src/render/props'
import { diameter, fillPit } from '../src/levels/motion/balls'

function empty(h: number): Room {
  const r: Room = { boxes: [], solids: [], cuts: [], lamps: [], h, x: 0, z: 0 }
  builder(r).part(6, -0.1, 6, 12, 0.2, 12, 0)
  return r
}

it('fits both play towers to a common platform with linked stairs, tube and slide in 100 seeds', () => {
  const sides = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const h = [2.48, 2.76, 2.99, 3.29, 3.34, 3.6, 4, 4.3][seed % 8]
    const r = empty(h)
    playground(r, seed)
    const slide = r.boxes.find((b) => b.profile === 'slide')!
    const decks = r.boxes.filter((b) => b.profile === 'padded' && b.h === 0.17)
    expect(decks).toHaveLength(2)
    const start = slide.z - slide.d / 2
    for (const d of decks) {
      expect(d.y + d.h / 2).toBeCloseTo(slide.h)
      expect(d.z + d.d / 2).toBeGreaterThanOrEqual(start)
    }
    const upperNets = r.boxes.filter((b) => b.profile === 'net' && b.y > slide.h)
    expect(upperNets.length).toBeGreaterThan(10)
    for (const panel of upperNets) expect(panel.y - panel.h / 2).toBeLessThan(slide.h)
    const treads = r.boxes.filter((b) => b.profile === 'padded' && b.w === 1.262)
    sides.add(Math.sign(slide.x - 6))
    expect(treads[0].x + slide.x).toBeCloseTo(12)
    expect(treads[0].z - treads[0].d / 2).toBeLessThan(start)
    for (const [i, t] of treads.entries()) {
      expect(t.y + t.h / 2).toBeCloseTo(slide.h * (1 - i / treads.length))
      if (i) expect(t.z - treads[i - 1].z).toBeLessThan(t.d)
    }
    const sleeve = r.boxes.filter((b) => b.profile === 'barrel' && b.w === 0.91)
    expect(sleeve).toHaveLength(3)
    for (const [j, b] of sleeve.entries()) {
      expect(b.y + b.w / 2 + 0.06).toBeLessThan(h)
      if (j) expect(Math.hypot(b.x - sleeve[j - 1].x, b.z - sleeve[j - 1].z)).toBeCloseTo(b.d)
    }
    if (h >= 3.34) {
      expect(sleeve[0].y - 0.495).toBeGreaterThan(2.1)
      expect(sleeve[0].x - sleeve[0].d / 2).toBeCloseTo(decks[0].x + 1.13)
      expect(sleeve[2].x + sleeve[2].d / 2).toBeCloseTo(decks[1].x - 1.13)
      expect(r.boxes.filter((b) => b.profile === 'padded' && b.d === 1.03)).toHaveLength(8)
    } else {
      expect(sleeve[0].x).toBeCloseTo(treads[0].x)
      expect(sleeve[0].z - sleeve[0].d / 2).toBeCloseTo(2.64)
    }
    const mat = r.boxes.find((b) => b.profile === 'padded' && b.w === 1.31)!
    expect(mat.y + mat.h / 2).toBeGreaterThanOrEqual(
      slide.h * (slideBed(1) - slideThickness - 0.013),
    )
    expect(mat.z + mat.d / 2).toBeGreaterThan(start + slide.d)
  }
  expect(sides.size).toBe(2)
})
it('builds finite custom mesh data and closed slide ends at both resolutions', () => {
  for (const make of [...propNames.map((p) => forms[p]), () => chute(18)]) {
    const g = make()
    const count = g.attributes.position.count
    for (const a of ['normal', 'position', 'uv'])
      expect(g.attributes[a].array.every(Number.isFinite)).toBe(true)
    expect(g.index?.array.every((i) => i < count) ?? true).toBe(true)
    g.dispose()
  }
  for (const steps of [18, 60]) {
    const g = chute(steps)
    const p = g.attributes.position
    const ring = p.count / (steps + 3)
    expect(Number.isInteger(ring)).toBe(true)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      expect(p.getZ(i * ring)).toBeCloseTo(t - 0.5)
      expect(p.getY(i * ring)).toBeCloseTo(slideBed(t) - 0.5 - (i === steps ? 0.013 : 0))
      expect(g.attributes.normal.getY(i * ring)).toBeGreaterThan(0)
    }
    expect(g.index!.count / 3).toBe(steps * ring * 2 + 2 * (ring - 2))
    g.dispose()
  }
})
it('turns the cart body, axle mounts and wheels around a common pivot', () => {
  for (const yaw of [-0.72, -0.4, 0, 0.2]) {
    const r = empty(3)
    trolley(r, 7.25, 9.3, yaw)
    const wheels = r.boxes.filter((b) => b.round && b.w === 0.091)
    expect(wheels).toHaveLength(4)
    for (const w of wheels) {
      const { x, z, a } = r.solids[0]
      expect(Math.abs((w.x - x) * Math.cos(a) - (w.z - z) * Math.sin(a))).toBeCloseTo(0.229)
      expect(Math.abs((w.z - z) * Math.cos(a) + (w.x - x) * Math.sin(a))).toBeCloseTo(0.282)
      expect(w.a).toBeCloseTo(a + Math.PI / 2)
      expect(Math.abs(w.y - w.w / 2)).toBeLessThan(0.002)
    }
  }
})
it('rests each seeded Motion ball on the mat or another ball without intersections', () => {
  for (const seed of [0, 51, 171, 2417]) {
    const balls = fillPit(seed, 5.2, 3.4)
    expect(balls).toEqual(fillPit(seed, 5.2, 3.4))
    expect(balls.length).toBeGreaterThan(260)
    for (const [i, b] of balls.entries()) {
      let closest = b.y - 0.146 - diameter / 2
      for (let j = 0; j < i; j++) {
        const a = balls[j]
        closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) - diameter)
      }
      expect(closest).toBeCloseTo(0, 7)
    }
  }
})
