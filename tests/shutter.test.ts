import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three/webgpu'
import { Shutter } from '../src/render/shutter'

function setup() {
  const camera = new PerspectiveCamera(70, 16 / 9, 0.035, 100)
  const shutter = new Shutter()
  expect(shutter.advance(camera, 1 / 60, 1)).toBe(0)
  return { camera, shutter }
}

describe('gameplay motion blur', () => {
  it('keeps a still view sharp and drops history across pauses, teleports and resets', () => {
    const { camera, shutter } = setup()
    expect(shutter.advance(camera, 1 / 60, 1)).toBe(0)
    camera.position.x = 10
    expect(shutter.advance(camera, 1 / 60, 1)).toBe(0)
    camera.rotation.y = 1.5
    expect(shutter.advance(camera, 1 / 60, 1)).toBe(0)
    camera.position.x += 0.05
    expect(shutter.advance(camera, 0.2, 1)).toBe(0)
    shutter.reset()
    camera.rotation.y += 0.03
    expect(shutter.advance(camera, 1 / 60, 1)).toBe(0)
    camera.rotation.y += 0.03
    expect(shutter.advance(camera, 1 / 60, 1)).toBeGreaterThan(0)
    camera.position.x += 0.02
    expect(shutter.advance(camera, 1 / 60, 0)).toBe(0)
  })

  it('reprojects the current scene into the prior camera on a turn', () => {
    const { camera, shutter } = setup()
    const point = new Vector3(1, 0, -5)
    const previous = point.clone().project(camera)
    camera.rotation.y = 0.2
    shutter.advance(camera, 1 / 60, 1)
    const back = point.clone().project(camera).applyMatrix4(shutter.reprojection)
    expect(back.distanceTo(previous)).toBeLessThan(1e-8)
  })

  it('gives nearby surfaces longer trails with a consistent exposure at different frame rates', () => {
    function trail(fps: number, depth: number) {
      const { camera, shutter } = setup()
      camera.position.x += 2 / fps
      const fraction = shutter.advance(camera, 1 / fps, 0.5)
      const ndc = new Vector3(0, 0, -depth).project(camera)
      return fraction * (ndc.clone().applyMatrix4(shutter.reprojection).x - ndc.x)
    }
    expect(trail(60, 2)).toBeGreaterThan(trail(60, 10))
    expect(trail(120, 2)).toBeCloseTo(trail(30, 2), 6)
  })
})
