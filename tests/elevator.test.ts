import { expect, it } from 'vitest'
import { fixtures } from './fixtureMeshes'
import { room } from '../src/gen/room'
import { locateExhibit } from '../src/gen/showcase'
import { passageAt } from '../src/gen/routes'
import { M } from '../src/gen/types'
import { threshold } from '../src/gen/elevator'

function landing(seed: number) {
  const p = locateExhibit(seed, 'elevator')!
  const [i, j] = p.id.split(',').map(Number)
  const l = passageAt(seed, i, j, p.level)!
  expect(l.kind).toBe('lift')
  return { l, r: room(seed, i, j, p.level) }
}

it('mates both rubber seals and retracts the full cassettes inside the two pier pockets', () => {
  const { l, r } = landing(2417)
  const models = fixtures(r)
  const leaves = models('liftLeaf')
  expect(leaves).toHaveLength(2)
  for (const { mesh, bounds } of leaves) {
    const dir = Math.round(Math.cos(mesh.rotation.y))
    expect(dir > 0 ? bounds.min.x : bounds.max.x).toBeCloseTo(l.x, 4)
    expect(bounds.min.z - l.z).toBeGreaterThan(threshold - 0.08)
    expect(bounds.max.z - l.z).toBeLessThan(threshold + 0.08)
    expect(bounds.min.y).toBeCloseTo(0.04, 4)
    expect(bounds.max.y).toBeCloseTo(Math.min(2.27, r.h - 0.22), 4)
    const opened = bounds.clone()
    opened.min.x += dir
    opened.max.x += dir
    expect(Math.min(Math.abs(opened.min.x - l.x), Math.abs(opened.max.x - l.x))).toBeGreaterThan(
      0.96,
    )
    expect(Math.max(Math.abs(opened.min.x - l.x), Math.abs(opened.max.x - l.x))).toBeLessThan(2.12)
  }
})

it('mounts rails and controls on the finished surfaces, with clearance for the switch', () => {
  const { l, r } = landing(7)
  const models = fixtures(r)
  const panels = models('liftPanel').sort((a, b) => a.bounds.min.z - b.bounds.min.z)
  expect(panels).toHaveLength(2)
  expect(panels[0].bounds.min.z - l.z).toBeCloseTo(0.088, 4)
  expect(panels[1].bounds.min.z - l.z).toBeCloseTo(2.92, 4)
  const rails = models('liftRail')
  expect(rails).toHaveLength(3)
  expect(models('liftLining')).toHaveLength(9)
  for (const { bounds, mesh } of rails) {
    expect(bounds.max.y).toBeLessThan(panels[0].bounds.min.y)
    if (!mesh.rotation.y) expect(bounds.min.z - l.z).toBeCloseTo(0.088, 4)
    else expect(Math.max(l.x - bounds.min.x, bounds.max.x - l.x)).toBeCloseTo(1.072, 4)
  }
})

it('displays the departure and destination inside their bezels without adding a lamp per segment', () => {
  const seen = new Set<number>()
  for (let seed = 0; seed < 100; seed++) {
    const { l, r } = landing(seed)
    for (const b of r.boxes.filter((b) => b.profile === 'liftPanel')) {
      const floor = b.z > l.z + 2 ? l.level : l.to
      seen.add(floor)
      const bars = r.boxes.filter((t) => t.m === M.Diffuser && Math.abs(t.z - b.z - 0.054) < 0.001)
      expect(bars).toHaveLength([6, 2, 5, 5, 4, 5, 6, 3, 7, 6, 8][floor])
      for (const bar of bars) {
        expect(Math.abs(bar.x - b.x) + bar.w / 2).toBeLessThan(0.075)
        expect(Math.abs(bar.y - b.y - 0.11) + bar.h / 2).toBeLessThan(0.071)
        expect(bar.power).toBeGreaterThan(0)
      }
      expect(r.lamps.filter((t) => Math.hypot(t.x - b.x, t.z - b.z) < 0.12)).toHaveLength(1)
    }
    if (seen.size === 11) break
  }
  expect(seen.size).toBe(11)
})
