import { it, expect } from 'vitest'
import { type BufferAttribute, Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { Body } from '../src/render/bodies'
import { Appearance } from '../src/entities/peekers/family'
import { grip, peeking, slit, walker } from '../src/entities/peekers/rig'
import { dimensions, type Species } from '../src/entities/peekers/sites'
import { Navigation } from '../src/ai/navigation'

const nav = new Navigation({ level: 7, seed: 2417, storey: 0, tiles: new Map() })
const material = new MeshBasicNodeMaterial()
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
