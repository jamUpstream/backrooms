import { it, expect } from 'vitest'
import { type BufferAttribute, Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { Body } from '../src/render/bodies'
import { Appearance } from '../src/entities/peekers/family'
import { grip, peeking, slit, walker } from '../src/entities/peekers/rig'
import { dimensions, type Species } from '../src/entities/peekers/sites'
import { Navigation } from '../src/ai/navigation'
import { heavy, spindle } from '../src/entities/creatures/rig'

const nav = new Navigation({ level: 7, seed: 2417, storey: 0, tiles: new Map() })
const material = new MeshBasicNodeMaterial()
it('keeps creature uploads finite and within the shared draw buffers during a reach', () => {
  for (const mode of ['spindle', 'ground', 'heavy'] as const) {
    const kind = mode === 'ground' ? 'spindle' : mode
    const group = new Group(),
      e = new Appearance(kind, { x: 0, z: 0, y: 0, yaw: 0 }, 328, 1)
    const b = new Body(e, group, material)
    const geo = (group.children[0] as Mesh).geometry
    for (let i = 0; i < 40; i++) {
      const f = i / 39
      b.sighting(
        e,
        kind === 'heavy'
          ? heavy(f * 1.18, f, f)
          : spindle(f * 1.18, f, f, undefined, mode === 'ground'),
        nav,
        i % 2 === 0,
        f,
        0,
        0,
      )
      const pos = geo.getAttribute('position') as BufferAttribute
      const end = pos.updateRanges[0].count
      expect(end).toBeLessThanOrEqual(pos.array.length)
      expect(geo.drawRange.count).toBeLessThanOrEqual(geo.index!.count)
      expect(pos.array.subarray(0, end).every(Number.isFinite)).toBe(true)
    }
    b.dispose()
  }
})
it('measures rendered vertex envelopes, actual finger pads and temple contact at all sampled scales', () => {
  for (const kind of [
    'gripper',
    'peeker',
    'under',
    'leaning',
    'skipper',
    'stretch',
    'static',
  ] as Species[]) {
    const group = new Group()
    const b = new Body(new Appearance(kind, { x: 0, z: 0, y: 0, yaw: 0 }, 2, 1), group, material)
    const geo = (group.children[0] as Mesh).geometry
    const pos = geo.getAttribute('position') as BufferAttribute
    for (let n = 4; n <= 30; n++) {
      const s = n / 10
      const cut = kind === 'gripper' || kind === 'peeker'
      const e = new Appearance(kind, { x: 0, z: 0, y: cut ? 1.51 * s : 0, yaw: 0 }, n, s)
      const t = n / 7
      const rig =
        kind === 'gripper'
          ? grip(t, true)
          : kind === 'peeker'
            ? peeking(1, false)
            : kind === 'under'
              ? n <= 6
                ? slit(1)
                : peeking(0.5, true)
              : walker(n / 19, t, kind === 'leaning' ? 0.16 : 0)
      const { radius, height } = dimensions(kind, s)
      for (const motion of [true, false]) {
        b.sighting(e, rig, nav, motion, t, 0.88, 1)
        expect(geo.drawRange.count).toBeLessThanOrEqual(geo.index!.count)
        const count = pos.updateRanges[0].count / 3
        expect(count).toBeLessThanOrEqual(pos.count)
        let palm = false,
          temple = false
        const fingers = new Set<number>()
        for (let j = 0; j < count; j++) {
          const x = pos.getX(j),
            z = pos.getZ(j),
            y = pos.getY(j)
          if (
            !Number.isFinite(x + y + z) ||
            Math.hypot(x, z) * s > radius ||
            y * s + e.site.y < -0.0001 ||
            y * s > (cut ? 0.51 * s : height)
          )
            throw Error(kind + ' ' + [s, x, y, z])
          if (cut && x > 0 && z > 0) throw Error('inside wall')
          if (x === 0 && z >= 0) {
            if (Math.abs(y) < 0.04) palm = true
            if (y > 0.04) temple = true
          }
          if (kind === 'gripper' && z === 0)
            for (const [i, v] of rig.tips.entries())
              if (Math.hypot(v.x - x, v.y - y) < 0.006) fingers.add(i)
        }
        if (kind === 'gripper') {
          expect(palm).toBe(true)
          expect(fingers.size).toBe(5)
        }
        if (kind === 'peeker') expect(temple).toBe(true)
      }
    }
    b.dispose()
  }
}, 15000)

it('keeps nail triangles near their pinned pads throughout a squeeze', () => {
  const group = new Group()
  const e = new Appearance('gripper', { x: 0, z: 0, y: 1.51, yaw: 0 }, 8462, 1)
  e.reveal = 1
  const body = new Body(e, group, material)
  const geo = (group.children[0] as Mesh).geometry
  const pos = geo.getAttribute('position')
  const indices = geo.index!
  for (let frame = 0; frame < 48; frame++) {
    const t = frame / 12
    const rig = grip(t, true)
    body.sighting(e, rig, nav, false, t, 0, 1, { x: 1.48, y: 1.66, z: -3.16 })
    const checked = new Set<number>()
    for (let i = 0; i < geo.drawRange.count; i++) {
      const id = indices.getX(i)
      const x = pos.getX(id),
        y = pos.getY(id)
      if (x < 0.08 || Math.abs(y) > 0.23 || Math.abs(pos.getZ(id)) > 0.004) continue
      const finger = rig.tips.findIndex((p) => Math.hypot(x - p.x, y - p.y) < 0.04)
      if (finger < 0) throw Error('Unexpected contact outside the fingertip')
      checked.add(finger)
      // A nail projected onto the wrong wall stretches back across the whole hand.
      const next = indices.getX(i % 3 === 2 ? i - 2 : i + 1)
      if (Math.abs(x - pos.getX(next)) > 0.055) throw Error('Stretched nail triangle')
    }
    expect(checked.size).toBe(5)
  }
  body.dispose()
})

it('reproduces a seeded face and tracks a moving viewer on a reused mesh', () => {
  const group = new Group()
  const body = new Body(
    new Appearance('peeker', { x: 0, z: 0, y: 1.51, yaw: 0 }, 42, 1),
    group,
    material,
  )
  const pos = (group.children[0] as Mesh).geometry.getAttribute('position') as BufferAttribute
  function render(seed: number, x: number) {
    const e = new Appearance('peeker', { x: 0, z: 0, y: 1.51, yaw: 0 }, seed, 1)
    e.reveal = 1
    body.sighting(e, peeking(1, false), nav, false, 2, 0, 1, { x, y: 1.6, z: -3 })
    return pos.array.slice(0, pos.updateRanges[0].count)
  }
  const original = render(42, 1)
  expect(render(42, 4)).not.toEqual(original)
  expect(render(43, 1)).not.toEqual(original)
  expect(render(42, 1)).toEqual(original)
  body.dispose()
})

it('plants each crawling fingertip and keeps the door variant within the 19 mm opening', () => {
  const group = new Group()
  const e = new Appearance('under', { x: 0, z: 0, y: 0, yaw: 0 }, 400, 0.68)
  const body = new Body(e, group, material)
  const geo = (group.children[0] as Mesh).geometry
  const pos = geo.getAttribute('position') as BufferAttribute
  for (const door of [false, true]) {
    for (let i = 0; i <= 24; i++) {
      const f = i / 24
      const rig = door ? slit(f) : peeking(f, true)
      body.sighting(e, rig, nav, i % 2 === 0, f * 10, 0, 1, {
        x: 1.2 * Math.cos(i),
        y: 1.7,
        z: -1.4,
      })
      const count = pos.updateRanges[0].count / 3
      const contacts = new Set<number>()
      for (let j = 0; j < count; j++) {
        const x = pos.getX(j),
          y = pos.getY(j),
          z = pos.getZ(j)
        if (y < 0 || y > 0.21) throw Error('Outside the crawling envelope')
        if (door && z <= 0 && y * e.scale > 0.019) throw Error('Clips door')
        if (y === 0)
          for (const [n, p] of rig.tips.entries()) {
            if (Math.hypot(p.x - x, p.z - z) < 0.002) contacts.add(n)
          }
      }
      expect(contacts.size).toBe(door ? 5 : 8)
    }
  }
  body.dispose()
})

it('reuses one draw buffer across all five Blender parts without stale or invalid indices', () => {
  const group = new Group()
  const site = { x: 0, z: 0, y: 1.51, yaw: 0 }
  const body = new Body(new Appearance('gripper', site, 48, 1), group, material)
  const geo = (group.children[0] as Mesh).geometry
  for (const kind of ['under', 'gripper', 'peeker', 'gripper', 'under'] as const) {
    const e = new Appearance(kind, site, 48, 1)
    const rig = kind === 'gripper' ? grip(1, true) : peeking(1, kind === 'under')
    body.sighting(e, rig, nav, false, 1, 0, 1)
    const normal = geo.getAttribute('normal') as BufferAttribute
    const count = normal.updateRanges[0].count / 3
    expect(count).toBeGreaterThan(4800)
    expect(count).toBeLessThanOrEqual(normal.count)
    expect(geo.drawRange.count).toBeLessThanOrEqual(geo.index!.count)
    expect(geo.index!.array.subarray(0, geo.drawRange.count).every((v) => v < count)).toBe(true)
    expect(normal.array.subarray(0, count * 3).every(Number.isFinite)).toBe(true)
    expect(group.children).toHaveLength(1)
  }
  body.dispose()
})
