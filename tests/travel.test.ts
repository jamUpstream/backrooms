import { expect, it, describe } from 'vitest'
import { Player, resolve } from '../src/player/player'
import { Traversal } from '../src/player/travel'
import { link, terrain, junction, district, pit, duct, kinds, type Link } from '../src/gen/routes'
import { room } from '../src/gen/room'
import { meshRoom } from '../src/render/geometry'
import { type Level, SIZE } from '../src/gen/types'

const levels: Level[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
describe('camera lean', () => {
  it('moves the camera left and right without moving the body, then eases back', () => {
    for (const [key, sign] of [
      ['KeyQ', -1],
      ['KeyE', 1],
    ] as const) {
      const p = new Player()
      p.yaw = 0
      p.keys.add(key)
      for (let i = 0; i < 35; i++) p.update(1 / 60, [], () => true, false)
      expect(p.cameraX).toBeCloseTo(6 + sign * 0.35)
      expect(p.roll * sign).toBeLessThan(-0.1)
      expect(p.x).toBe(6)
      p.keys.clear()
      for (let i = 0; i < 45; i++) p.update(1 / 60, [], () => true, false)
      expect(p.cameraX).toBeCloseTo(6)
    }
  })
  it('limits extension at a wall, including after a turn', () => {
    const p = new Player()
    p.yaw = 0
    p.keys.add('KeyE')
    const wall = { x: 6, z: p.z - 0.36, w: 4, d: 0.1, a: 0 }
    for (let i = 0; i < 30; i++) p.update(1 / 60, [wall], () => true, true)
    p.yaw = Math.PI / 2
    p.update(1 / 60, [wall], () => true, true)
    expect(p.cameraZ).toBeGreaterThanOrEqual(p.z - 0.16)
    expect(p.cameraZ).toBeLessThan(p.z)
  })
  it('allows crouch walking while leaning and stops the camera at an unloaded edge', () => {
    const p = new Player()
    const loaded = (x: number) => x >= 5.8
    p.yaw = 0
    const start = p.z
    p.keys = new Set(['KeyC', 'KeyQ', 'KeyW'])
    for (let i = 0; i < 60; i++) {
      p.update(1 / 60, [], loaded, false)
      expect(loaded(p.cameraX)).toBe(true)
    }
    expect(p.cameraX).toBeLessThan(5.9)
    expect(p.x).toBe(6)
    expect(p.eye).toBeLessThan(1.13)
    expect(p.z).toBeLessThan(start - 0.9)
    p.keys.add('KeyE')
    for (let i = 0; i < 45; i++) p.update(1 / 60, [], loaded, false)
    expect(p.lean).toBe(0)
    expect(p.roll).toBeCloseTo(0)
  })
})
describe('passages', () => {
  it('repeats seeded routes, avoids spawn and connects the full floor graph', () => {
    for (let seed = 0; seed < 100; seed++) {
      const sets = levels.map((l) => new Set([l]))
      const seen = new Set<string>()
      for (let x = -5; x <= 5; x++)
        for (let z = -5; z <= 5; z++) {
          const c = district(seed, x, z)
          for (const level of levels) {
            const a = link(seed, c.x, c.z, level)
            if (JSON.stringify(a) !== JSON.stringify(link(seed, c.x, c.z, level)))
              throw Error('unstable')
            if (!a) continue
            if (!junction(seed, c.x, c.z) || Math.hypot(a.x - 6, a.z - 10.95) < 50) throw Error('spawn')
            const b = link(seed, c.x, c.z, a.to)!
            if (b.to !== level || b.kind !== a.kind || a.offset !== -b.offset || a.to === level)
              throw Error('invalid pair')
            if (a.kind !== 'drop' || a.side === 1) sets[level].add(a.to)
            seen.add(a.kind)
          }
        }
      expect(seen.size).toBe(kinds.length)
      for (const l of sets[0]) for (const n of sets[l]) sets[0].add(n)
      expect(sets[0].size).toBe(11)
    }
  })
  it('every type has clear entry, exit and revisit points, in both directions across 100 seeds', () => {
    for (let seed = 0; seed < 100; seed++)
      for (const level of levels) {
        const checked = new Set<string>()
        for (let u = -5; u < 6 && checked.size < 7; u++)
          for (let v = -5; v < 6; v++) {
            const c = district(seed, u, v),
              a = link(seed, c.x, c.z, level)
            if (!a || checked.has(a.kind)) continue
            checked.add(a.kind)
            const b = link(seed, c.x, c.z, a.to)!,
              r = room(seed, c.x, c.z, b.level)
            const points = [{ x: b.x + 3, z: b.z + 3.86 }]
            if (b.kind === 'vent') points.push(...duct(b))
            else
              points.push({
                x: b.x,
                z:
                  b.z +
                  (b.kind === 'ladder'
                    ? 1.41
                    : b.kind === 'stairs'
                      ? b.side * 4.77
                      : b.kind === 'drop'
                        ? 0
                        : b.side * 0.72),
              })
            for (const q of points)
              for (const block of r.solids) {
                if (block.gate || block.duct) continue
                if (resolve({ ...q }, block))
                  throw Error('blocked ' + JSON.stringify({ b, q, block, seed }))
              }
          }
        expect(checked.size).toBe(7)
      }
  }, 30000)
  function sample(kind: string, side = 1, bend = false) {
    for (let seed = 0; seed < 5000; seed++) {
      const a = link(seed, 0, -5, 0)
      if (a?.kind === kind && a.side === side && (!bend || duct(a).at(-1)!.x !== a.x)) return { a, seed }
    }
    throw Error('missing ' + kind)
  }
  function walk(a: Link, seed: number, p: Player) {
    const t = new Traversal()
    let current = a
    const r = [room(seed, 0, -5, a.level), room(seed, 0, -5, a.to)]
    function tick(n = 1, ready = true) {
      for (let i = 0; i < n; i++) {
        const l = t.update(
          p,
          1 / 60,
          seed,
          current.level,
          r[Number(current !== a)].solids,
          () => true,
          false,
          current,
          ready,
        )
        if (l !== undefined) current = l === a.level ? a : link(seed, 0, -5, l)!
        p.keys.delete('Space')
      }
      return current.level
    }
    return { t, tick }
  }
  for (const s of [1, -1]) {
    it('stops on a ladder, reverses across the seam and dismounts ' + s, () => {
      const { a, seed } = sample('ladder', s)
      const p = new Player()
      p.x = a.x
      p.z = a.z + 1.4
      p.keys = new Set(['Space', 'KeyW'])
      const { t, tick } = walk(a, seed, p)
      tick(1, false)
      expect(t.active).toBe(false)
      p.keys.add('Space')
      for (let n = 0; n < 400 && tick() === a.level; n++) {}
      expect(tick()).toBe(a.to)
      p.keys.clear()
      const height = p.eye
      tick(60)
      expect(p.eye).toBe(height)
      p.keys.add('KeyS')
      expect(tick(350)).toBe(a.level)
      expect(t.active).toBe(false)
      expect(p.battery).toBe(1)
    })
    it('blocks upright entry and permits steering into and back out of a bent duct ' + s, () => {
      const { a, seed } = sample('vent', s, true)
      const p = new Player(),
        cells = duct(a),
        end = cells.at(-1)!
      p.x = end.x
      p.z = end.z + 1.21 * s
      p.yaw = s === 1 ? 0 : Math.PI
      const { tick, t } = walk(a, seed, p)
      p.keys.add('KeyW')
      tick(75)
      expect((p.z - end.z) * s).toBeGreaterThan(0.65)
      p.keys.add('KeyC')
      const go = (x: number, z: number) => {
        for (let i = 0; i < 230 && Math.hypot(x - p.x, z - p.z) > 0.024; i++) {
          p.yaw = Math.atan2(p.x - x, p.z - z)
          tick()
        }
        expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(0.03)
      }
      for (const c of [...cells].reverse()) go(c.x, c.z)
      expect(t.low).toBe(true)
      go(a.x, a.z - s * 0.44)
      expect(tick()).toBe(a.to)
      for (const c of cells) go(c.x, c.z)
      go(end.x, end.z + 1.21 * s)
      expect(tick()).toBe(a.level)
    })
  }
  it('keeps the eye trajectory continuous through a floor opening', () => {
    const { a, seed } = sample('drop')
    const p = new Player()
    p.x = a.x
    p.z = a.z
    const { tick } = walk(a, seed, p)
    let previous = p.eye
    for (let i = 0; i < 100; i++) {
      const floor = tick()
      const y = p.eye + (floor === a.to ? a.offset : 0)
      expect(Math.abs(y - previous)).toBeLessThan(0.22)
      previous = y
    }
    expect(previous).toBeCloseTo(1.7 + a.offset)
  })
  for (const k of ['stairs', 'drop', 'lift', 'door', 'wall'])
    it('crosses a ' + k + ' using movement or the lift button', () => {
      const { a, seed } = sample(k)
      const p = new Player()
      p.x = a.x
      p.z = a.z + (k === 'stairs' ? 5.1 : 1.42)
      p.yaw = 0
      const { tick } = walk(a, seed, p)
      p.keys.add(k === 'lift' ? 'Space' : 'KeyW')
      expect(tick(k === 'stairs' ? 195 : 114)).toBe(a.to)
    })
  it('cuts a guarded pit, with a stair path to its floor', () => {
    expect(pit(2417, 0, -1)).toBe(true)
    const r = room(2417, 0, -1)
    expect(r.cuts[0].ceiling).toBe(false)
    expect(terrain(2417, 0, 3, 2.8 - SIZE)).toBeCloseTo(-2.38)
    expect(terrain(2417, 0, 3, 8.5 - SIZE)).toBe(0)
    const { vertices, indices } = meshRoom(r, [r])
    for (let i = 0; i < indices.length; i += 3) {
      let x = 0,
        z = 0,
        flat = true
      for (let j = 0; j < 3; j++) {
        const offset = indices[i + j] * 21
        x += vertices[offset] / 3
        z += vertices[offset + 2] / 3
        if (vertices[offset + 1] !== 0) flat = false
      }
      if (flat && Math.abs(x - 3) < 1.17 && z + SIZE > 1.95 && z + SIZE < 8.14)
        throw Error('Floor covers the pit')
    }
  })
})
