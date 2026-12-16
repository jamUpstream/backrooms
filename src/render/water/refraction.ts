import * as T from 'three/webgpu'
import { Fn, If, mix, screenSize, screenUV, texture, uniform, vec2, vec3 } from 'three/tsl'
import { LensSpray, lensWidth, lensHeight } from '../../water/spray'

const pixels = new Uint8Array(lensWidth * lensHeight)
const relief = new T.DataTexture(pixels, lensWidth, lensHeight, T.RedFormat)
relief.minFilter = relief.magFilter = T.LinearFilter
relief.needsUpdate = true
const visible = uniform(0),
  daylight = uniform(1)
const texel = vec2(1 / lensWidth, 1 / lensHeight)

export function wetCamera(color: T.TextureNode, uv: T.Node<'vec2'>, scene: T.Node<'vec3'>) {
  const image = Fn(() => {
    const result = scene.toVar()
    If(visible.greaterThan(0), () => {
      const h = texture(relief, screenUV, 0).r
      If(h.greaterThan(0.001), () => {
        const dx = vec2(texel.x, 0),
          dy = vec2(0, texel.y)
        const aspect = screenSize.x.div(screenSize.y)
        const slope = vec2(
          texture(relief, screenUV.sub(dx), 0)
            .r.sub(texture(relief, screenUV.add(dx), 0).r)
            .mul(lensWidth / lensHeight)
            .div(aspect),
          texture(relief, screenUV.sub(dy), 0).r.sub(texture(relief, screenUV.add(dy), 0).r),
        ).mul(3.16)
        const normal = slope.div(slope.dot(slope).add(1).sqrt())
        const units = vec2(aspect.reciprocal(), 1)
        // Each drop acts like a tiny convex lens. Sample a wider cone toward
        // the edge to soften the refracted image independently of scene focus.
        const at = uv.sub(normal.mul(units).mul(0.074))
        const spread = units.mul(normal.length().mul(0.01).add(0.003))
        const q = vec2(spread.x, spread.y.negate())
        const light = texture(color, at, 0)
          .rgb.mul(2)
          .add(texture(color, at.add(spread), 0).rgb)
          .add(texture(color, at.sub(spread), 0).rgb)
          .add(texture(color, at.add(q), 0).rgb)
          .add(texture(color, at.sub(q), 0).rgb)
          .div(6)
        const rim = normal.length().smoothstep(0.22, 0.81)
        const shine = normal.sub(vec2(-0.21, -0.54)).length().smoothstep(0.03, 0.24).oneMinus()
        const caustic = normal.y.smoothstep(0.36, 0.79).mul(0.35)
        const glint = vec3(0.84, 0.93, 1).mul(shine.mul(1.12).add(caustic)).mul(daylight)
        const refracted = light.mul(rim.mul(-0.66).add(0.93)).add(glint)
        result.assign(mix(scene, refracted, h.smoothstep(0, 0.24).mul(0.84)))
      })
    })
    return result
  })()
  return image
}
let active = -1,
  spray = new LensSpray(0),
  elapsed = 0
export function film(
  seed: number,
  dt: number,
  pitch: number,
  aspect: number,
  splash: number,
  clear: boolean,
  dark: boolean,
  steady: boolean,
) {
  if (seed !== active) {
    active = seed
    spray = new LensSpray(seed)
    elapsed = 0
  }
  if (clear) {
    spray.clear()
    visible.value = 0
    return
  }
  if (splash > 0) spray.splash(aspect, splash * (steady ? 0.43 : 1))
  if (!spray.drops.length) return
  daylight.value = dark ? 0.15 : 0.56
  elapsed += Math.min(dt, 0.1)
  if (elapsed < 1 / 60) return
  while (elapsed >= 1 / 60) {
    spray.step(1 / 60, pitch, aspect)
    elapsed -= 1 / 60
  }
  visible.value = Number(spray.drops.length > 0)
  if (visible.value) {
    spray.draw(pixels, aspect)
    relief.needsUpdate = true
  }
}
