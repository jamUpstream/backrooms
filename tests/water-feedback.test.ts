import { expect, it, vi } from 'vitest'
import { ambientCue, lampCue } from '../src/audio/ambience'
import { voices } from '../src/audio/entities/voices'
import { Entity } from '../src/entities/encounters'
import { room } from '../src/gen/room'
import { M } from '../src/gen/types'
import { meshRoom, stride } from '../src/render/geometry'
import { Lens } from '../src/render/water/lens'
import { film } from '../src/render/water/refraction'
import { Floods, forecast } from '../src/water/flood'
import { site, Waters } from '../src/water/volumes'

vi.mock('../src/render/water/refraction', () => ({ film: vi.fn() }))

const seed = 2417
const ear = { x: 0, z: 0, yaw: 0 }

it('only puts spray on the lens once per resurfacing, never on reset or when disabled', () => {
  const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
  vi.stubGlobal('document', {
    createElement: () => ({ style: {}, setAttribute() {}, getContext: () => pen }),
    querySelector: () => ({ after() {} }),
  })
  try {
    const lens = new Lens()
    const frame = (under: boolean, enabled = true) =>
      lens.update(1 / 60, 1, seed, under, under ? 1 : -0.3, 1, 4, false, false, 0, 1.6, enabled)
    const sprays = () => vi.mocked(film).mock.calls.filter((args) => args[4] > 0).length
    for (let i = 0; i < 120; i++) frame(false)
    frame(true)
    frame(true)
    expect(sprays()).toBe(0)
    frame(false)
    frame(false)
    expect(sprays()).toBe(1)
    frame(true)
    lens.reset()
    frame(false)
    frame(true)
    frame(false, false)
    frame(false)
    expect(sprays()).toBe(1)
    frame(true)
    frame(false)
    expect(sprays()).toBe(2)
  } finally {
    vi.unstubAllGlobals()
  }
})

it('rejects extra flooding in Pool Rooms and other permanent basins, including old saves', () => {
  const pools = new Floods(new Waters(seed, 1, 0))
  expect(pools.start(6, 6, 3, true)).toBeUndefined()
  const water = new Waters(seed, 3, 0)
  const w = site(seed, 3, 0)
  const dry = forecast(seed, 0, 0, 0, 0, 3)
  water.floods = [
    dry,
    forecast(seed, 1, 0, 0, 0, 3),
    forecast(seed, 3, 0, Math.floor(w.x / 12), Math.floor(w.z / 12), 3),
  ]
  const floods = new Floods(water)
  expect(floods.start(w.x, w.z, 3, true)).toBeUndefined()
  expect(floods.start(w.x + 5, w.z + 5, 3)).toBeUndefined()
  expect(water.floods).toEqual([dry])
  expect(water.sample(w.x, w.z).top).toBe(0)
})

it('batches only water faces for transparency and carries the actual basin depth', () => {
  const w = site(seed, 1, -1)
  const r = room(seed, Math.floor(w.x / 12), Math.floor(w.z / 12), 1, -1)
  const batch = meshRoom(r, [r])
  expect(batch.waterIndices).toBeGreaterThan(0)
  const cut = batch.indices.length - batch.waterIndices!
  const isWater = (i: number) => batch.vertices[i * stride + 8] % 32 === M.Water
  expect(batch.indices.subarray(0, cut).some(isWater)).toBe(false)
  for (const i of batch.indices.subarray(cut)) {
    expect(isWater(i)).toBe(true)
    expect(batch.vertices[i * stride + 12]).toBeCloseTo(w.depth)
  }
})

it('links Watcher audio and directional captions to footfalls and drops frozen strides', () => {
  const e = new Entity('watcher', { x: 3, z: 0 }, 42)
  e.state = 'chase'
  const play = vi.fn()
  const listen = () => voices([e], ear, false, play)
  for (let i = 0; i < 300; i++) {
    e.age += 1 / 30
    listen()
  }
  expect(play).not.toHaveBeenCalled()
  e.stride = 0.55 * e.form.z
  expect(listen()?.text).toBe('Heavy footsteps / right')
  expect(play).toHaveBeenCalledTimes(2)
  e.age += 10
  expect(listen()).toBeUndefined()
  e.frozen = true
  e.stride = 1.1 * e.form.z
  expect(listen()).toBeUndefined()
  e.frozen = false
  expect(listen()).toBeUndefined()
  expect(play).toHaveBeenCalledTimes(2)
  e.stride = 1.64 * e.form.z
  expect(voices([e], { ...ear, yaw: Math.PI }, false, play)?.text).toBe('Heavy footsteps / left')
  expect(play).toHaveBeenCalledTimes(4)
})

it('keeps stationary walkers quiet while allowing a real splash or player echo', () => {
  const play = vi.fn()
  const listener = new Entity('listener', { x: 0, z: -4 }, 1)
  const echo = new Entity('echo', { x: 0, z: 3 }, 2)
  const list = [listener, echo, new Entity('passerby', ear, 3), new Entity('crawler', ear, 4)]
  expect(voices(list, ear, false, play)).toBeUndefined()
  expect(play).not.toHaveBeenCalled()
  listener.splash = true
  expect(voices(list, ear, false, play)?.text).toBe('Heavy splash / ahead')
  listener.splash = false
  expect(voices(list, ear, true, play)?.text).toBe('Footsteps echo / behind')
})

it('pairs local ambience with the right captions as water and room conditions change', () => {
  expect(ambientCue(0, undefined, 'plant', 0, false).text).toBe('Distant metal clang')
  expect(ambientCue(0, undefined, 'plant', 1, false).text).toBe('Water echoes')
  expect(ambientCue(1, 'deep', undefined, 3, false).text).toBe('Hollow underwater knock')
  expect(ambientCue(1, 'deep', undefined, 3, true).text).toBe('Muffled boom')
  expect(lampCue(6)).not.toBe(lampCue(0))
})
