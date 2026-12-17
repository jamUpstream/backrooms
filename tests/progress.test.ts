import { ObjectiveView } from '../src/render/objective'
import { it, expect } from 'vitest'
import {
  emptyBook,
  read,
  checksum,
  seal,
  recover,
  safe,
  type Run,
  type RecordFile,
  kinds,
} from '../src/save/schema'
import { Deltas, address, validPose } from '../src/save/deltas'
import { Pack, notes, supply } from '../src/player/supplies'
import { room } from '../src/gen/room'
import { SPAWN } from '../src/gen/types'
import { generate, pick, validate } from '../src/objectives/plan'
import { advance, pocket, trails, first, direction } from '../src/objectives/progress'
import { entry, observe, once, caught } from '../src/journal/book'
import { Bindings, padKeys } from '../src/player/bindings'
import { distance } from '../src/ai/navigation'
import { resolve } from '../src/player/player'
const run = (): Run => ({
  level: 3,
  storey: -1,
  seed: 2417,
  x: -7.084,
  z: 90.1,
  eye: 1.11,
  height: 1.12,
  lean: 0.1,
  pitch: -0.08,
  yaw: 1.8,
  roll: 0.01,
  stamina: 0.46,
  exhausted: false,
  battery: 0.45,
  torch: true,
  hasTorch: true,
  lowered: true,
  seconds: 876.41,
  clock: 300,
  deaths: 3,
  discoveries: 2,
  catches: 2,
  mercy: 11.1,
  pack: JSON.stringify([['0/0/1/1'], [0, 1, 2, 3, 4, 5], [2, 1]]),
  intro: true,
  rareUsed: true,
  directory: [['Yellow Rooms', { level: 0, storey: 0, ...SPAWN }]],
  seen: [1, 3],
  cover: null,
  task: { kind: 'Fuse chain', step: 1, hints: ['Lift'], difficulty: 1 },
  book: emptyBook(),
  changes: [],
  motion: {
    time: 17.264,
    elapsed: 3,
    travelled: 13,
    reveal: 4,
    mounted: true,
    back: { level: 0, storey: 0, ...SPAWN },
  },
})
it('round trips player, posture, supplies, damage, time, flags, motion and directory', () => {
  const r = run()
  const f = seal(r, '', 200)
  const imported = read(JSON.parse(JSON.stringify(f)))
  expect(imported).toEqual(f)
  expect(Pack.load(imported.run.pack).save()).toBe(r.pack)
  for (const bad of [
    { ...f, run: { ...r, battery: 0.22 } },
    { ...f, version: 20 },
    { ...f, preview: { ...f.preview, name: 'wrong' } },
  ])
    expect(() => read(bad)).toThrow()
  expect(() => read(seal({ ...r, stamina: 2 }, '', 200))).toThrow()
  expect(() => read(seal(r, 'javascript:bad', 100))).toThrow()
})
it('migrates each previous schema, recovers corrupt or failed migrations without altering originals', () => {
  const backup = seal(run(), '', 15)
  const old = { version: 1, preview: backup.preview, run: { ...backup.run, book: undefined } }
  const v1 = JSON.parse(JSON.stringify({ ...old, checksum: checksum(old) }))
  expect(read(read(v1)).run).toEqual(backup.run)
  const bad = { ...old, run: { ...old.run, pack: 'invalid' } }
  for (const current of [
    { ...backup, checksum: 'bad' },
    { ...bad, checksum: checksum(bad) } as unknown as RecordFile,
  ]) {
    const original = JSON.stringify(current)
    expect(recover({ current, backup })).toEqual({ file: backup, recovered: true })
    expect(() => recover({ current })).toThrow(/kept/)
    expect(JSON.stringify(current)).toBe(original)
  }
})
it('excludes every unsafe combination from the autosave gate', () => {
  for (let i = 0; i < 16; i++) expect(safe(!!(i & 1), !!(i & 2), !!(i & 4), !!(i & 8))).toBe(!i)
})
it('preserves item and use records independently of capped changes and resets invalid transforms', () => {
  const d = new Deltas([], 2, 4)
  for (const x of [0, 100, 1])
    for (let i = 0; i < 4; i++) d.put(address(0, 0, x, 0), String(i), [i])
  expect(d.snapshot().map((a) => a.id)).toEqual(['2', '3', '2', '3'])
  expect(d.chunks.has('0/0/100/0')).toBe(false)
  expect(validPose([1, 0.4, 1, 0, 0, 0, 1], [{ x: 1, z: 1, w: 0.2, d: 1, a: 0.5 }], 3)).toBe(false)
  expect(validPose([1, -2, 1, 0, 0, 0, 1], [], 3)).toBe(false)
  const pack = new Pack()
  const cell = { kind: 0, id: '0/0/3/3', x: 6, z: 6, y: 0, page: 0 }
  pack.take(cell)
  expect(pack.use(0, { battery: 0.13, hasTorch: true, stamina: 1, exhausted: false })).toBe(true)
  const restored = Pack.load(pack.save())
  expect(restored.count).toEqual([0, 0])
  expect(restored.take(cell)).toBe(false)
})
it('replays sparse poses, doors and pickups over regenerated rooms across 50 seeds', () => {
  for (let seed = 0; seed < 50; seed++) {
    const d = new Deltas(),
      pack = new Pack()
    let moved = false,
      door = false,
      taken = false
    for (let i = 1; i < 260 && !(moved && door && taken); i++) {
      const a = room(seed, i, 1, 5),
        key = address(5, 0, i, 1)
      const item = supply(seed, a)
      if (item && !taken) {
        pack.take(item)
        taken = true
      }
      const bank = a.solids.find((s) => s.bank)
      if (bank && !door) {
        d.put(key, 'door:' + bank.x + ':' + bank.z, [0.43])
        door = true
      }
      const prop = a.loose?.[0]
      if (prop && !moved) {
        const pose = [prop.x + 0.048, prop.y + 0.23, prop.z, Math.SQRT1_2, 0, 0, Math.SQRT1_2]
        if (
          validPose(
            pose,
            a.solids.filter((b) => b.mobile === undefined),
            a.h,
          )
        ) {
          d.put(key, prop.kind + '0', pose)
          moved = true
        }
      }
      if (d.chunks.has(key)) {
        const b = room(seed, i, 1, 5)
        expect(b.solids).toEqual(a.solids)
        expect(b.loose).toEqual(a.loose)
      }
    }
    expect([moved, door, taken]).toEqual([true, true, true])
    const file = read(
      JSON.parse(
        JSON.stringify(seal({ ...run(), seed, pack: pack.save(), changes: d.snapshot() }, '', 10)),
      ),
    )
    const restored = new Deltas(file.run.changes)
    expect(restored.snapshot()).toEqual(d.snapshot())
    const applied: number[][] = []
    for (const key of restored.chunks.keys()) {
      const i = Number(key.split('/')[2])
      const r = room(seed, i, 1, 5)
      restored.replay(
        key,
        r.solids.filter((b) => b.mobile === undefined),
        r.h,
        (id, v) => {
          const spec = r.loose!.find((p, i) => p.kind + i === id)!
          expect(spec.x + 0.048).toBeCloseTo(v[0])
          applied.push(v)
        },
        (x, z, a) => {
          expect(r.solids.some((b) => b.bank && b.x === x && b.z === z)).toBe(true)
          applied.push([a])
        },
      )
    }
    expect(applied).toHaveLength(2)
    expect(applied).toContainEqual([0.43])
    expect(Pack.load(file.run.pack).taken).toEqual(pack.taken)
  }
}, 30000)
it('validates collision checked paths, passage pairs and exits in 1000 worlds', () => {
  const types = new Set()
  for (let seed = 0; seed < 1000; seed++) {
    types.add(pick(seed))
    if (!validate(seed, pick(seed), seed % 3)) throw Error('seed ' + seed)
  }
  expect(types.size).toBe(3)
}, 90000)
it('reconstructs protected objectives after unload on every step without moving the seed anchors', () => {
  for (const kind of kinds) {
    const plan = generate(2417, kind)
    const t: Run['task'] = { kind, step: 0, difficulty: 1, hints: [first(plan)] }
    const f = { level: 0 as const, storey: 0, ...SPAWN }
    expect(trails(plan, 0, f)[0].length).toBeGreaterThan(200)
    expect(direction(plan, t, f)).toContain(' m ')
    for (const s of plan.steps) {
      expect(distance(s, SPAWN)).toBeGreaterThan(60)
      const cell = room(2417, Math.floor(s.x / 12), Math.floor(s.z / 12), s.level, s.storey)
      if (!s.door) expect(cell.solids.some((b) => resolve({ ...s }, b))).toBe(false)
      const saved = seal({ ...run(), task: t }, '', 1)
      const loaded = read(JSON.parse(JSON.stringify(saved))).run.task
      expect(generate(2417, loaded.kind, loaded.difficulty).steps[loaded.step]).toEqual(s)
      expect(advance(plan, t)).toBeTruthy()
    }
    expect(advance(plan, t)).toBeUndefined()
    expect(pocket(plan, t).length).toBe(kind === 'Deep descent' ? 1 : kind === 'Signal' ? 0 : 3)
  }
})
it('counts distinct encounters, discovers observed facts, archives slips and restores logged events', () => {
  const r = run(),
    b = r.book
  expect(b.actors).toEqual([])
  entry(b.places, 'Motion', () => '').count++
  for (let i = 0; i < 20; i++) observe(b, 'heavy', () => '', i === 0, i > 10, 'chase')
  observe(b, 'heavy', () => '', true, false, 'idle')
  caught(b, 'heavy')
  once(b.events, 'Ringing telephone')
  once(b.events, 'Ringing telephone')
  const log = read(seal(r, '', 12)).run.book
  expect(log.actors[0]).toMatchObject({ count: 2, caught: 1 })
  expect(log.actors[0].facts.length).toBe(2)
  expect(log.events).toHaveLength(1)
  expect(notes[4]).toMatch(/Face a numbered locker door/)
  expect(notes.join(' ')).not.toMatch(/either side/i)
  const keys = new Bindings(true)
  keys.restore(new Bindings().slots)
  expect(keys.action('KeyJ')).toBe('KeyJ')
  keys.assign(keys.keys.indexOf('KeyJ'), 'KeyG')
  expect(keys.action('KeyG')).toBe('KeyJ')
  expect(
    padKeys({
      axes: [],
      buttons: Array.from({ length: 17 }, (_, i) => ({
        pressed: i === 16,
        touched: false,
        value: 0,
      })),
    }),
  ).toContain('KeyJ')
})

it('remounts a lost or displaced objective at its exact reachable transform', () => {
  const plan = generate(2417, 'Fuse chain'),
    view = new ObjectiveView(),
    p = plan.steps[0]
  const frame = () => view.update(plan, 0, 2417, p, 'Subtle', true)
  frame()
  const first = view.group.children[0]
  first.position.set(-1000, 0, 0)
  frame()
  expect(view.group.children[0]).not.toBe(first)
  expect(view.group.children[0].position.length()).toBe(0)
  view.group.clear()
  frame()
  expect(view.group.children).toHaveLength(1)
  view.update(plan, 4, 2417, p, 'Subtle', true)
  expect(view.group.children).toHaveLength(0)
})

it('accepts a marked save and rejects malformed or unowned strokes even after resealing', () => {
  const m = { level: 0, storey: 0, x: 5, y: 1, z: 2, yaw: 0, radius: 0, points: [0, 0, 45, 12] }
  const restore = (ids: string[], marks: unknown) => {
    const pack = JSON.stringify([ids, [], [0, 0], marks])
    return Pack.load(read(seal({ ...run(), pack }, '', 12)).run.pack)
  }
  expect(restore(['marker'], [m]).marks).toEqual([m])
  expect(() => restore([], [m])).toThrow()
  expect(() => restore(['marker'], [{ ...m, points: [0] }])).toThrow()
})
