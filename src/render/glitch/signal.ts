import {
  Vector4,
  RenderTarget,
  type Texture,
  type WebGPURenderer,
  type Node,
  type TextureNode,
} from 'three/webgpu'
import { Fn, If, texture, uniform, vec2, vec3, mix, dot, screenSize, float } from 'three/tsl'
import { retro } from '../retro'

// Screen-space centre, envelope and a held noise frame. No exposure or
// additive flash. Only the displaced bands read extra texels.
export const fault = uniform(new Vector4(0, 0, 0, 0))
// Retain one frame on the leading edge only. The block reads can then
// drag old detail across new geometry without a full-time history pass.
const history = new RenderTarget(1, 1, { depthBuffer: false })
let held = false
export function capture(renderer: WebGPURenderer, source: Texture) {
  if (fault.value.z <= 0.001) {
    held = false
    return
  }
  if (held) return
  const { width, height } = source.image as { width: number; height: number }
  if (width <= 1 || height <= 1) return
  history.texture.type = source.type
  history.setSize(width, height)
  renderer.initRenderTarget(history)
  renderer.copyTextureToTexture(source, history.texture)
  held = true
}
export function spliceFrame(source: Node<'vec3'>, frame: TextureNode, uv: Node<'vec2'>) {
  return Fn(() => {
    const result = source.toVar()
    If(fault.z.greaterThan(0.001), () => {
      const r = uv.sub(fault.xy).mul(vec2(1.45, 1)).length()
      const strength = fault.z.mul(r.smoothstep(0.035, 0.32).oneMinus()).toVar()
      If(strength.greaterThan(0.001), () => {
        const coarse = retro.mul(2).add(1)
        const row = uv.y.mul(67).div(coarse).floor()
        const noise = row.mul(71.13).add(fault.w.mul(5.47)).sin().mul(741.51).fract().toVar()
        const offset = noise.sub(0.5).mul(strength).mul(0.115)
        const line = uv.y.mul(screenSize.y).div(coarse).floor().mul(7.13).sin()
        const delta = vec2(offset.add(line.mul(0.003)), 0)
        const q = uv.add(delta)
        const width = float(0.006).mul(coarse)
        const block = q.div(width).floor().mul(width)
        const read = (p: Node<'vec2'>) =>
          frame.sample(p.clamp(0.001, 0.999)).level(float(0)).rgb.toVar()
        const slot = uv.x.div(width).floor().mod(3)
        const centre = q.add(vec2(slot.oneMinus().mul(width), 0))
        const a = read(centre),
          b = read(centre.add(vec2(width, 0))),
          c = read(centre.sub(vec2(width, 0)))
        const luma = (v: Node<'vec3'>) => dot(v, vec3(0.21, 0.72, 0.07))
        const brighter = luma(b).greaterThan(luma(c)).select(b, c)
        const darker = luma(b).lessThan(luma(c)).select(b, c)
        const hi = luma(a).greaterThan(luma(brighter)).select(a, brighter)
        const lo = luma(a).lessThan(luma(darker)).select(a, darker)
        const mid = a.add(b).add(c).sub(hi).sub(lo)
        const sorted = slot.lessThan(1).select(lo, slot.lessThan(2).select(mid, hi))
        const hold = texture(
          history.texture,
          block.add(vec2(offset.mul(0.58), 0)).clamp(0.001, 0.999),
        ).level(float(0)).rgb
        const smear = mix(hold, read(block.sub(vec2(width.mul(2), 0))), 0.45)
        const split = vec3(b.r, a.g, c.b)
        const tape = mix(
          split,
          mix(sorted, smear, noise),
          noise.greaterThan(0.69).select(0.8, 0.18),
        )
        result.assign(mix(result, tape, strength.mul(0.68).mul(noise.add(0.33))))
      })
    })
    return result
  })()
}
