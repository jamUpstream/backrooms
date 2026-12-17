import { expect, it } from 'vitest'
import { findApproach } from '../src/gen/approach'
import { flight, along, length } from '../src/entities/stairs'
import { Group, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import { Body } from '../src/render/bodies'
import { layerTag, passageAt, terrain } from '../src/gen/routes'
import { room } from '../src/gen/room'
import { SPAWN, type Level } from '../src/gen/types'
import { Encounters, Entity } from '../src/entities/encounters'
import { listenerForm } from '../src/entities/scale'
import { EncounterGap } from '../src/entities/pacing'
import { Family } from '../src/entities/peekers/family'
import { distance } from '../src/ai/navigation'

function field(seed: number, level: Level, storey: number, i: number, j: number) {
  const tiles = new Map<string, ReturnType<typeof room>>()
  for (let x = i - 1; x <= i + 1; x++)
    for (let z = j - 1; z <= j + 1; z++) tiles.set(x + ',' + z, room(seed, x, z, level, storey))
  return { seed, level, storey, tiles }
}

for (const kind of ['stairwell', 'upstairs', 'downstairs', 'winding'] as const) {
  it('follows the player along the actual treads and across the portal on ' + kind, () => {
    const seed = 2417
    const start = findApproach(seed, 0, 0, SPAWN, kind)!
    const i = Math.floor(start.x / 12),
      j = Math.floor(start.z / 12)
    const l = passageAt(seed, i, j, 0)!
    const far = passageAt(seed, i, j, l.to, l.storey ?? 0)!
    for (const actor of ['watcher', 'listener'] as const) {
      const ai = new Encounters(field(seed, 0, 0, i, j))
      const pos = flight(l, (length(l) + 0.72) * l.side)
      pos.z += l.side * (l.returns ? -1 : 1) * 0.84
      const e = new Entity(
        actor,
        pos,
        21,
        actor === 'listener' ? listenerForm(21, 0.71) : undefined,
      )
      ai.list = [e]
      ai.passage = l
      ai.grace = 0
      e.set('chase')
      const p = {
        ...start,
        step: true,
        eye: 1.7,
        half: 0.78,
        crouch: false,
        sprint: true,
        torch: false,
        click: false,
        hidden: false,
      }
      let crossed = false
      let last = { x: e.x, z: e.z, y: 0 }
      for (let k = 0; k < 900; k++) {
        const s = (length(l) + 0.5 - k * 0.055) * l.side
        const active = s * l.side < 0 ? far : l
        const q = flight(active, s)
        if (active === far && !crossed) {
          ai.transfer(field(seed, l.to, l.storey ?? 0, i, j), true, false, l)
          expect(ai.list[0] === e).toBe(true)
          // Before the pursuer crosses, render its body on the source side
          // of the portal, using the new scene's elevation origin.
          const group = new Group(),
            mat = new MeshBasicNodeMaterial()
          const body = new Body(e, group, mat)
          body.update(ai.nav, p)
          const mesh = group.children[0] as Mesh
          expect(Math.floor(mesh.geometry.attributes.surface.getX(0) / 32)).toBe(
            96 + layerTag(l.level, 0),
          )
          expect(mesh.position.y + l.offset).toBeCloseTo(last.y, 2)
          body.dispose()
          mat.dispose()
          crossed = true
        }
        if (Math.abs(s) < length(l) + 0.6) {
          p.x = q.x
          p.z = q.z
          p.eye = q.y + 1.7
        } else {
          p.x = q.x + 1.35
          p.z =
            flight(far, far.side * (length(far) + 0.72)).z +
            far.side * (far.returns ? -1 : 1) * 0.04
        }
        p.yaw = Math.atan2(e.x - p.x, e.z - p.z)
        ai.update(p, 1 / 60, false)
        if (k === 115) expect(!!e.stairs).toBe(true)
        const y = ai.nav.ground(e) + (crossed ? l.offset : 0)
        expect(distance(e, last)).toBeLessThan(0.07)
        expect(Math.abs(y - last.y)).toBeLessThan(0.05)
        last = { x: e.x, z: e.z, y }
        if (e.stairs) {
          const upper = e.stairs.position * l.side >= 0
          const path = upper ? l : far
          const actual = terrain(seed, path.level, e.x, e.z, upper ? 0 : (l.storey ?? 0))
          expect(Math.abs(y - actual - (upper ? 0 : l.offset))).toBeLessThan(0.01)
          if (Math.abs(e.stairs.position) < length(l) - 0.01) expect(along(path, e)).toBeDefined()
          if (actor === 'watcher' && k === 75) {
            p.yaw -= Math.PI
            ai.update(p, 1 / 60, false)
            expect(distance(e, last)).toBe(0)
          }
        } else if (crossed) break
      }
      expect(crossed).toBe(true)
      expect(e.stairs).toBeUndefined()
      expect(Math.abs(last.y - l.offset)).toBeLessThan(0.01)
    }
  })
}
it('gives the active encounter exclusive time across both land schedulers', () => {
  const ai = new Encounters(field(2417, 0, 0, 0, 0), 'relentless')
  const group = new Family(),
    gap = new EncounterGap()
  const o = {
    hostile: true,
    smilers: true,
    creatures: true,
    peekers: true,
    mode: 'relentless' as const,
  }
  const p = {
    x: 6,
    z: 6,
    yaw: 0,
    pitch: 0,
    step: true,
    eye: 1.7,
    half: 1.25,
    crouch: false,
    sprint: false,
    torch: false,
    click: false,
    hidden: false,
  }
  const identities = new Set<Entity>()
  let last = -100,
    previous: Entity | undefined
  for (let i = 0; i < 2400; i++) {
    p.yaw += 0.07
    gap.advance(0.1, o.mode, !!(ai.list.length || group.list.length))
    ai.update(p, 0.1, true, gap.available(ai.list, group.list))
    group.update({ nav: ai.nav }, p, 0.1, o, false, () => {}, gap.available(ai.list, group.list))
    const actors = [...ai.list, ...group.list]
    expect(actors.length).toBeLessThanOrEqual(1)
    if (actors.length) {
      if (previous !== actors[0]) expect(i - last).toBeGreaterThanOrEqual(28)
      previous = actors[0]
      last = i
      identities.add(previous)
    }
  }
  expect(identities.size).toBeGreaterThan(2)
})

it('retimes the quiet gap and cancels it when encounters are switched off', () => {
  const gap = new EncounterGap()
  gap.advance(0, 'normal', true)
  gap.advance(3, 'normal', false)
  expect(gap.available()).toBe(false)
  gap.advance(6, 'rare', false)
  expect(gap.available()).toBe(false)
  gap.advance(0.25, 'relentless', false)
  expect(gap.available()).toBe(true)
  gap.advance(0, 'rare', true)
  gap.advance(0, 'off', false)
  expect(gap.available()).toBe(true)
})
