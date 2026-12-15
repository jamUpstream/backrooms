import { lensDamage } from '../player/lensDamage'
import { Vector4, CanvasTexture, type TextureNode, type Node } from 'three/webgpu'
import {
  Fn,
  If,
  vec4,
  vec2,
  float,
  texture,
  screenSize,
  screenUV,
  uniform,
  wgslFn,
} from 'three/tsl'
import { random } from '../gen/types'

const damage = uniform(new Vector4(0, 0, 0, 0))
export function setFatalFalls(count: number) {
  damage.value.set(...lensDamage(count))
}

// One lens model for WebGPU, WebGL and the two retro tiers. Measure radius
// in pixels relative to the half diagonal so the fringing stays circular.
// Only the selected preset needs two extra scene samples.
export function sampleLens(frame: TextureNode, uv: Node<'vec2'>, grade: Node<'vec4'>) {
  return Fn(() => {
    const rgb = frame.sample(uv).rgb.toVar()
    If(grade.x.equal(6).and(grade.z.greaterThan(0)), () => {
      const axis = screenUV.sub(0.5)
      const pixels = axis.mul(screenSize)
      const radius2 = pixels.dot(pixels).mul(4).div(screenSize.dot(screenSize))
      const offset = axis.mul(radius2).mul(grade.z).mul(0.014)
      rgb.r.assign(frame.sample(uv.sub(offset).saturate()).r)
      rgb.b.assign(frame.sample(uv.add(offset).saturate()).b)
    })
    return rgb
  })()
}

// Linear data, not a colour decal. RG encode the tilt of individual shards.
// Blue below neutral is a chipped lip, above neutral a glint on its far edge.
export function lensPlate() {
  const canvas = document.createElement('canvas')
  const size = 1536
  canvas.width = canvas.height = size
  const mask = new CanvasTexture(canvas)
  mask.flipY = false
  const ctx = canvas.getContext('2d')!
  ctx.translate(size / 2, size / 2)
  let current: number | undefined
  function paint(seed: number) {
    if (seed === current) return
    current = seed
    const rng = random(seed ^ 0xa581e3)
    ctx.fillStyle = '#808080'
    ctx.fillRect(-size / 2, -size / 2, size, size)
    ctx.lineJoin = 'round'
    type Point = [number, number]
    const polar = (a: number, r: number): Point => [Math.cos(a) * r, Math.sin(a) * r]
    const path = (points: Point[], offset = 0) => {
      ctx.beginPath()
      ctx.moveTo(points[0][0] + offset, points[0][1] + offset * 0.52)
      for (const [x, y] of points.slice(1)) ctx.lineTo(x + offset, y + offset * 0.52)
    }
    const rays = 15
    const radii = [0, 13, 32, 61, 117, 205, 362, 708]
    const arms = Array.from({ length: rays }, (_, i) => {
      let a = ((i + rng() * 0.73) * Math.PI * 2) / rays
      return radii.map((r, j) => {
        a += (rng() - 0.5) * (j < 4 ? 0.13 : 0.09)
        return polar(a, r * (0.78 + 0.4 * rng()))
      })
    })
    const cuts: { points: Point[]; width: number }[] = []
    function split(a: Point, b: Point, width: number, depth = 0, bow = 0) {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      const count = Math.ceil(length / 17)
      const points = [a]
      for (let j = 1; j < count; j++) {
        const k = j / count
        const deflection = bow * 4 * k * (1 - k)
        const pt: Point = [
          a[0] + (b[0] - a[0]) * k + 3 * (rng() - 0.5) + (b[1] - a[1]) * deflection,
          a[1] + (b[1] - a[1]) * k + 3 * (rng() - 0.5) - (b[0] - a[0]) * deflection,
        ]
        points.push(pt)
        if (depth === 0 && rng() < 0.17) {
          const angle =
            Math.atan2(b[1] - a[1], b[0] - a[0]) + (rng() < 0.5 ? -1 : 1) * (0.23 + 0.58 * rng())
          const tip = polar(angle, 15 + rng() * 108)
          split(pt, [pt[0] + tip[0], pt[1] + tip[1]], width * 0.54, 1)
        }
      }
      points.push(b)
      cuts.push({ points, width })
    }
    for (const [i, arm] of arms.entries()) {
      const next = arms[(i + 1) % rays]
      const length = 4 + Math.floor(rng() * 4)
      for (let j = 1; j <= length; j++) {
        const a = arm[j - 1],
          b = arm[j],
          c = next[j]
        const strength = 145 / (1 + j * 0.29)
        path([a, b, c, next[j - 1]])
        ctx.fillStyle =
          'rgb(' +
          (128 + (rng() * 2 - 1) * strength) +
          ' ' +
          (128 + (rng() * 2 - 1) * strength) +
          ' 128)'
        ctx.fill()
        split(a, b, (1.6 + rng() * 2.4) * (1 - 0.066 * j))
        if (j < 3 || rng() < 0.76 - j * 0.093)
          split(b, c, 1.1 + rng() * 1.9, 0, 0.054 + rng() * 0.14)
      }
    }
    // Secondary slivers peel off the radial cracks, leaving a narrow
    // prismatic wedge. Vary their thickness along the length of each break.
    for (const { points, width } of cuts) {
      if (width < 1.1) continue
      for (let i = 1; i < points.length; i++) {
        if (rng() > 0.29) continue
        const a = points[i - 1],
          b = points[i],
          w = width * (0.41 + 1.37 * rng())
        path([a, [a[0] + w, b[1] - w], b])
        ctx.fillStyle = rng() > 0.48 ? '#904aa5' : '#935465'
        ctx.fill()
      }
    }
    for (const { points, width } of cuts) {
      path(points)
      ctx.strokeStyle = '#478414'
      ctx.lineWidth = width * 1.49
      ctx.stroke()
      path(points, width * 0.58)
      ctx.strokeStyle = '#a76aff'
      ctx.lineWidth = width * 0.84
      ctx.stroke()
    }
    for (let i = 0; i < 385; i++) {
      const a = rng() * Math.PI * 2
      const [x, y] = polar(a, 2 + rng() ** 3 * 112)
      const w = 0.48 + rng() ** 3 * 5
      ctx.fillStyle = rng() < 0.55 ? '#668fff' : '#866225'
      path([
        [x, y],
        [x + w, y - 0.92 * w],
        [x + 2 * w, y + w],
      ])
      ctx.fill()
    }
    mask.needsUpdate = true
  }
  paint(2417)
  return { mask, paint }
}

// Anchor damage to the sensor, independently of lens distortion, camera turns,
// and temporal AA. Mip levels follow the actual render resolution, including retro.
export function plateSample(mask: CanvasTexture, grade: Node<'vec4'>) {
  return Fn(() => {
    const chip = vec4(0).toVar()
    const left = screenUV.x.lessThan(0.5)
    const top = screenUV.y.lessThan(0.5)
    const first = top.select(damage.x, damage.y)
    const extra = top.select(damage.w, damage.z)
    // The Broken camera preset retains its two original impacts. Run
    // damage remains visible even on Natural or at zero filter strength.
    const preset = grade.x.equal(5).select(grade.z, float(0))
    const main = top.select(screenUV.x.greaterThanEqual(0.5), left)
    // If the preset already shows both fractures, reveal new hits on
    // the other diagonal from the first fatal fall.
    const secondary = extra.max(top.select(damage.y, damage.x).mul(preset))
    const amount = main.select(first.max(preset), secondary)
    If(amount.greaterThan(0), () => {
      const size = screenSize.x.min(screenSize.y)
      const center = vec2(
        left.select(top.select(float(0.068), float(0.009)), top.select(float(0.873), float(0.96))),
        top.select(left.select(float(0.1), float(0.218)), left.select(float(0.912), float(0.87))),
      )
      const span = size.mul(main.select(left.select(float(1.17), float(1.56)), float(1.12)))
      const coord = screenUV.sub(center).mul(screenSize).div(span)
      const rotated = vec2(
        coord.y.mul(0.8).sub(coord.x.mul(0.6)),
        coord.y.mul(-0.6).sub(coord.x.mul(0.8)),
      )
      const uv = left.select(rotated, coord).add(0.5)
      const level = float(mask.image.width).div(span).log2().max(0)
      const plate = texture(mask, uv)
        .level(level)
        .rgb.sub(128 / 255)
      const radius = amount.mul(0.21).add(0.27)
      const taper = coord.length().smoothstep(radius.mul(0.46), radius).oneMinus()
      const edge = screenUV.sub(0.5).abs()
      const fade = amount
        .mul(taper)
        .mul(edge.x.smoothstep(0.08, 0.26))
        .mul(edge.y.smoothstep(0, 0.1))
      const bend = plate.xy.mul(size).mul(0.045).mul(fade).div(screenSize)
      const bevel = plate.z.mul(fade)
      chip.assign(vec4(bend, bevel.mul(-2.2).saturate(), bevel.mul(2.4).saturate()))
    })
    return chip
  })()
}

// Tracking and sensor faults displace the actual image, including its light
// and contact shadows. Static fractured glass also works with a clean signal.
export const filterUV = wgslFn(`fn filterUV(q:vec2f,uv:vec2f,g:vec4f,t:f32,chip:vec4f)->vec2f{
 var out=uv+chip.xy;
 if(g.x==1.){
   let field=floor(t*29.97);
   let scan=fract(sin(floor(q.y*240.)*18.16+field)*3274.83)-.5;
   let head=smoothstep(.945,.993,q.y);
   out.x+=g.z*(.00053*sin(q.y*85.+field*.11)+scan*(.0012+head*.017));
 }
 return clamp(out,vec2f(0.),vec2f(1.));
}`)

export const sensor =
  wgslFn(`fn sensor(c:vec3f,uv:vec2f,q:vec2f,frame:texture_2d<f32>,g:vec4f,chip:vec4f)->vec3f{
 let tape=g.x==1.;
 let broken=g.x==5.;
 if(g.z<=0.||(!tape&&!broken)){return c;}
 let dims=vec2i(textureDimensions(frame));
 let p=vec2i(uv*vec2f(dims));
 let edge=smoothstep(.13,.51,length(q-.5));
 let reach=select(.00063+.0022*edge+.54*length(chip.xy),.0028,tape);
 let dx=vec2i(max(1,i32(f32(dims.x)*reach)),0);
 let a=textureLoad(frame,clamp(p-dx,vec2i(0),dims-1),0).rgb;
 let b=textureLoad(frame,clamp(p+dx,vec2i(0),dims-1),0).rgb;
 var signal=vec3f(a.r,c.g,b.b);
 if(tape){
   let ghost=textureLoad(frame,clamp(p-3*dx,vec2i(0),dims-1),0).rgb;
   signal=mix(signal,ghost,.23);
 }
 return mix(c,signal,g.z*select(min(.78,.49*edge+length(chip.xy)*51.),.58,tape));
}`)
