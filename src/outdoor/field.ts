import { webgl } from '../render/compat'
import * as T from 'three/webgpu'
import { attribute, positionLocal, wgslFn, texture, uv } from 'three/tsl'
import type { Scenery } from './bake'
import type { DuskLight } from './materials'

const sway = wgslFn(`fn waving(p:vec3f,t:f32)->vec3f{
 let wave=.59+.33*sin(p.x*.93+p.z*.46+t*1.36)+.22*sin(p.z*3.1+t*2.67);
 return p+vec3f(.39,-.056,.1)*p.y*p.y*wave;
}`)

export function meadow(data: Scenery, light: DuskLight) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(data.points, 3))
  g.setAttribute('straw', new T.BufferAttribute(data.tints, 3))
  g.setIndex(new T.BufferAttribute(data.indices, 1))
  const m = new T.MeshBasicNodeMaterial()
  m.side = T.DoubleSide
  if (!webgl) m.positionNode = sway({ p: positionLocal, t: light.time }) as T.Node<'vec3'>
  m.colorNode = attribute('straw', 'vec3').mul(light.gain).mul(light.dim)
  return new T.Mesh(g, m)
}

// Fine branch silhouettes for the far tree lines. Branch radii taper at each
// fork. Separate depths and a broken skyline keep parallax during the walk.
export function treeLine(data: Scenery, layer: number, light: DuskLight) {
  const map = new T.DataTexture(data.trees[layer], 4096, 640)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  map.colorSpace = T.SRGBColorSpace
  const m = new T.MeshBasicNodeMaterial()
  const tex = texture(map, uv())
  m.colorNode = tex.rgb.mul(light.gain).mul(light.dim)
  m.opacityNode = tex.a
  m.alphaTest = 0.36
  const scale = [0.032, 0.052, 0.081][layer]
  const mesh = new T.Mesh(new T.PlaneGeometry(4096 * scale, 640 * scale), m)
  mesh.position.set(0, 640 * scale * 0.5 - 0.23, -[26, 48, 83][layer])
  return { mesh, map }
}
