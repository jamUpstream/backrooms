import { bellCart, visitorChair } from '../src/gen/furniture'
import { furniture } from '../src/render/furniture'
import type { Box, Room } from '../src/gen/types'
import { it, expect } from 'vitest'
import { exhibits, locateExhibit, type Exhibit } from '../src/gen/showcase'
import { room } from '../src/gen/room'
import { resolve } from '../src/player/player'

it('finds clear, repeatable developer views of generated rooms and furniture', () => {
  const keys = Object.keys(exhibits) as Exhibit[]
  for (const seed of [2417, -15751, 0xaea3b00, ...Array.from({ length: 97 }, (_, i) => i)]) {
    for (const key of keys) {
      const p = locateExhibit(seed, key)
      if (!p) throw new Error('Unreachable ' + key + ' ' + seed)
      if (seed === 2417) expect(locateExhibit(seed, key)).toEqual(p)
      const [i, j] = p.id.split(',').map(Number)
      const r = room(seed, i, j, p.level, p.storey)
      expect(r.solids.some((s) => resolve({ ...p }, s, 0.34))).toBe(false)
      expect(r.cuts).toHaveLength(0)
      expect(Number.isFinite(p.yaw + p.pitch)).toBe(true)
      if (seed === 2417) {
        const next = locateExhibit(seed, key, p.id)
        expect(next).toBeDefined()
        expect(next?.id).not.toEqual(p.id)
      }
    }
  }
}, 30000)

it('seats both ends of each bent chair rail in a foot and the cart arches in their sockets', () => {
  for (const side of [-1, 1]) {
    const r: Room = { x: 0, z: 0, h: 3, boxes: [], solids: [], cuts: [], lamps: [] }
    visitorChair(r, 2, 4, side, 0x665533)
    bellCart(r, 8, 5, side, 123)
    function ends(profile: 'chairFrame' | 'trolleyBow', socket: (b: Box) => boolean) {
      const g = furniture[profile]()
      const rails = r.boxes.filter((b) => b.profile === profile)
      expect(rails).toHaveLength(2)
      for (const rail of rails)
        for (const t of [0, 1]) {
          const p = g.parameters.path.getPoint(t)
          const x = rail.x + Math.cos(rail.a) * p.x + Math.sin(rail.a) * p.z
          const z = rail.z + Math.cos(rail.a) * p.z - Math.sin(rail.a) * p.x
          const mount = r.boxes.find((b) => socket(b) && Math.hypot(b.x - x, b.z - z) < 0.001)
          expect(mount).toBeDefined()
          expect(p.y).toBeLessThan(mount!.y + mount!.d / 2)
          expect(p.y).toBeGreaterThan(0)
        }
      g.dispose()
    }
    ends('chairFrame', (b) => !!b.round && b.w === 0.041)
    ends('trolleyBow', (b) => !!b.round && b.w === 0.099)
    const wheels = r.boxes.filter((b) => b.round && b.w === 0.178)
    expect(wheels).toHaveLength(4)
    for (const wheel of wheels) expect(wheel.y - wheel.w / 2).toBeCloseTo(0)
  }
})
