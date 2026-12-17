import { validMarks } from '../player/ink'
import type { Level } from '../gen/types'
import { floorName } from '../gen/routes'

import type { Flood } from '../water/volumes'
export type Floor = { swimRoute?: 'swim'; level: Level; storey: number; x: number; z: number }
export type Change = { chunk: string; id: string; t: number; v: number[] }
export type Entry = { id: string; count: number; caught: number; facts: string[]; picture: string }
export type Book = {
  distance: number
  places: Entry[]
  actors: Entry[]
  events: string[]
  goods: string[]
}
export const emptyBook = (): Book => ({
  distance: 0,
  places: [],
  actors: [],
  events: [],
  goods: [],
})
export const kinds = ['Fuse chain', 'Deep descent', 'Signal'] as const
export type Kind = (typeof kinds)[number]
export type Task = { kind: Kind; step: number; difficulty: number; hints: string[] }
export type Run = Floor & {
  seed: number
  seconds: number
  clock: number
  yaw: number
  pitch: number
  height: number
  eye: number
  lean: number
  roll: number
  stamina: number
  battery: number
  hasTorch: boolean
  torch: boolean
  exhausted: boolean
  lowered: boolean
  deaths: number
  discoveries: number
  catches: number
  mercy: number
  pack: string
  directory: [string, Floor][]
  seen: number[]
  motion: null | {
    time: number
    mounted: boolean
    elapsed: number
    travelled: number
    reveal: number
    back: Floor
  }
  intro: boolean
  rareUsed: boolean
  cover: null | { x: number; z: number; y: number; yaw: number; pitch: number; roll: number }
  task: Task
  book: Book
  water?: {
    floods: Flood[]
    y: number | null
    air: number
    elapsed: number
    due: number
    vx: number
    vy: number
    vz: number
    passage: boolean
  }
  changes: Change[]
}
export type Preview = {
  name: string
  time: number
  seconds: number
  seed: number
  progress: string
  picture: string
}
export type RecordFile = { version: number; preview: Preview; run: Run; checksum: string }
export const slots = ['Auto', 'Slot 1', 'Slot 2', 'Slot 3']
export const version = 3
const finite = (x: number) => Number.isFinite(x) && Math.abs(x) < 1e10
const natural = (x: number) => Number.isSafeInteger(x) && x >= 0
const text = (x: string) => typeof x === 'string' && x.length <= 512
const strings = (xs: string[]) => Array.isArray(xs) && xs.every(text)
const photo = (x: string) =>
  x === '' ||
  (typeof x === 'string' &&
    x.length < 100000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x))
const point = (x: Floor) =>
  natural(x.level) &&
  x.level <= 10 &&
  Number.isInteger(x.storey) &&
  finite(x.storey) &&
  finite(x.x) &&
  finite(x.z)
const entries = (xs: Entry[]) =>
  Array.isArray(xs) &&
  xs.every(
    (e) =>
      text(e.id) && natural(e.count) && natural(e.caught) && strings(e.facts) && photo(e.picture),
  )
export function validateRun(r: Run) {
  try {
    const [ids, pages, counts, marks] = JSON.parse(r.pack)
    const b = r.book,
      m = r.motion,
      c = r.cover,
      t = r.task
    return (
      point(r) &&
      (!r.water ||
        (Array.isArray(r.water.floods) &&
          r.water.floods.length <= 64 &&
          r.water.floods.every(
            (f) =>
              point(f) &&
              [f.time, f.rest, f.peak, f.rise].every(finite) &&
              f.time >= 0 &&
              f.peak >= 1 &&
              f.peak <= 3 &&
              f.rise >= 60 &&
              f.rise <= 180 &&
              f.rest >= 0 &&
              f.rest <= f.peak,
          ) &&
          [r.water.elapsed, r.water.due, r.water.vx, r.water.vy, r.water.vz, r.water.air].every(
            finite,
          ) &&
          r.water.air >= 0 &&
          r.water.air <= 1 &&
          typeof r.water.passage === 'boolean' &&
          (r.water.y === null || finite(r.water.y)))) &&
      natural(r.seed) &&
      r.seed <= 4294967295 &&
      [r.seconds, r.clock, r.stamina, r.battery, r.mercy, b.distance].every(
        (x) => finite(x) && x >= 0,
      ) &&
      [r.yaw, r.pitch, r.height, r.eye, r.lean, r.roll].every(finite) &&
      r.battery <= 1 &&
      r.stamina <= 1 &&
      [r.hasTorch, r.torch, r.exhausted, r.lowered, r.intro, r.rareUsed].every(
        (x) => typeof x === 'boolean',
      ) &&
      [r.deaths, r.catches, r.discoveries].every(natural) &&
      Array.isArray(r.seen) &&
      r.seen.every(natural) &&
      Array.isArray(r.directory) &&
      r.directory.every(([n, f]) => text(n) && point(f)) &&
      (m === null ||
        ([m.time, m.elapsed, m.travelled, m.reveal].every(finite) &&
          typeof m.mounted === 'boolean' &&
          point(m.back))) &&
      (c === null || [c.x, c.z, c.y, c.yaw, c.pitch, c.roll].every(finite)) &&
      strings(ids) &&
      (marks === undefined || (ids.includes('marker') && validMarks(marks))) &&
      Array.isArray(pages) &&
      pages.every((n) => natural(n) && n < 6) &&
      Array.isArray(counts) &&
      counts.length === 2 &&
      counts.every(natural) &&
      kinds.includes(t.kind) &&
      natural(t.step) &&
      t.step <= (t.kind === 'Deep descent' ? 2 : 4) &&
      natural(t.difficulty) &&
      t.difficulty <= 2 &&
      strings(t.hints) &&
      entries(b.places) &&
      entries(b.actors) &&
      strings(b.events) &&
      strings(b.goods) &&
      Array.isArray(r.changes) &&
      r.changes.length <= 2048 &&
      r.changes.every(
        (d) =>
          text(d.chunk) &&
          text(d.id) &&
          finite(d.t) &&
          Array.isArray(d.v) &&
          [1, 7, 8].includes(d.v.length) &&
          d.v.every(finite),
      )
    )
  } catch {
    return false
  }
}
// FNV-1a over UTF-16 code units, for corruption detection.
export function checksum(value: unknown) {
  const s = JSON.stringify(value)
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(16).padStart(8, '0')
}
export function seal(run: Run, picture: string, time: number): RecordFile {
  const { task: t } = run
  const preview = {
    name: run.motion ? 'Motion' : floorName(run.level, run.storey),
    time,
    seconds: run.seconds,
    seed: run.seed,
    progress: t.kind + '  ' + t.step + '/' + (t.kind === 'Deep descent' ? 2 : 4),
    picture,
  }
  const payload = { version, preview, run }
  return { ...payload, checksum: checksum(payload) }
}
const migrations: Record<number, (r: Run) => Run> = {
  1: (r) => ({ ...r, book: emptyBook() }),
  2: (r) => ({ ...r, water: undefined }),
}
export function read(file: RecordFile) {
  const { version: v, preview, checksum: sum } = file
  let { run } = file
  if (!natural(v) || v < 1 || v > version || checksum({ version: v, preview, run }) !== sum)
    throw Error('Invalid save version or checksum.')
  for (let i = v; i < version; i++) run = migrations[i](run)
  if (!validateRun(run) || !photo(preview.picture) || !natural(preview.time))
    throw Error('Invalid save data.')
  return seal(run, preview.picture, preview.time)
}
export type Pair = { current?: RecordFile; backup?: RecordFile }
export function recover(pair: Pair) {
  if (!pair.current && !pair.backup) return
  try {
    return { file: read(pair.current!), recovered: false }
  } catch {
    try {
      return { file: read(pair.backup!), recovered: true }
    } catch {
      throw Error('Save and backup could not be read. Original files kept.')
    }
  }
}
export function safe(chase: boolean, scene: boolean, scare: boolean, capture: boolean) {
  return !(chase || scene || scare || capture)
}
