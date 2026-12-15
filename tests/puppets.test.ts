import { expect, it } from 'vitest'
import { MeshBasicNodeMaterial, Bone, Vector3 } from 'three/webgpu'
import { Figure } from '../src/render/stopmotion/figure'
import { earth } from '../src/levels/motion/layout'

it.each([false, true])(
  'keeps the assembled joints and soles connected over 7200 poses, hostile=%s',
  (hostile) => {
    const surface = new MeshBasicNodeMaterial()
    const figure = new Figure({ surface }, hostile, hostile ? 3 : 0)
    const bones: Bone[] = []
    figure.traverse((o) => {
      if (o instanceof Bone && o.name !== 'hip') bones.push(o)
    })
    expect(bones.length).toBe(15)
    const feet = bones.filter((b) => b.name.endsWith('Foot'))
    expect(feet.length).toBe(2)
    for (const foot of feet) {
      expect(foot.parent?.name).toMatch(/Shin$/)
      expect(foot.parent?.parent?.name).toMatch(/Thigh$/)
    }
    const scale = hostile ? 1.32 : 1,
      rest: number[] = []
    let worst = 0,
      contact = 0,
      planted = 0
    const v = new Vector3()
    for (let i = 0; i < 7200; i++) {
      const t = i / 12,
        yaw = t * 0.17,
        radius = hostile ? 13.8 : 5.5
      figure.pose(
        {
          enemy: hostile,
          phase: t,
          x: 44 - radius * Math.cos(yaw),
          z: radius * Math.sin(yaw),
          yaw,
        },
        2417,
      )
      for (const [index, bone] of bones.entries()) {
        const length = bone.position.length()
        if (!i) rest.push(length)
        worst = Math.max(worst, Math.abs(length / rest[index] - 1))
      }
      for (const foot of feet) {
        if (foot.rotation.x !== 0) continue
        planted++
        foot.getWorldPosition(v)
        contact = Math.max(contact, Math.abs(v.y - scale * 0.071 - earth(2417, v.x, v.z)))
      }
    }
    figure.dispose()
    surface.dispose()
    expect(planted).toBeGreaterThan(7000)
    expect(worst).toBeLessThan(0.02)
    expect(contact).toBeLessThan(0.02)
  },
)
