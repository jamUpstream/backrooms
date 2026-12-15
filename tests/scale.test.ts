import { expect, it } from 'vitest'
import { Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { Navigation } from '../src/ai/navigation'
import { Entity } from '../src/entities/encounters'
import { buildFor } from '../src/entities/scale'
import { Body } from '../src/render/bodies'
import { room } from '../src/gen/room'

it('contains the expanded animated silhouettes within the swept radii and headroom', () => {
  const tiles = new Map([['0,0', room(2417, 0, 0, 4)]])
  const nav = new Navigation({ seed: 2417, storey: 0, level: 4, tiles })
  nav.sync()
  const q = { x: 6, z: 4 }
  const material = new MeshBasicNodeMaterial()
  for (const kind of ['watcher', 'dark', 'standing', 'listener'] as const) {
    for (const seed of [81, 87]) {
      const form = buildFor(nav, q, kind, seed)
      expect(form.large).toBe(true)
      const actor = new Entity(kind, q, seed, form)
      const group = new Group()
      const body = new Body(actor, group, material)
      const mesh = group.children[0] as Mesh
      const g = mesh.geometry
      let radius = 0,
        height = 0
      for (let i = 0; i < 48; i++) {
        actor.stride = kind === 'standing' ? 0 : i * 0.053
        actor.age = i * 0.39
        body.update(nav, q)
        const pos = g.getAttribute('position')
        for (let j = 0; j < g.drawRange.count; j++) {
          const v = g.index!.getX(j)
          const x = pos.getX(v) * mesh.scale.x,
            z = pos.getZ(v) * mesh.scale.z
          radius = Math.max(radius, Math.sqrt(x * x + z * z))
          height = Math.max(height, pos.getY(v) * mesh.scale.y)
        }
      }
      expect(radius, kind + ' footprint seed ' + seed).toBeLessThanOrEqual(form.radius)
      expect(height, kind + ' height seed ' + seed).toBeLessThanOrEqual(form.height)
      body.dispose()
    }
  }
  material.dispose()
})
