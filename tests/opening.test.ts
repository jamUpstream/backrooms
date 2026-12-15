import { blocks } from '../src/render/light'
import { meshRoom, stride } from '../src/render/geometry'
import { it, expect } from 'vitest'
import { room } from '../src/gen/room'
import { wing, terrain } from '../src/gen/routes'
import { SPAWN } from '../src/gen/types'
import { resolve, Player } from '../src/player/player'
import { Opening, startingLight, wakePose, respawnPose, duration } from '../src/player/opening'

it('reconstructs the opening by seed, including its camera variation and lamp', () => {
  for (const s of [0, 2417, 381, -23, 100432]) {
    expect(room(s)).toEqual(room(s))
    expect(startingLight(s)).toEqual(startingLight(s))
    expect(wakePose(s, 4.3)).toEqual(wakePose(s, 4.3))
    expect(respawnPose(s, 5)).toEqual(wakePose(s, duration))
  }
  expect(startingLight(0)).not.toEqual(startingLight(1))
})
it('has a lit room and unobstructed floor lamp across 100 seeds', () => {
  for (let s = 0; s < 100; s++) {
    const r = room(s)
    const lamp = startingLight(s)
    expect(
      r.lamps.some((l) => l.power >= 1.5 && Math.hypot(l.x - lamp.x, l.z - lamp.z) < 3.1),
      'lamp ' + s,
    ).toBe(true)
    for (let i = 0; i <= 100; i++) {
      const x = SPAWN.x + ((lamp.x - SPAWN.x) * i) / 100,
        z = SPAWN.z + ((lamp.z - SPAWN.z) * i) / 100
      if (r.solids.some((b) => resolve({ x, z }, b, 0.32)) || terrain(s, 0, x, z) !== 0)
        throw Error('Blocked at ' + s)
      for (const b of r.boxes) {
        if (b.h + b.y < 0.09 || b.y - b.h / 2 > 1.8) continue
        if (resolve({ x, z }, b, 0.2)) throw Error('Prop at ' + s + ' ' + JSON.stringify(b))
      }
    }
  }
})
it('keeps the lens in the air and clear of scenery throughout both wake curves', () => {
  for (let s = 0; s < 100; s++) {
    const r = room(s)
    const near = r.boxes.filter(
      (b) => Math.hypot(b.x - SPAWN.x, b.z - SPAWN.z) < 0.6 + Math.hypot(b.w, b.d) / 2,
    )
    for (const comfort of [true, false])
      for (let frame = 0; frame <= 816; frame++) {
        const p = wakePose(s, frame / 60, comfort)
        if (
          p.y < 0.1 ||
          p.y >= r.h - 0.1 ||
          near.some((b) => Math.abs(b.y - p.y) < b.h / 2 + 0.08 && resolve({ ...p }, b, 0.08))
        )
          throw Error('Wake path ' + s + ' ' + frame)
      }
  }
})
it('locks F, gives the light once, retains battery rules and expires its hint', () => {
  const p = new Player(),
    o = new Opening(15),
    l = startingLight(15)
  p.hasTorch = o.owned
  expect(p.toggleTorch()).toBe(false)
  expect(o.walk(l.x, l.z, true, 0)).toBe(false)
  o.advance(duration, false)
  expect(o.walk(l.x, l.z, false, 0)).toBe(false)
  expect(o.walk(l.x, l.z, true, 0)).toBe(true)
  expect(o.walk(l.x, l.z, true, 0.34)).toBe(false)
  p.hasTorch = o.owned
  expect(o.hint).toBeCloseTo(10)
  expect(p.toggleTorch() && p.torch).toBe(true)
  expect(p.toggleTorch() && !p.torch).toBe(true)
  p.battery = 0
  expect(p.toggleTorch()).toBe(false)
  o.walk(l.x, l.z, true, 10.01)
  expect(o.hint).toBe(0)
})
it('skips at every frame, accepts a late hold, and starts equipped when disabled', () => {
  for (let i = 0; i < 816; i++) {
    const o = new Opening(2417)
    o.advance(i / 60, false)
    for (let j = 0; j < 40; j++) o.advance(1 / 60, true)
    if (o.active || !o.owned || o.time !== duration) throw Error('skip ' + i)
  }
  expect(new Opening(23, false)).toMatchObject({ active: false, owned: true })
})
it('has one open pit per distant shaft hall and deterministic safe water under it', () => {
  const landings = new Set<number>()
  for (let s = 0; s < 100; s++) {
    let count = 0
    for (let i = -9; i <= 9 && count < 3; i++)
      for (let j = -9; j <= 9 && count < 3; j++) {
        if (wing(s, i, j) !== 'shafts') continue
        const holes = room(s, i, j).solids.filter((b) => b.plunge)
        if (Math.hypot(i * 12, j * 12) > 75) expect(holes).toHaveLength(1)
        if (!holes.length) continue
        const b = holes[0],
          p = b.plunge!
        expect(Math.hypot(b.x - SPAWN.x, b.z - SPAWN.z)).toBeGreaterThan(52)
        expect(room(s, i, j).solids.find((b) => b.plunge)).toEqual(b)
        const r = room(s, 0, Math.floor(p.z / 12), 1)
        if (r.solids.some((b) => resolve({ ...p }, b, 0.36)) || terrain(s, 1, p.x, p.z) !== 0)
          throw Error('Pool ' + s + ' ' + JSON.stringify(p))
        landings.add(p.z)
        count++
      }
    expect(count).toBeGreaterThan(0)
  }
  expect(landings.size).toBeGreaterThan(200)
})

it('keeps safety barriers out of lighting and the stair wall UVs continuous across floors', () => {
  const high = room(2417, 0, -1, 3),
    low = room(2417, 0, -1, 3, -1)
  const ladder = room(2417, 0, 2)
  expect(ladder.solids.some((b) => b.guard)).toBe(true)
  expect(blocks([ladder]).some((b) => b.guard)).toBe(false)
  for (const [r, offset] of [
    [high, 4.76],
    [low, 0],
  ] as const) {
    const batch = meshRoom(r, [r])
    const v = batch.vertices
    let count = 0
    for (let i = 0; i < v.length; i += stride) {
      if (
        Math.abs(v[i + 2] + 6) > 0.001 ||
        Math.abs(Math.abs(v[i] - 3) - 1.175) > 0.001 ||
        Math.abs(v[i + 3]) < 0.99
      )
        continue
      if (offset > 0) expect(v[i + 8]).toBeGreaterThanOrEqual(1024)
      expect(v[i + 7]).toBeCloseTo(v[i + 1] + offset, 4)
      count++
    }
    expect(count).toBeGreaterThan(2)
  }
})
