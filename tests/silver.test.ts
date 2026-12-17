import { expect, it } from 'vitest'
import * as T from 'three/webgpu'
import { Silver, throughGlass } from '../src/render/silver'
import { Player } from '../src/player/player'
import type { World } from '../src/render/world'

for (const system of [T.WebGPUCoordinateSystem, T.WebGLCoordinateSystem] as const) {
  it('projects the edges of an off-axis pane and rejects the space behind it on ' + system, () => {
    const lens = new T.PerspectiveCamera()
    lens.coordinateSystem = system
    throughGlass(lens, new T.Vector3(1.3, 1.7, 4), 1, 1.5, 2, 2, 1)
    const corner = new T.Vector3(0, 2, 2).project(lens)
    expect(corner.x).toBeCloseTo(1)
    expect(corner.y).toBeCloseTo(1)
    const near = system === T.WebGPUCoordinateSystem ? 0 : -1
    expect(corner.z).toBeCloseTo(near)
    expect(new T.Vector3(1, 1.7, 1.99).project(lens).z).toBeLessThan(near)
    expect(new T.Vector3(1.3, 1.7, 4).project(lens).x).toBeCloseTo(-0.3)
  })
}
it('keeps the operator exclusive to the mirror and skips a downward view', () => {
  const scene = new T.Scene(),
    silver = new Silver(scene),
    cam = new T.PerspectiveCamera(60, 1.5)
  const player = new Player()
  player.x = 3.53
  player.z = 5
  cam.position.set(player.x, 1.7, player.z)
  cam.updateMatrixWorld()
  const world = { tiles: new Map([['0,0', { scene: 'lounge', x: 0, z: 0 }]]) } as unknown as World
  let passes = 0
  let target: T.RenderTarget | null = null
  const renderer = {
    coordinateSystem: T.WebGLCoordinateSystem,
    getRenderTarget: () => target,
    setRenderTarget: (t: T.RenderTarget | null) => {
      target = t
    },
    render: (s: T.Scene, c: T.Camera) => {
      passes++
      const body = s.children.find((a) => a instanceof T.Mesh)!
      expect(body.visible).toBe(true)
      expect(body.layers.test(cam.layers)).toBe(false)
      expect(body.layers.test(c.layers)).toBe(true)
      expect(target).toBeTruthy()
    },
  } as unknown as T.WebGPURenderer
  silver.update(renderer, cam, world, player, 1, 3)
  expect(passes).toBe(1)
  expect(target).toBeNull()
  expect(scene.children.find((a) => a instanceof T.Mesh)?.visible).toBe(false)
  cam.rotation.x = -1.5
  cam.updateMatrixWorld()
  silver.update(renderer, cam, world, player, 2, 3)
  expect(passes).toBe(1)
  expect(scene.children.every((a) => !a.visible)).toBe(true)
})
