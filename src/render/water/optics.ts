import * as T from 'three/webgpu'
import { uniform, positionWorld, cameraPosition, vec3, Fn, If, float } from 'three/tsl'
export const waterEye = uniform(new T.Vector4())
export function submerged(color: T.Node<'vec3'>, torch: T.Node<'vec3'>, time: T.Node<'float'>) {
  return Fn(() => {
    const result = color.toVar()
    If(waterEye.x.greaterThan(0), () => {
      const ray = positionWorld.sub(cameraPosition),
        d = ray.length(),
        p = positionWorld,
        t = time.mul(0.8)
      const rayLight = ray.normalize().dot(torch).smoothstep(0.9, 0.997)
      const path = d.mul(0.95).add(waterEye.y.mul(0.31))
      const transmit = vec3(0.53, 0.17, 0.118).mul(path.negate()).exp()
      const band = p.x.add(p.y.mul(0.38)).mul(3.8).add(t).sin().add(p.z.mul(3).sub(t).sin())
      const shafts = band.mul(0.5).add(0.5).clamp().pow(4).mul(0.045).mul(waterEye.w)
      const haze = vec3(0.013, 0.115, 0.137).add(shafts).add(rayLight.mul(0.16)).mul(waterEye.z)
      const scatter = haze.mul(float(1).sub(transmit))
      result.assign(result.mul(transmit).add(scatter))
    })
    return result
  })()
}
