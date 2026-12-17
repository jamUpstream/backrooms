import { expect, it } from 'vitest'
import { type BufferAttribute, Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { Navigation } from '../src/ai/navigation'
import { Entity } from '../src/entities/encounters'
import { buildFor, standard } from '../src/entities/scale'
import { appearanceOf, variants } from '../src/entities/variants'
import { Body } from '../src/render/bodies'
import { room } from '../src/gen/room'

const kinds = Object.keys(variants) as (keyof typeof variants)[]
const q = { x: 6, z: 4 }
it('chooses a stable majority of originals without consuming AI randomness or applying live overrides', () => {
  for (const kind of kinds) {
    const counts = [0, 0, 0]
    for (let seed = 0; seed < 500; seed++) {
      const a = new Entity(kind, q, seed),
        b = new Entity(kind, q, seed)
      const form = appearanceOf(a)
      const options: readonly string[] = variants[kind]
      const index = options.indexOf(form)
      counts[index]++
      a.previewVariant = variants[kind][(index + 1) % 3]
      a.test = 'live'
      expect(appearanceOf(a)).toEqual(appearanceOf(b))
      expect(a.rng()).toEqual(b.rng())
      a.test = 'hold'
      expect(appearanceOf(a)).toBe(a.previewVariant)
    }
    expect(counts[0]).toBeGreaterThan(250)
    expect(counts[1]).toBeGreaterThan(50)
    expect(counts[2]).toBeGreaterThan(50)
  }
})
const nav = new Navigation({
  seed: 2417,
  storey: 0,
  level: 4,
  tiles: new Map([['0,0', room(2417, 0, 0, 4)]]),
})
nav.sync()
it.each(kinds)(
  'fits each %s variant in the same clearance and preserves the original mesh budget',
  (kind) => {
    const material = new MeshBasicNodeMaterial()
    const expanded = buildFor(nav, q, kind, 87)
    for (const form of expanded.large ? [standard(kind, 87), expanded] : [expanded]) {
      const a = new Entity(kind, q, 87, form)
      a.test = 'hold'
      const group = new Group()
      const body = new Body(a, group, material)
      const mesh = group.children[0] as Mesh
      const geometry = mesh.geometry
      const pos = geometry.attributes.position as BufferAttribute
      const shapes = new Set<number>()
      const counts = new Set<number>()
      for (const variant of variants[kind]) {
        a.previewVariant = variant
        let r = 0,
          height = 0,
          floor = 0
        for (let f = 0; f < 20; f++) {
          a.age = f * 0.57
          a.stride = kind === 'standing' || kind === 'sitter' || kind === 'witness' ? 0 : f * 0.085
          body.update(nav, q)
          const count = pos.updateRanges[0].count / 3
          counts.add(count)
          let signature = 0
          for (let i = 0; i < count; i++) {
            const x = pos.getX(i) * mesh.scale.x,
              y = pos.getY(i) * mesh.scale.y,
              z = pos.getZ(i) * mesh.scale.z
            r = Math.max(r, x * x + z * z)
            height = Math.max(height, y)
            floor = Math.min(floor, y)
            signature += x * x + y * y + z * z
          }
          if (f === 0) {
            shapes.add(signature)
            if (kind === 'watcher') {
              const before = pos.array.slice(0, count * 3)
              a.age += 2.4
              body.update(nav, q)
              expect(before.every((v, i) => pos.array[i] === v)).toBe(true)
            }
          }
        }
        const key = kind + ' ' + variant + ' ' + (form.large ? 'large' : 'normal')
        expect.soft(Math.sqrt(r), key + ' radius').toBeLessThanOrEqual(form.radius)
        expect.soft(height, key + ' height').toBeLessThanOrEqual(form.height)
        expect.soft(floor, key + ' floor').toBeGreaterThanOrEqual(-0.01)
      }
      expect(counts.size).toBe(1)
      expect(shapes.size).toBe(3)
      body.dispose()
    }
    material.dispose()
  },
)
