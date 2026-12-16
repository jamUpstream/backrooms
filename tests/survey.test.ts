import { it, expect } from 'vitest'
import { names, passageAt, wing, wings, wingLocation } from '../src/gen/routes'
import { sublevels } from '../src/gen/sublevels'
import type { Level } from '../src/gen/types'
import { brief, floors, survey } from '../src/objectives/survey'
import { first, advance } from '../src/objectives/progress'
import { generate } from '../src/objectives/plan'
import { emptyBook, kinds, type Task } from '../src/save/schema'
import { entry } from '../src/journal/book'
import { equipment } from '../src/render/equipment'
import { stains } from '../src/render/stains'
import { Fauna } from '../src/render/water/fauna'
import { Aquatic, species } from '../src/entities/water/tide'
import { site } from '../src/water/volumes'

it('requires every named floor and wing even with repeated visits and optional discoveries', () => {
  const book = emptyBook()
  for (const id of ['Outside', 'Motion', 'Vast hall', ...floors, ...wings.slice(1)])
    entry(book.places, id, () => '').count += 10
  expect(survey(book).left).toBe(1)
  const last = entry(book.places, wings[0], () => '')
  expect(survey(book).left).toBe(1)
  last.count++
  expect(survey(JSON.parse(JSON.stringify(book))).counts).toEqual(['25/25 floors', '9/9 wings'])
  for (const id of [...floors, ...wings]) {
    const e = book.places.find((q) => q.id === id)!
    e.count = 0
    expect(survey(book).left).toBe(1)
    e.count = 1
  }
})
it('has reciprocal passage links to all required levels, named storeys and real wings in 100 seeds', () => {
  for (const seed of [2417, ...Array.from({ length: 100 }, (_, i) => i)]) {
    const accessible = new Set<Level>([0])
    for (const level of accessible) {
      for (let i = -10; i <= 10 && accessible.size < names.length; i++)
        for (let j = -10; j <= 10; j++) {
          const dest = passageAt(seed, i, j, level)
          if (!dest || dest.storey !== undefined || dest.kind === 'drop') continue
          if (passageAt(seed, i, j, dest.to)?.to === level) accessible.add(dest.to)
        }
    }
    expect(accessible.size).toBe(names.length)
    for (const { level, storey } of sublevels) {
      let found = false
      for (const x of [-2, 2]) {
        const dest = passageAt(seed, x, 0, level, storey)
        if (
          dest?.storey === storey - Math.sign(storey) &&
          passageAt(seed, x, 0, level, dest.storey)?.storey === storey
        )
          found = true
      }
      expect(found).toBe(true)
    }
    for (const id of wings) {
      const p = wingLocation(seed, id)!
      expect(wing(seed, Math.floor(p.x / 12), Math.floor(p.z / 12))).toBe(id)
    }
  }
})
it('keeps exact bearings and range out of every player clue and holds each final door for exploration', () => {
  for (const kind of kinds) {
    const plan = generate(2417, kind),
      task: Task = { kind, difficulty: 1, step: 0, hints: [first(plan)] }
    const incomplete = survey(emptyBook())
    for (const s of plan.steps) {
      const text = brief(plan, task, incomplete)
      if (s.door) expect(text).toMatch(/Visit the remaining/)
      advance(plan, task)
      expect([text, ...task.hints].join(' ')).not.toMatch(
        /north|east|west|south|\d+ m\b|near the|take the/i,
      )
    }
    const geo = equipment(kind)
    expect(geo.attributes.position.count).toBeGreaterThan(5000)
    geo.computeBoundingSphere()
    expect(geo.boundingSphere!.radius).toBeLessThan(0.35)
  }
})
it('makes isolated repeatable clusters without drawing either end of a path', () => {
  const route = Array.from({ length: 400 }, (_, i) => ({ x: i * 0.25, z: 1 }))
  const draw = () =>
    stains(2417, { level: 0, storey: 0, x: 0, z: 1 }, [route], false)!.attributes.position.array
  const a = draw()
  expect(a).toEqual(draw())
  const bins = new Set<number>()
  for (let i = 0; i < a.length; i += 3) bins.add(Math.floor(a[i]))
  expect(Math.min(...bins)).toBeGreaterThan(2)
  expect(Math.max(...bins)).toBeLessThan(96)
  expect(bins.size).toBeLessThan(16)
})
it('fits five full colonies and each aquatic rig into the shared dynamic buffers', () => {
  const fauna = new Fauna()
  for (const kind of species) {
    const w = site(2417, 1, -1)
    fauna.draw(
      Array.from({ length: 5 }, () => new Aquatic(kind, w)),
      w.x,
      0,
      w.z,
    )
    const geo = fauna.mesh.geometry
    expect(geo.drawRange.count).toBeGreaterThan(10000)
    expect(geo.drawRange.count).toBeLessThanOrEqual(geo.index!.count)
    expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true)
  }
})
