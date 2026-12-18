import { expect, it } from 'vitest'
import { Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { Entity } from '../src/entities/encounters'
import { Navigation } from '../src/ai/navigation'
import { room } from '../src/gen/room'
import { Body } from '../src/render/bodies'
import { rig } from '../src/render/suit'
import { visitorMeshes } from '../src/render/visitors'

for (const kind of ['witness', 'passerby'] as const) {
  it(kind + ' uses the player skeleton at both detail levels', () => {
    const [near, far] = visitorMeshes[kind]
    expect(far.indices.length).toBeLessThan(near.indices.length / 2)
    for (const { p, finish, indices } of [near, far]) {
      const bones = new Set<number>()
      let blended = 0
      for (const i of new Set(indices)) {
        const bone = Math.round(255 * finish.getX(i))
        const weight = finish.getY(i)
        if (i >= p.count || !rig[bone] || !(weight >= 0 && weight <= 1))
          throw new Error('Invalid skin at vertex ' + i)
        if (weight > 0) bones.add(bone)
        if (weight < 1 && bone) bones.add(rig[bone][1])
        if (bone && weight > 0 && weight < 1) blended++
      }
      expect(rig.filter((_, index) => !bones.has(index))).toEqual([])
      expect(blended).toBeGreaterThan(100)
    }
  })
}

it('the Witness tracks with its head while both feet and the coat stay put', () => {
  const tiles = new Map([['0,0', room(2417, 0, 0, 0)]])
  const nav = new Navigation({ seed: 2417, storey: 0, level: 0, tiles })
  nav.sync()
  const material = new MeshBasicNodeMaterial()
  const e = new Entity('witness', { x: 6, z: 6 }, 55)
  const group = new Group()
  const body = new Body(e, group, material)
  const geo = (group.children[0] as Mesh).geometry
  const pos = geo.getAttribute('position')
  for (const z of [7, 30, 7]) {
    e.gaze = -1.28
    body.update(nav, { x: 6, z })
    const left = pos.clone()
    e.gaze = 1.28
    body.update(nav, { x: 6, z })
    let head = 0,
      lower = 0
    for (let j = 0; j < geo.drawRange.count; j++) {
      const i = geo.index!.getX(j)
      const shift = Math.abs(left.getX(i) - pos.getX(i))
      if (left.getY(i) > 1.67) head = Math.max(head, shift)
      if (left.getY(i) < 1.45) lower = Math.max(lower, shift)
    }
    expect(head).toBeGreaterThan(0.1)
    expect(lower).toBeLessThan(0.0001)
  }
  body.dispose()
  material.dispose()
})
