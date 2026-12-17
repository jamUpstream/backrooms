import { expect, it } from 'vitest'
import { BufferAttribute, Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { heavyPose } from '../src/entities/creatures/rig'
import { choices, heavyBuild } from '../src/entities/variants'
import { Appearance } from '../src/entities/peekers/family'
import { Navigation } from '../src/ai/navigation'
import { room } from '../src/gen/room'
import { Body } from '../src/render/bodies'
import { Aquatic } from '../src/entities/water/tide'
import { skeleton } from '../src/entities/water/rig'
import { site } from '../src/water/volumes'

it('seeds each Heavy build and limits overrides to held previews', () => {
  const seen = new Set()
  for (let seed = 0; seed < 300; seed++) {
    const build = heavyBuild({ seed })
    seen.add(build)
    for (const previewVariant of choices('heavy')) {
      expect(heavyBuild({ seed, test: 'hold', previewVariant })).toBe(previewVariant)
      expect(heavyBuild({ seed, test: 'live', previewVariant })).toBe(build)
    }
  }
  expect(seen).toEqual(new Set(['Brute', 'Hunched', 'Grinning']))
  expect(choices('spindle')).toEqual([])
})

it.each(['Brute', 'Hunched', 'Grinning'] as const)(
  'keeps the %s connected through gait, reaching and Motion',
  (build) => {
    const nav = new Navigation({
      seed: 2417,
      level: 0,
      storey: 0,
      tiles: new Map([['0,0', room(2417)]]),
    })
    nav.sync()
    const e = new Appearance('heavy', { x: 6, y: 0, z: 6, yaw: 0 }, 2417, 1)
    e.test = 'hold'
    e.previewVariant = build
    const mat = new MeshBasicNodeMaterial()
    const group = new Group()
    const body = new Body(e, group, mat)
    const g = (group.children[0] as Mesh).geometry
    const length = ({ a, b }: ReturnType<typeof heavyPose>['bones'][number]) =>
      Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
    const rest = heavyPose(build, 0, 0).bones.map(length)
    let radius = 0,
      height = 0
    for (let frame = 0; frame < 36000; frame++) {
      const t = frame / 60
      const pose = heavyPose(build, t * 1.23, t, frame % 1000 === 0 ? 0 : 0.5 + 0.5 * Math.sin(t))
      const joints = new Set([pose.root])
      for (const [i, b] of pose.bones.entries()) {
        if (!joints.has(b.a) || Math.abs(length(b) - rest[i]) > 0.02 * rest[i])
          throw Error('Detached link ' + i)
        joints.add(b.b)
      }
      if (frame % 500) continue
      body.sighting(e, pose, nav, frame % 1500 === 0, t, 0, 0)
      const pos = g.attributes.position as BufferAttribute
      const count = pos.updateRanges[0].count / 3
      expect(count).toBeLessThanOrEqual(pos.count)
      expect(g.drawRange.count).toBeLessThanOrEqual(g.index!.count)
      expect(g.index!.array.subarray(0, g.drawRange.count).every((i) => i < count)).toBe(true)
      for (let i = 0; i < count; i++) {
        if (frame % 1000 === 0) radius = Math.max(radius, Math.hypot(pos.getX(i), pos.getZ(i)))
        height = Math.max(height, pos.getY(i))
      }
    }
    body.dispose()
    mat.dispose()
    expect(height).toBeLessThanOrEqual(e.form.height)
    expect(radius).toBeLessThanOrEqual(e.form.radius)
  },
)

it('holds the resting drain colony below the player and above the grate', () => {
  const e = new Aquatic('undertow', site(47, 1, -1))
  for (let i = 0; i < 300; i++) {
    e.age = i * 0.1
    const joints = skeleton(e)
    const top = Math.max(...joints.map((j) => j.y / e.scale))
    expect(top).toBeLessThan(1.6)
    expect(joints.every((j) => j.y >= 0)).toBe(true)
  }
})
