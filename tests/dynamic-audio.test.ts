import { expect, it } from 'vitest'
import { M, random } from '../src/gen/types'
import { Shoes } from '../src/audio/shoes'
import { footfall } from '../src/audio/foley'
import { RoomScore, type Listening } from '../src/audio/score'
import { impact } from '../src/audio/impacts'
import { recording } from '../src/audio/recordings'

const power = (v: Float32Array) => v.reduce((s, x) => s + x * x, 0)

it('alternates shoes and contact takes without repeats and preserves deterministic playback', () => {
  const a = new Shoes(38),
    b = new Shoes(38)
  let variant = -1,
    side = 1
  for (let i = 0; i < 15; i++) {
    const next = a.step(M.Concrete, i / 2, false, false, 0)
    expect(next.variant).not.toBe(variant)
    expect(Math.sign(next.pan)).toBe(-side)
    const copy = b.step(M.Concrete, i / 2, false, false, 0)
    expect(next.pcm.every((v, j) => v === copy.pcm[j])).toBe(true)
    side *= -1
    variant = next.variant
  }
  if (recording('hard0')) {
    for (const kind of ['hard', 'wet', 'soft'])
      for (let i = 0; i < 3; i++) {
        const data = recording(kind + i)!
        expect(power(data)).toBeGreaterThan(0.1)
        expect(data[0]).toBe(0)
        expect(data.at(-1)).toBe(0)
      }
  }
})

it('changes heel-to-toe timing and keeps quiet steps below walks and sprints', () => {
  const roll = (pace: number) => footfall(M.Wood, random(43), 1, pace)[1][4]
  expect(roll(1.43)).toBeLessThan(roll(1))
  expect(roll(1)).toBeLessThan(roll(0.81))
  for (const surface of [M.Carpet, M.Tile, M.Water, M.Asphalt, M.Metal, M.Wood, M.Ice]) {
    const gait = (c: boolean, r: boolean) => {
      const shoes = new Shoes(78)
      let sum = 0
      for (let i = 0; i < 7; i++) {
        const { pcm } = shoes.step(surface, i * 0.5, c, r, 1.55)
        expect(pcm.every((v) => Math.abs(v) < 0.95)).toBe(true)
        sum += power(pcm)
      }
      return sum
    }
    const walk = gait(false, false)
    expect(gait(true, false)).toBeLessThan(walk * 0.2)
    expect(gait(false, true)).toBeGreaterThan(walk * 1.2)
  }
})

it('carries moisture onto dry floors and dries sooner on carpet or after waiting', () => {
  function damp(m: M, wait = 0) {
    const a = new Shoes(110),
      b = new Shoes(110)
    a.soak(0)
    return Array.from({ length: 14 }, (_, i) => {
      const wet = a.step(m, wait + i / 2, false, false, 0).pcm
      const dry = b.step(m, wait + i / 2, false, false, 0).pcm
      return power(wet.map((n, j) => n - dry[j]))
    })
  }
  const tile = damp(M.Tile)
  expect(tile[0]).toBeGreaterThan(0)
  expect(tile.at(-1)).toBe(0)
  expect(damp(M.Carpet).filter(Boolean).length).toBeLessThan(tile.filter(Boolean).length)
  expect(damp(M.Tile, 45).every((x) => !x)).toBe(true)
})

const room: Listening = {
  seed: 12,
  level: 0,
  storey: 0,
  x: 6,
  z: 11,
  submerged: false,
  hall: false,
  moving: false,
  sprint: false,
  pursuit: false,
  duck: false,
}
function music(p: Listening, enabled = true) {
  const score = new RoomScore()
  return Array.from({ length: 600 }, (_, i) => score.update(i / 10, p, enabled))
}
it('respects the quiet opening, room music setting and dark level even in pursuit', () => {
  const threat = { ...room, pursuit: true }
  for (const frames of [music(threat, false), music({ ...threat, level: 9 })]) {
    expect(frames.every((v) => !v.gain && !v.note && !v.pulse)).toBe(true)
  }
})
it('changes voicing with location and tempo with movement, leaving room for calls', () => {
  const notes = (p: Listening) => music(p).flatMap((v) => (v.note ? [v.note] : []))
  const idle = notes(room)
  expect(idle.length).toBeGreaterThan(0)
  expect(idle).toEqual(notes(room))
  expect(notes({ ...room, level: 1 })[0].overtone).not.toBe(idle[0].overtone)
  expect(notes({ ...room, hall: true })[0].span).toBeGreaterThan(idle[0].span)
  expect(notes({ ...room, moving: true, sprint: true }).length).toBeGreaterThan(idle.length)
  expect(music({ ...room, duck: true })[0].gain).toBeLessThan(0.25)
})
it('plays a pulse only after actual pursuit and releases it after escape', () => {
  const score = new RoomScore()
  const frames = Array.from({ length: 500 }, (_, i) =>
    score.update(i / 10, { ...room, pursuit: i >= 100 && i < 200 }, true),
  )
  expect(frames.slice(0, 100).some((v) => v.pulse)).toBe(false)
  expect(frames.slice(100, 200).filter((v) => v.pulse).length).toBeGreaterThan(9)
  expect(frames.slice(200, 270).some((v) => v.pulse)).toBe(true)
  expect(frames.slice(330).some((v) => v.pulse)).toBe(false)
})
it('harder collisions brighten impacts and metal rings longer than cardboard', () => {
  expect(impact('bucket', 1, 0.2).decay).toBeGreaterThan(impact('carton', 1, 0.2).decay)
  expect(impact('crate', 1, 0.6).edge).toBeGreaterThan(impact('crate', 0.2, 0.6).edge)
  expect(impact('chair', 0.4, 0.6)).not.toEqual(impact('chair', 0.4, 0.2))
})
