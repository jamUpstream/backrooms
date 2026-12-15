import { Matrix4, type TextureNode, type Node } from 'three/webgpu'
import { Fn, If, Loop, mix, vec3, float, vec2, vec4, uniform, screenSize } from 'three/tsl'
import { farClip, shotParams } from './optics'

export const previousFrame = uniform(new Matrix4())
export const shutterTime = uniform(0)

// One gather for the aperture disc and the shutter trail. Reject nearer
// occluders when blurring distant objects, especially along doorway edges.
export function cameraBlur(
  source: Node<'vec3'>,
  frame: TextureNode,
  depth: TextureNode,
  uv: Node<'vec2'>,
  gl: boolean,
) {
  return Fn(() => {
    const color = source.toVar()
    If(shotParams.y.greaterThan(0).or(shutterTime.greaterThan(0)), () => {
      const raw = depth.sample(uv).x.toVar()
      const distance = (z: Node<'float'>) =>
        farClip.mul(0.035).div(farClip.sub(z.mul(farClip.sub(0.035))))
      const z = distance(raw).toVar()
      // Zero requests autofocus. Use the median depth of a small cross so a
      // single thin wire or gap at the center cannot steal focus.
      const focus = float(shotParams.x).toVar()
      If(shotParams.y.greaterThan(0).and(shotParams.x.equal(0)), () => {
        const center = vec2(0.5)
        const step = screenSize.y.mul(0.012).div(screenSize)
        const dx = vec2(step.x, 0)
        const dy = vec2(0, step.y)
        const a = depth.sample(center.sub(dx)).x.toVar()
        const b = depth.sample(center.add(dx)).x.toVar()
        const c = depth.sample(center.sub(dy)).x.toVar()
        const d = depth.sample(center.add(dy)).x.toVar()
        const innerA = a.min(b).max(c.min(d))
        const innerB = a.max(b).min(c.max(d))
        const median = depth.sample(center).x.clamp(innerA.min(innerB), innerA.max(innerB))
        focus.assign(distance(median).max(0.1))
      })
      const radius = focus
        .div(z.max(0.1))
        .oneMinus()
        .abs()
        .min(1)
        .mul(shotParams.y)
        .mul(screenSize.y)
        .toVar()

      const clip = vec4(uv.mul(vec2(2, -2)).add(vec2(-1, 1)), gl ? raw.mul(2).sub(1) : raw, 1)
      const prev = previousFrame.mul(clip)
      const trail = prev.xy
        .div(prev.w.max(0.0001))
        .sub(clip.xy)
        .mul(vec2(0.5, -0.5))
        .mul(shutterTime)
        .mul(screenSize)
        .toVar()
      trail.mulAssign(screenSize.y.mul(0.048).div(trail.length().max(1)).min(1))
      const extent = radius.add(trail.length()).smoothstep(0.35, 1.25)
      const sum = vec3(0).toVar()
      sum.assign(color)
      const weights = float(1).toVar()
      Loop(16, ({ i }) => {
        const t = float(i).add(0.5).div(16)
        const angle = float(i).mul(2.399963)
        const disc = vec2(angle.cos(), angle.sin()).mul(t.sqrt()).mul(radius)
        const offset = disc.add(trail.mul(t.sub(0.5)))
        const q = uv.add(offset.div(screenSize)).saturate().toVar()
        const other = distance(depth.sample(q).x)
        const weight = other.div(z).smoothstep(0.68, 0.95).toVar()
        sum.addAssign(frame.sample(q).rgb.mul(weight))
        weights.addAssign(weight)
      })
      color.assign(mix(color, sum.div(weights), extent))
    })
    return color
  })()
}
