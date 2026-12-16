import { spliceFrame } from './glitch/signal'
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
    const color = spliceFrame(source, frame, uv).toVar()
    If(shotParams.y.greaterThan(0).or(shutterTime.greaterThan(0)), () => {
      const raw = depth.sample(uv).x.toVar()
      // Lens power is measured in inverse metres. A 3 m wall and a 12 m
      // hallway differ by just 0.25 dioptres, independent of which is in focus.
      const farPower = farClip.reciprocal()
      const inverseDepth = (sample: Node<'float'>) =>
        sample
          .oneMinus()
          .mul(float(1 / 0.035).sub(farPower))
          .add(farPower)
      const power = inverseDepth(raw).toVar()
      const radius = float(0).toVar()
      If(shotParams.y.greaterThan(0), () => {
        const plane = shotParams.x.max(0.3).reciprocal().toVar()
        If(shotParams.x.equal(0), () => {
          // Average the middle three readings in a small central cross. This
          // eases transitions across door frames and ignores isolated wires.
          const center = vec2(0.5)
          const step = screenSize.y.mul(0.012).div(screenSize)
          const dx = vec2(step.x, 0)
          const dy = vec2(0, step.y)
          const taps: Node<'float'>[] = [
            center,
            center.sub(dx),
            center.add(dx),
            center.sub(dy),
            center.add(dy),
          ].map((at) =>
            inverseDepth(depth.sample(at).x)
              .clamp(1 / 60, 2.5)
              .toVar(),
          )
          const total = taps.reduce((a, b) => a.add(b))
          const nearest = taps.reduce((a, b) => a.max(b))
          const farthest = taps.reduce((a, b) => a.min(b))
          plane.assign(total.sub(nearest).sub(farthest).div(3))
        })
        // At the default strength, keep a small focus band and cap the
        // circle of confusion at six pixels at 1080p.
        const spread = power.sub(plane).abs().sub(0.03).max(0)
        const pixels = spread.mul(8.5).mul(shotParams.y).min(shotParams.y.sqrt().mul(6))
        radius.assign(pixels.mul(screenSize.y).div(1080))
      })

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
        const other = inverseDepth(depth.sample(q).x).toVar()
        const weight = shotParams.y
          .greaterThan(0)
          .select(
            other.sub(power).smoothstep(0.04, 0.26).oneMinus(),
            power.div(other).smoothstep(0.68, 0.95),
          )
          .toVar()
        sum.addAssign(frame.sample(q).rgb.mul(weight))
        weights.addAssign(weight)
      })
      color.assign(mix(color, sum.div(weights), extent))
    })
    return color
  })()
}
