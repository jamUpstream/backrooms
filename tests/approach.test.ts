import { it, expect } from 'vitest'
import { availableApproaches, findApproach } from '../src/gen/approach'
import { room } from '../src/gen/room'
import { mouth, passageAt, terrain } from '../src/gen/routes'
import { SPAWN, SIZE, type Level } from '../src/gen/types'
import { resolve } from '../src/player/player'
import { opening } from '../src/player/travel'

it('puts developer arrivals on clear level ground facing usable entrances on all levels', () => {
  for (let seed = 0; seed < 100; seed++)
    for (let id = 0; id < 11; id++) {
      const level = id as Level,
        deck = (seed % 5) - 2
      const from = { x: SPAWN.x + 12 * ((seed % 12) - 5), z: SPAWN.z - 12 * (seed % 9) }
      for (const k of availableApproaches(level)) {
        const p = findApproach(seed, level, deck, from, k)
        const name = [seed, id, deck, k].join('/')
        if (!p) throw Error('missing ' + name)
        const i = Math.floor(p.x / SIZE),
          j = Math.floor(p.z / SIZE)
        const r = room(seed, i, j, level, deck)
        const b = r.solids.find((b) => resolve({ ...p }, b, 0.28))
        if (b || terrain(seed, level, p.x, p.z, deck) !== 0)
          throw Error('blocked ' + name + JSON.stringify({ p, b }))
        if (k === 'pit' || k === 'plunge') {
          if (!r.cuts.some((c) => c.x === p.x && c.z < p.z && p.z - c.z < 5))
            throw Error('wrong cut ' + name)
          if (k === 'plunge' && !r.solids.some((c) => c.x === p.x && c.plunge && c.z < p.z))
            throw Error('guarded ' + name)
          continue
        }
        const l = passageAt(seed, i, j, level, deck)!
        const target = l.kind === 'ladder' ? l : mouth(l)
        if (p.x !== target.x || (p.z - target.z) * Math.cos(p.yaw) <= 0)
          throw Error('wrong facing ' + name)
        if (k === 'vent' && l.kind !== 'vent') throw Error(name)
        if (k === 'stairwell' && (l.to === level || l.kind !== 'stairs')) throw Error(name)
        if (k === 'climb' || k === 'descend' || k === 'upstairs' || k === 'downstairs') {
          if (l.to !== level || l.storey !== deck + (['climb', 'upstairs'].includes(k) ? 1 : -1))
            throw Error(name)
        }
      }
    }
}, 30000)
it('is deterministic and can find a different example from the initial approach', () => {
  for (const k of availableApproaches(0)) {
    const a = findApproach(2417, 0, 0, SPAWN, k)!
    expect(findApproach(2417, 0, 0, SPAWN, k)).toEqual(a)
    const b = findApproach(2417, 0, 0, a, k)
    expect(b).toBeDefined()
    expect(b).not.toEqual(a)
  }
})
it('clears the bottom riser and overlaps both rail ends at the cut plane', () => {
  for (const storey of [0, 1]) {
    const link = passageAt(2417, 2, 0, 0, storey)!
    const aperture = opening(link)
    expect(aperture.y - aperture.h).toBeLessThan(-2.38 * link.side - 0.085)
    const rails = room(2417, 2, 0, 0, storey).boxes.filter((b) => b.round && b.stairSide && b.d > 5)
    expect(rails.length).toBe(2)
    for (const b of rails) expect((b.d * Math.cos(b.pitch!)) / 2).toBeGreaterThan(2.4)
  }
})
