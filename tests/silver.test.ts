import { expect, it } from 'vitest'
import * as T from 'three/webgpu'
import { ReflectionRig, Silver, throughGlass } from '../src/render/silver'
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

it('binds every reflected vertex to a normalized pair of Blender bones', () => {
  const { body } = new ReflectionRig()
  const { skinWeight, skinIndex } = body.geometry.attributes
  const bones = body.skeleton.bones
  expect(bones).toHaveLength(29)
  const used = new Set<number>()
  for (let i = 0; i < skinIndex.count; i++) {
    const j = skinIndex.getX(i)
    if (skinWeight.getX(i) > 0) used.add(j)
    if (skinWeight.getY(i) > 0) used.add(skinIndex.getY(i))
    if (j > 0 && bones[j].parent !== bones[skinIndex.getY(i)])
      throw Error('Unrelated skin bones at vertex ' + i)
    if (Math.abs(1 - skinWeight.getX(i) - skinWeight.getY(i)) > 1e-6)
      throw Error('Weight error at vertex ' + i)
  }
  expect(used.size).toBe(bones.length)
})
it('preserves limb lengths and shoe contact through a walk, sprint, lean, turn and crouch', () => {
  const p = new Player(),
    rig = new ReflectionRig()
  const { body } = rig
  const lengths = body.skeleton.bones.map((b) => b.position.length())
  const foot = (side: string) => body.skeleton.getBoneByName('foot.' + side)!
  const head = body.skeleton.getBoneByName('head')!
  const y = (b: T.Bone) => b.getWorldPosition(new T.Vector3()).y
  p.keys.add('KeyW')
  let high = 0,
    low = 2,
    lift = 0,
    error = 0
  for (let frame = 0; frame < 600; frame++) {
    if (frame === 100) p.keys.add('ShiftLeft')
    if (frame === 200) {
      p.keys.clear()
      p.keys.add('KeyD')
      p.keys.add('KeyQ')
    }
    if (frame === 300) {
      p.keys.clear()
      p.keys.add('KeyC')
      p.keys.add('KeyW')
    }
    if (frame === 480) p.keys.clear()
    p.yaw += 0.004
    p.update(1 / 60, [], () => true, true)
    rig.animate(p, frame / 60)
    body.updateMatrixWorld(true)
    const left = y(foot('L')),
      right = y(foot('R'))
    error = Math.max(error, Math.abs(Math.min(left, right) - 0.075))
    lift = Math.max(lift, left, right)
    high = Math.max(high, y(head))
    low = Math.min(low, y(head))
    body.skeleton.bones.forEach((b, i) => {
      if (!i) return
      const d = b
        .getWorldPosition(new T.Vector3())
        .distanceTo(b.parent!.getWorldPosition(new T.Vector3()))
      if (Math.abs(lengths[i] - d) > 1e-6) throw Error('Changed bone length at ' + b.name)
    })
  }
  expect(error).toBeLessThan(0.001)
  expect(lift).toBeGreaterThan(0.19)
  expect(high - low).toBeGreaterThan(0.49)
})

it('keeps the lit FL-03 on the glove and aimed with the camera through movement', () => {
  const p = new Player(),
    rig = new ReflectionRig()
  const hand = rig.body.skeleton.getBoneByName('hand.L')!
  const index = rig.body.skeleton.getBoneByName('Index.L')!
  const lamp = hand.getObjectByName('FL-03') as T.Mesh
  const mount = lamp.position.clone()
  const lens = lamp.children[0]
  expect(lamp.visible).toBe(false)
  lamp.traverse((part) => {
    expect(part.layers.mask).toBe(rig.body.layers.mask)
    expect(part.layers.test(new T.Camera().layers)).toBe(false)
  })
  p.keys.add('KeyW')
  p.toggleTorch()
  for (let i = 0; i < 180; i++) {
    if (i === 40) p.keys.add('KeyE')
    if (i === 80) p.keys.add('KeyC')
    if (i === 120) p.keys.clear()
    p.yaw += 0.008
    p.pitch = 0.52 * Math.sin(i * 0.045)
    p.update(1 / 60, [], () => true, true)
    rig.animate(p, i / 60)
    rig.body.updateMatrixWorld(true)
    expect(lamp.visible).toBe(true)
    expect(lamp.position.equals(mount)).toBe(true)
    expect(index.rotation.z).toBeLessThan(-0.8)
    const axis = new T.Vector3(0, 0, -1).applyEuler(new T.Euler(p.pitch, p.yaw, 0, 'YXZ'))
    expect(lens.getWorldDirection(new T.Vector3()).dot(axis)).toBeCloseTo(1, 5)
  }
  p.toggleTorch()
  rig.animate(p, 3)
  expect(lamp.visible).toBe(false)
  rig.animate(p, 4)
  expect(Math.abs(index.rotation.z)).toBeLessThan(0.1)
  for (const joint of [hand, hand.parent!]) {
    expect(joint.rotation.y).toBe(0)
    expect(joint.rotation.z).toBe(0)
  }
  p.torch = true
  p.hasTorch = false
  rig.animate(p, 5)
  expect(lamp.visible).toBe(false)
  p.hasTorch = true
  p.battery = 0
  rig.animate(p, 6)
  expect(lamp.visible).toBe(false)
})

it('draws the elbow back as the lit operator approaches a pane', () => {
  const rig = new ReflectionRig(),
    p = new Player()
  p.torch = true
  p.yaw = p.pitch = 0
  const lens = rig.body.getObjectByName('FL-03')!.children[0]
  for (let i = 0; i <= 100; i++) {
    p.z = 1.16 - i * 0.01
    rig.animate(p, i / 60, p.z)
    rig.body.updateMatrixWorld(true)
    expect(lens.getWorldPosition(new T.Vector3()).z).toBeGreaterThan(0)
  }
})
