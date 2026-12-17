import { capture } from './glitch/signal'
import { wetCamera } from './water/refraction'
import { Shutter } from './shutter'
import { cameraBlur, previousFrame, shutterTime } from './blur'
import { webgl, useFallback, stockGL } from './compat'
import { lensPlate, plateSample, filterUV, sensor, sampleLens } from './filters'
import { retro, palette } from './retro'
import { resolution } from '../settings/quality'
import { intrusion, bendLens, disturbance } from './distortion'
import { FloatingChain } from './divider'
import type { Wader } from '../player/divider'
import { foliage } from './foliage'
import { sublevel } from '../gen/sublevels'
import { layerTag } from '../gen/routes'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { traa } from 'three/addons/tsl/display/TRAANode.js'
import { mrt, output, velocity, screenSize } from 'three/tsl'
import { passageBlend, contacts, contactData, slots } from './shade'
import { prefs } from '../ui/accessibility'
import { steady, hallFade, visibility } from './shade'
import { farClip, glass, shotParams, optics, miniature } from './optics'
import { beamMatrix, shadow, torch } from './shade'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three/webgpu'
import { pass, screenUV, wgslFn, uniform } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { type Lamp, type Rect, propNames, furnishingNames, hash } from '../gen/types'
import {
  deckPair,
  poolPass,
  cones,
  steamValve,
  aperture,
  windowSize,
  beyondLight,
  beyondMist,
  clock,
  weatherOffset,
  materials,
  mist,
  tint,
} from './shade'
import { frozenShape } from './ice'
import { fitting } from './fittings'
import { forms } from './props'
import { shroud } from './shroud'
import { propOffset, shapeTag, hingeTag, stride, type Batch } from './geometry'
// Profiled bucket and paper cup, with hollow interior and rolled lip.
// Profiles use the same longitudinal Z axis as the batched cylinders.
function vessel() {
  const profile = [
    [0, -0.5],
    [0.355, -0.5],
    [0.37, -0.483],
    [0.37, -0.45],
    [0.378, -0.448],
    [0.465, 0.435],
    [0.487, 0.443],
    [0.5, 0.467],
    [0.494, 0.489],
    [0.47, 0.5],
    [0.45, 0.49],
    [0.443, 0.46],
    [0.35, -0.423],
    [0.337, -0.443],
    [0, -0.443],
  ]
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    48,
  ).rotateX(-Math.PI / 2)
}
// Short rolled lips catch light at the ends of tubes without changing the
// centreline or the contact faces used by elbows and couplings.
function machinedTube() {
  const section = [
    [0, -0.5],
    [0.446, -0.5],
    [0.482, -0.498],
    [0.497, -0.492],
    [0.5, -0.485],
    [0.5, 0.485],
    [0.497, 0.492],
    [0.482, 0.498],
    [0.446, 0.5],
    [0, 0.5],
  ]
  return new T.LatheGeometry(
    section.map(([r, y]) => new T.Vector2(r, y)),
    40,
  ).rotateX(Math.PI / 2)
}
export const waking = uniform(new T.Vector4(1, 0, 0, 0))
export const grade = uniform(new T.Vector4(0, 0, 1, 1))
export const lens = uniform(new T.Vector4(1, 1, 0.32, 1))
const atmosphere = uniform(0.76)
const finish =
  wgslFn(`fn film(c:vec3f,q:vec2f,t:f32,g:vec4f,l:vec4f,res:vec2f,mood:f32,wake:vec4f,chip:vec4f)->vec3f{
 let xy=q-.5;
 let r=dot(xy,xy);
 let vignette=max(.055,(1.-.46*l.x*r)*(1.-.8*l.z*smoothstep(.128,.48,r))*(1.-mood*.58*smoothstep(.045,.47,r)));
 let pixel=vec2u(q*res);
 var seed=(pixel.x*1597334677u) ^ (pixel.y*3812015801u) ^ (u32(t*24.)*2798796415u);
 seed=(seed^(seed>>16u))*2246822519u;
 seed=(seed^(seed>>13u))*3266489917u;
 let noise=f32(seed^(seed>>16u))*(1./4294967296.)-.5;
 let x=max(c*1.16*exp2(g.y)*vignette,vec3f(.0));
 var col=x*(1.+x*.19)/(1.+x*.73);
 // Curve the signal before the user-selected print or video stock.
 let Y=dot(col,vec3f(.2126,.7152,.0722));
 let shoulder=smoothstep(.14,1.,Y);
 let drift=1.+.029*sin(t*1.25+.42*sin(.51*t))+.018*sin(5.3*q.y-1.6*t);
 let balance=mix(vec3f(.70,.90,.84),vec3f(1.09,1.055,.83),smoothstep(.005,.37,Y));
 let stock=pow(mix(col,vec3f(Y),.155),vec3f(1.27))*balance*drift;
 let white=vec3f(1.04,1.025,.927)*dot(stock,vec3f(.2126,.7152,.0722));
 let veil=vec3f(.0022,.0031,.0021)*smoothstep(0.,.035,Y);
 col=mix(col,mix(stock,white,.43*shoulder)+veil,mood);
 let lum=dot(col,vec3f(.2126,.7152,.0722));
 // A damaged edge scatters light from the scene. Black stays black.
 let scattered=chip.w*(1.12*sqrt(lum)+.51*lum);
 col=col*(1.-.79*chip.z)+vec3f(.82,.92,1.)*scattered;
 let value=dot(col,vec3f(.2126,.7152,.0722));
 let lines=.5+.5*cos(q.y*6.283185*min(240.,floor(res.y*.39)));
 let tracking=sin(q.y*78.+t*3.);
 var film=col;
 let exposed=smoothstep(.0,.026,value);
 let grit=noise*sqrt(value)*l.y;
 if(g.x==1.){
   film=mix(vec3f(value),col,.57)*vec3f(1.08,1.02,.94)+vec3f(.014,.009,.007)*exposed;
   let sweep=1.-smoothstep(.0,.062,abs(q.y-fract(t*.102)));
   film*=1.-.113*lines+.027*tracking-.082*sweep;
   film+=grit*(.123+.19*smoothstep(.95,.999,q.y));
 }
 if(g.x==2.){
   let silver=dot(col,vec3f(.32,.59,.09));
   film=vec3f(pow(silver,1.093)*(1.33-.24*smoothstep(.18,.95,silver)));
 }
 if(g.x==3.){
   let intensifier=1.-exp(-4.1*pow(value,.79));
   let phosphor=mix(vec3f(.135,1.,.223),vec3f(.59,1.,.65),pow(intensifier,4.));
   film=phosphor*intensifier*(1.-.11*lines)*(1.-.85*smoothstep(.099,.425,r))*(1.+noise*.26*l.y);
 }
 if(g.x==4.){
   let negative=pow(col,vec3f(1.09,1.07,1.11));
   film=negative*mix(vec3f(1.34,.91,.67),vec3f(1.12,1.01,.91),shoulder)+vec3f(.013,.009,.015)*exposed;
   film+=grit*.053;
 }
 if(g.x==5.){
   let edge=smoothstep(.115,.47,r);
   let column=abs(q.x-.9328)*res.x;
   let fault=(1.-smoothstep(.35,1.23,column))*(.17+.65*smoothstep(.11,.7,q.y));
   let hot=fract(52.982*fract(dot(floor(q*vec2f(1134.,672.)),vec2f(.06711,.00584))));
   film=mix(col,vec3f(value),.19)*vec3f(.956,1.014,1.042)*(1.-.38*edge);
   film+=exposed*(vec3f(.02,.113,.089)*fault+vec3f(.59,.12,.045)*step(.999965,hot));
   film+=grit*(.035+.09*edge);
 }
 let lid=(1.-smoothstep(wake.x*.72-.12,wake.x*.72+.04,abs(xy.y)+xy.x*xy.x*.31))*smoothstep(0.,.58,wake.x);
 return lid*max(vec3f(0.),mix(col,film,g.z)+noise*(.022+.056*mood)*l.y*sqrt(value))*g.w;
}`)

const lighting = [
  [1, 0.964, 0.628],
  [0.59, 0.85, 1.01],
  [0.86, 0.948, 1],
  [1, 0.88, 0.72],
  [0.86, 0.94, 1.04],
  [1.32, 0.79, 0.43],
  [0.95, 1.09, 0.93],
  [0.92, 1.04, 0.96],
  [1.47, 0.89, 0.54],
  [0, 0, 0],
  [1.16, 1.11, 1.01],
]
const hallSky = new T.Color(0.003, 0.004, 0.006)
const fog = [
  [0.035, 0.024, 0.009],
  [0.053, 0.163, 0.18],
  [0.034, 0.042, 0.048],
  [0.053, 0.045, 0.04],
  [0.027, 0.036, 0.045],
  [0.092, 0.05, 0.022],
  [0.018, 0.023, 0.02],
  [0.072, 0.085, 0.067],
  [0.065, 0.024, 0.018],
  [0, 0, 0],
  [0.58, 0.703, 0.8],
]
export class View {
  renderer = new T.WebGPURenderer({ forceWebGL: webgl, antialias: false })
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(68, 1, 0.035, 30)
  pipeline = new T.RenderPipeline(this.renderer)
  bed = new T.RenderTarget(1, 1, { type: T.HalfFloatType })
  mirror = new T.RenderTarget(512, 256, { type: T.HalfFloatType })
  reflected = new T.PerspectiveCamera()
  submerged = false
  basin = false
  reflective = false
  private plate = lensPlate()
  private dividers = new Set<FloatingChain>()
  private available = Array.from({ length: slots }, (_, i) => i)
  mains = new Set<T.Mesh>()
  private surfaceMaterial(mesh: T.Mesh) {
    // Draw only the water triangles with alpha when there is no refraction pass.
    mesh.material =
      mesh.geometry.groups.length && (webgl || this.quality >= 4)
        ? [this.mats[0], this.mats[3]]
        : this.mats[0]
  }
  mats = materials(25, this.mirror.texture, this.bed.texture)
  mood = 0.76
  quality = 1
  photo = false
  focus = 3
  aperture = 0
  automatic = true
  adaptive = false
  private pixels = new T.RenderPipeline(this.renderer)
  private previous = -1
  private shutter = new Shutter()
  motionBlur = 0
  private flashlight = new T.PerspectiveCamera(68, 1, 0.036, 26)
  private caster = new T.MeshBasicNodeMaterial()
  private direction = new T.Vector3()
  private aim = new T.Vector3()
  private gain = 0
  level = 0
  nearby(x: number, z: number, lamps: Lamp[], solids: Rect[]) {
    steamValve.value.w = 0
    if (this.level === 5) {
      for (const b of solids) {
        if (!b.steam) continue
        const distance = Math.hypot(b.x - x, b.z - z)
        if (distance < 5.9) {
          steamValve.value.set(
            b.x + 0.117,
            1.495,
            b.z,
            1 - T.MathUtils.smoothstep(distance, 3.6, 5.9),
          )
          break
        }
      }
    }
    const d = (l: Lamp) => (x - l.x) ** 2 + (z - l.z) ** 2
    const visible = lamps
      .filter(
        (l) =>
          l.power > 0 &&
          d(l) < 40 &&
          !solids.some((b) => {
            if ((b.h ?? 3) < 2.2) return false
            const c = Math.cos(b.a),
              s = Math.sin(b.a),
              u = c * (x - b.x) - s * (z - b.z),
              v = s * (x - b.x) + c * (z - b.z)
            const dx = 1 / (c * (l.x - x) - s * (l.z - z) || 1e-6),
              dz = 1 / (s * (l.x - x) + c * (l.z - z) || 1e-6)
            const i = (-b.w / 2 - u) * dx,
              j = (b.w / 2 - u) * dx,
              k = (-b.d / 2 - v) * dz,
              m = (b.d / 2 - v) * dz
            return (
              Math.max(0, Math.min(i, j), Math.min(k, m)) <
              Math.min(0.985, Math.max(i, j), Math.max(k, m))
            )
          }),
      )
      .sort((a, b) => d(a) - d(b))
    for (let i = 0; i < cones.length; i++) {
      const l = visible[i]
      if (l) cones[i].value.set(l.x, l.y, l.z, l.power)
      else cones[i].value.w = 0
    }
  }
  storey = 0
  setLevel(level: number, seed = 2417, storey = 0) {
    this.shutter.reset()
    this.storey = storey
    this.level = level
    this.plate.paint(seed)
    const offset = hash(seed, 17, -73) ^ hash(2417, 17, -73)
    weatherOffset.value.set((offset & 65535) / 65536, (offset >>> 16) / 65536)

    if (level !== 1) this.bed.setSize(1, 1)
    this.reflective = [1, 3, 4].includes(level) || (level === 0 && storey === -1)
    const area = sublevel(level, storey)
    deckPair.value.x = storey
    tint.value.fromArray(area?.light ?? lighting[level])
    mist.value.fromArray(area?.fog ?? fog[level])
    windowSize.value.z = layerTag(level, storey)
    this.scene.background = new T.Color().fromArray(area?.fog ?? fog[level])
  }
  portal(
    to: number,
    x: number,
    y: number,
    z: number,
    axis: number,
    w: number,
    h: number,
    offset: number,
    storey = this.storey,
  ) {
    aperture.value.set(x, y, z, axis)
    windowSize.value.x = w
    windowSize.value.y = h
    windowSize.value.w = offset
    deckPair.value.y = storey
    const area = sublevel(to, storey)
    beyondLight.value.fromArray(area?.light ?? lighting[to])
    beyondMist.value.fromArray(area?.fog ?? fog[to])
  }
  closePortal() {
    passageBlend.value = 0
    aperture.value.w = 0
  }
  private rawPass!: ReturnType<typeof pass>
  private mainPass!: ReturnType<typeof pass>
  // Compile against the same color and velocity attachments as the live frame.
  prepareExterior(object: T.Group) {
    if (webgl) return
    const camera = this.camera.clone()
    camera.far = 150
    camera.position.copy(object.position).add(new T.Vector3(0, 1.68, 1.5))
    camera.rotation.set(0, 0, 0)
    camera.updateProjectionMatrix()
    const target = this.renderer.getRenderTarget(),
      prior = this.renderer.getMRT()
    try {
      this.renderer.setRenderTarget(this.mainPass.renderTarget)
      this.renderer.setMRT(this.mainPass.getMRT())
      const preview = new T.Scene()
      preview.add(object)
      this.renderer.render(preview, camera)
      preview.remove(object)
    } finally {
      this.renderer.setMRT(prior)
      this.renderer.setRenderTarget(target)
    }
  }
  async init() {
    try {
      await this.renderer.init()
    } catch {
      throw Error(
        "Your browser can't start WebGPU or WebGL 2. Check hardware acceleration and reload.",
      )
    }
    if (!('isWebGPUBackend' in this.renderer.backend) && !webgl) {
      useFallback()
      this.mats = materials(25, this.mirror.texture, this.bed.texture)
    }
    document.body.prepend(this.renderer.domElement)
    this.scene.background = new T.Color().fromArray(mist.value.toArray())
    if (webgl) {
      const raw = (this.rawPass = pass(this.scene, this.camera))
      raw.renderTarget.texture.type = T.UnsignedByteType
      const chip = plateSample(this.plate.mask, grade)
      const uv = screenUV.add(chip.xy).saturate()
      this.pipeline.outputNode = stockGL({
        c: wetCamera(
          raw.getTextureNode('output'),
          uv,
          cameraBlur(
            sampleLens(raw.getTextureNode('output'), uv, grade),
            raw.getTextureNode('output'),
            raw.getTextureNode('depth'),
            uv,
            true,
          ),
        ),
        q: screenUV,
        g: grade,
        lens,
        t: clock,
        wake: waking,
        chip,
        retro,
      })
      this.resize()
      window.addEventListener('resize', () => this.resize())
      return
    }
    const scenePass = (this.mainPass = pass(this.scene, this.camera))
    scenePass.setMRT(mrt({ output, velocity }))
    const aa = traa(
      scenePass.getTextureNode('output'),
      scenePass.getTextureNode('depth'),
      scenePass.getTextureNode('velocity'),
      this.camera,
    )
    const color = (aa as typeof aa & { getTextureNode(): T.TextureNode }).getTextureNode()
    // Resolve edges before the lens warp, then use the same distorted UV
    // for glow and occlusion to keep outlines registered while turning.
    const shade = ao(scenePass.getTextureNode('depth'), null!, this.camera)
    shade.resolutionScale = 0.75
    shade.samples.value = 16
    shade.radius.value = 0.64
    shade.scale.value = 1.26
    const contact = shade.getTextureNode()
    const glow = bloom(aa, 0.33, 0.76, 0.79)
    const halo = (glow as typeof glow & { getTextureNode(): T.TextureNode }).getTextureNode()
    const d = screenUV.sub(0.5)
    const coord = d.mul(d.dot(d).mul(0.68).sub(0.34).mul(lens.z).add(1)).add(0.5)
    const chip = plateSample(this.plate.mask, grade)
    const filtered = (base: T.Node<'vec2'>) =>
      filterUV({
        q: screenUV,
        uv: base,
        g: grade,
        t: clock,
        chip,
      }) as T.Node<'vec2'>
    const signal = (frame: T.TextureNode, depth: T.TextureNode, uv: T.Node<'vec2'>) =>
      sensor({
        c: wetCamera(frame, uv, cameraBlur(sampleLens(frame, uv, grade), frame, depth, uv, false)),
        q: screenUV,
        uv,
        frame,
        g: grade,
        chip,
      })
    const uv = filtered(bendLens({ coord, fx: disturbance, t: clock }) as T.Node<'vec2'>)
    const step = screenSize.reciprocal().mul(1.15)
    const aoFactor = contact
      .sample(uv)
      .r.mul(0.52)
      .add(contact.sample(uv.add(step)).r.mul(0.24))
      .add(contact.sample(uv.sub(step)).r.mul(0.24))
    const occlusion = aoFactor.oneMinus().mul(atmosphere).mul(0.74).oneMinus()
    const finalColor = finish({
      chip,
      mood: atmosphere,
      res: screenSize,
      wake: waking,
      c: (
        optics({
          c: signal(color, scenePass.getTextureNode('depth'), uv),
          uv,
          depth: scenePass.getTextureNode('depth'),
          frame: color,
          settings: shotParams,
          far: farClip,
          mini: miniature,
          mood: atmosphere,
          glass,
          wake: waking,
        }) as T.Node<'vec3'>
      )
        .mul(occlusion)
        .add(halo.sample(uv).rgb.mul(lens.w).mul(atmosphere.mul(1.85).add(0.85))),
      q: screenUV,
      t: clock,
      g: grade,
      l: lens,
    })
    this.pipeline.outputNode = intrusion({
      base: finalColor,
      coord: screenUV,
      fx: disturbance,
      res: screenSize,
      t: clock,
    })
    const raw = (this.rawPass = pass(this.scene, this.camera))
    this.pixels.outputNode = intrusion({
      base: palette({
        c: finish({
          chip,
          c: signal(raw.getTextureNode('output'), raw.getTextureNode('depth'), filtered(screenUV)),
          q: screenUV,
          mood: atmosphere,
          res: screenSize,
          wake: waking,
          t: clock,
          g: grade,
          l: lens,
        }),
        uv: screenUV,
        res: screenSize,
        mode: retro,
      }),
      coord: screenUV,
      fx: disturbance,
      res: screenSize,
      t: clock,
    })
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  resize(exportScale = 0) {
    this.shutter.reset()
    const pixels = this.quality >= 4
    if (!webgl) {
      const size = pixels && document.documentElement.classList.contains('mobile') ? 384 : 768
      shadow.setSize(size,size)
    }
    retro.value = pixels ? this.quality - 3 : 0
    for (const mesh of this.mains) this.surfaceMaterial(mesh)
    const canvas = this.renderer.domElement
    canvas.style.imageRendering = pixels ? 'pixelated' : 'auto'
    if (pixels) {
      const size = resolution(this.quality, innerWidth, innerHeight)
      this.renderer.setPixelRatio(1)
      this.renderer.setSize(size.width, size.height, false)
      canvas.style.width = '100vw'
      canvas.style.height = '100vh'
    } else {
      this.renderer.setPixelRatio(exportScale || [0.72, 1, 1.25, 1.5][this.quality])
      this.renderer.setSize(innerWidth, innerHeight)
    }
    const scale = [0.35, 0.55, 0.9, 1, 0.1, 0.1][this.quality]
    this.mirror.setSize(Math.ceil(innerWidth * scale), Math.ceil(innerHeight * scale))
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
  }
  // Avoid splitting one hinge between two keys at half-millimetre positions.
  private hingeKey(x: number, z: number) {
    return Math.round(x * 1000 + 1e-6) + ',' + Math.round(z * 1000 + 1e-6)
  }
  private leaves = new Map<string, Set<(angle: number) => void>>()
  swing(x: number, z: number, angle: number, layer?: T.Object3D) {
    const key = (layer ? layer.id + '/' : '') + this.hingeKey(x, z)
    for (const move of this.leaves.get(key) ?? []) move(angle)
  }
  add(
    {
      vertices,
      indices,
      waterIndices = 0,
      details,
      keys,
      contacts: mask,
      mooring,
      doors,
      inkUV,
      bodies,
    }: Batch,
    parent: T.Object3D = this.scene,
    moving?: import('./loose').PropBatch,
  ) {
    const geo = new T.BufferGeometry(),
      buf = new T.InterleavedBuffer(vertices, stride)
    const fields: Record<string, number> = {
      position: 3,
      normal: 3,
      surface: 3,
      dye: 4,
      irradiance: 4,
      directionAO: 4,
    }
    let offset = 0
    for (const [name, k] of Object.entries(fields)) {
      geo.setAttribute(name, new T.InterleavedBufferAttribute(buf, k, offset))
      offset += k
    }
    geo.setAttribute(
      'printUV',
      inkUV
        ? new T.BufferAttribute(inkUV, 3)
        : new T.BufferAttribute(new Float32Array((vertices.length / stride) * 3), 3),
    )
    const releaseDoors: (() => void)[] = []
    const slot = this.available.pop()
    if (slot === undefined) throw Error('Contact texture capacity exceeded')
    const upload = (pixels: Uint8Array) => {
      contactData.set(pixels, slot * pixels.length)
      contacts.addLayerUpdate(slot)
      contacts.needsUpdate = true
    }
    upload(mask)
    if (moving) moving.upload = upload
    geo.setAttribute(
      'contactLayer',
      new T.BufferAttribute(new Float32Array(vertices.length / stride).fill(slot), 1),
    )
    geo.setIndex(new T.BufferAttribute(indices, 1))
    if (waterIndices) {
      geo.addGroup(0, indices.length - waterIndices, 0)
      geo.addGroup(indices.length - waterIndices, waterIndices, 1)
    }
    const main = new T.Mesh(geo, this.mats[0])
    this.surfaceMaterial(main)
    this.mains.add(main)
    main.geometry.computeBoundingSphere()
    parent.add(main)
    const groups: T.InstancedMesh[] = []
    let phone: T.Mesh<T.BufferGeometry, T.MeshBasicNodeMaterial> | undefined
    const firstProp = propOffset + 7
    const lots: number[][] = Array.from({ length: firstProp + propNames.length }, () => [])
    for (let i = 0; i < details.length; i += 13) {
      const w = details[i + 3],
        h = details[i + 4],
        d = details[i + 5],
        small = Math.max(Math.abs(w), h, d) < 0.086
      const rounded = w > 0 && Math.min(w, h, d) > 0.023 && Math.max(w, h, d) < 2.45
      const shape = Math.floor(details[i + 7] / shapeTag)
      lots[
        shape
          ? shape + 7
          : d < 0
            ? h < 0
              ? 7
              : 5
            : h < 0
              ? 4
              : w < 0
                ? 1
                : small
                  ? 3
                  : rounded
                    ? 2
                    : 0
      ].push(i)
    }
    for (const [kind, selected] of lots.entries()) {
      const cylinder = kind === 1
      if (!selected.length) continue
      const profile = propNames[kind - firstProp]
      const box = profile
        ? forms[profile]()
        : kind === 22
          ? shroud()
          : kind >= 20
            ? frozenShape(kind)
            : kind >= 11
              ? fitting(kind)
              : kind === 10
                ? new T.TorusGeometry(0.86, 0.5, 32, 24, Math.PI / 2).rotateX(Math.PI / 2)
                : kind >= 8
                  ? foliage(kind === 8)
                  : kind === 7
                    ? vessel()
                    : kind === 5
                      ? new T.TorusGeometry(0.457, 0.043, 20, 72).scale(1, 1, 1 / 0.086)
                      : kind === 4
                        ? new T.SphereGeometry(0.5, 52, 32)
                        : cylinder
                          ? machinedTube()
                          : kind === 2
                            ? new RoundedBoxGeometry(1, 1, 1, 3, 0.059)
                            : new T.BoxGeometry()
      const baked = profile && (furnishingNames as readonly string[]).includes(profile)
      const count = selected.length,
        props = new T.InstancedMesh(box, this.mats[baked ? 4 : 1], count)
      const surface = new T.InstancedBufferAttribute(new Float32Array(3 * count), 3)
      const dye = new T.InstancedBufferAttribute(new Float32Array(4 * count), 4)
      box.setAttribute('surface', surface)
      box.setAttribute('dye', dye)
      const obj = new T.Object3D()
      const hinges = new Map<string, { x: number; z: number; indices: number[] }>()
      for (let i = 0; i < count; i++) {
        const j = selected[i]
        obj.position.fromArray(details, j)
        obj.scale.fromArray(details, j + 3)
        obj.scale.x = Math.abs(obj.scale.x)
        obj.scale.y = Math.abs(obj.scale.y)
        obj.scale.z = Math.abs(obj.scale.z)
        obj.rotation.set(
          details[j + 12] >= hingeTag ? 0 : details[j + 12],
          details[j + 6],
          0,
          'YXZ',
        )
        obj.updateMatrix()
        props.setMatrixAt(i, obj.matrix)
        const id = bodies?.[j]
        if (id !== undefined && moving) {
          moving.bind(id, props, i, obj.matrix)
          if (!phone && moving.props[id].spec.kind === 'telephone') {
            phone = moving.mountPhone(Math.min(1, 0.18 + details[j + 11] * 1.8))
            parent.add(phone)
          }
        }
        const pivot = doors?.[j]
        if (pivot) {
          const { x, z } = pivot
          const key = (pivot.timber ? parent.id + '/' : '') + this.hingeKey(x, z)
          let hinge = hinges.get(key)
          if (!hinge) hinges.set(key, (hinge = { x, z, indices: [] }))
          hinge.indices.push(i)
        }
        surface.setXYZ(
          i,
          // Per-face materials replace the generator material, preserving room and stair bits.
          (details[j + 7] % shapeTag) - (baked ? details[j + 7] % 32 : 0),
          details[j + 11],
          profile === 'liftLeaf'
            ? Math.cos(details[j + 6])
            : profile === 'ductLiner' ||
                profile === 'ductDeck' ||
                profile === 'stairStep' ||
                profile === 'stairLanding'
              ? 2 +
                hash(0xafd1, Math.round(details[j] * 100), Math.round(details[j + 2] * 100)) /
                  4294967296
              : 0,
        )
        dye.setXYZW(
          i,
          details[j + 8],
          details[j + 9],
          details[j + 10],
          profile === 'trolleyBow' ||
            profile === 'chairFrame' ||
            profile === 'chairSpine' ||
            profile === 'serviceBell' ||
            profile === 'slide' ||
            profile === 'barrel'
            ? -5
            : kind === 8
              ? -1
              : kind === 9
                ? -2
                : kind === 15
                  ? -3
                  : kind === 11
                    ? -4
                    : details[j + 7] % 32 === 7
                      ? 0
                      : 2 + keys[j / 13],
        )
      }
      // Share one transform per hinge and instance family. Keep the original
      // floats for exact closure, including the slanted blades and cylinder axes.
      const tilt = new T.Matrix4(),
        matrix = new T.Matrix4()
      for (const [key, { x, z, indices }] of hinges) {
        const rest = new Float32Array(indices.length * 16)
        indices.forEach((index, i) => {
          props.getMatrixAt(index, matrix)
          matrix.toArray(rest, i * 16)
        })
        const moves = this.leaves.get(key) ?? new Set<(angle: number) => void>()
        const move = (angle: number) => {
          const c = Math.cos(angle),
            s = Math.sin(angle)
          tilt.makeRotationY(angle).setPosition(x * (1 - c) - s * z, 0, z * (1 - c) + s * x)
          for (let i = 0; i < indices.length; i++) {
            matrix.fromArray(rest, 16 * i)
            if (angle) matrix.premultiply(tilt)
            props.setMatrixAt(indices[i], matrix)
          }
          props.instanceMatrix.needsUpdate = true
        }
        this.leaves.set(key, moves)
        moves.add(move)
        releaseDoors.push(() => {
          moves.delete(move)
          if (!moves.size) this.leaves.delete(key)
        })
      }
      if (kind === 3) props.userData.fine = true
      props.computeBoundingSphere()
      if (profile === 'liftLeaf') props.boundingSphere!.radius += 1
      if (hinges.size) props.boundingSphere!.radius += 2.1
      parent.add(props)
      groups.push(props)
    }
    const chain = mooring ? new FloatingChain(mooring, this.mats[1]) : undefined
    if (chain) {
      parent.add(...chain.meshes)
      groups.push(...chain.meshes)
      this.dividers.add(chain)
    }
    return () => {
      for (const release of releaseDoors) release()
      if (phone) {
        phone.removeFromParent()
        phone.material.dispose()
      }
      if (chain) this.dividers.delete(chain)
      this.available.push(slot)
      this.mains.delete(main)
      parent.remove(main, ...groups)
      main.dispose()
      geo.dispose()
      for (const p of groups) {
        p.dispose()
        p.geometry.dispose()
      }
    }
  }
  draw(t: number, wader?: Wader) {
    const src = this.camera
    const dt = this.previous < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.previous))
    this.previous = t
    if (this.level === 1)
      for (const chain of this.dividers) {
        const { x, z, length, storey } = chain.anchor
        if (
          storey === this.storey &&
          Math.hypot(src.position.x - x, src.position.z - z - length / 2) < 16
        )
          chain.step(t, dt, wader)
      }
    if (aperture.value.w !== 0) {
      const a = aperture.value
      const horizontal = Math.abs(a.w) > 1.5
      const depth = horizontal ? src.position.y - a.y : src.position.z - a.z
      const radius = Math.hypot(src.position.x - a.x, depth, horizontal ? src.position.z - a.z : 0)
      passageBlend.value = 1 - T.MathUtils.smoothstep(radius, 1.45, 5)
    }
    src.getWorldDirection(this.direction)
    let meter = 0
    for (const b of cones) {
      const lamp = b.value
      this.aim.set(lamp.x, lamp.y, lamp.z).sub(src.position)
      meter +=
        (lamp.w *
          (0.41 + Math.max(0, this.direction.dot(this.aim) / Math.max(0.01, this.aim.length())))) /
        (1 + this.aim.lengthSq() * 0.28)
    }
    const target =
      this.automatic && this.level !== 9
        ? Math.min(0.27, 0.19 - meter * 0.29 - this.direction.y * 0.18)
        : 0
    this.gain +=
      (target - this.gain) *
      (1 - passageBlend.value) *
      (1 - Math.exp(-dt * (target > this.gain ? 1.38 : 3.1)))
    glass.value.set(0, 0, this.gain, Math.min(lens.value.z * 2.5, 1))
    if (src.far !== 150) {
      const target = visibility.value > 27 ? 68 : 30
      if (src.far !== target) {
        src.far = target
        src.updateProjectionMatrix()
      }
    }
    if (src.far !== 150 && this.scene.background instanceof T.Color)
      this.scene.background.fromArray(mist.value.toArray()).lerp(hallSky, hallFade.value)
    steady.value = Number(prefs.steady || prefs.reduceGlitch)
    shutterTime.value = this.shutter.advance(src, dt, this.photo ? 0 : this.motionBlur)
    previousFrame.value.copy(this.shutter.reprojection)
    farClip.value = src.far
    shotParams.value.set(
      this.focus,
      this.aperture,
      2 * Math.tan((src.fov * Math.PI) / 360),
      this.quality > 0 && this.quality < 4
        ? this.reflective
          ? 0.14
          : this.level === 10
            ? 0.19
            : 0
        : 0,
    )
    atmosphere.value = this.mood
    clock.value = t
    capture(
      this.renderer,
      (webgl || this.quality >= 4 ? this.rawPass : this.mainPass).renderTarget.texture,
    )
    if (webgl) {
      this.pipeline.render()
      return
    }
    if (this.quality !== 5 && torch.value.lengthSq() > 0.1) {
      const beam = this.flashlight
      beam.position.copy(src.position)
      beam.quaternion.copy(src.quaternion)
      beam.translateX(0.091)
      beam.translateY(-0.104)
      beam.coordinateSystem = T.WebGPUCoordinateSystem
      beam.updateProjectionMatrix()
      beam.updateMatrixWorld()
      beamMatrix.value.multiplyMatrices(beam.projectionMatrix, beam.matrixWorldInverse)
      const remote = this.scene.children.find(
        (o) =>
          o.visible &&
          o.userData.level !== undefined &&
          (o.userData.level !== this.level || (o.userData.storey ?? 0) !== this.storey),
      )
      if (remote) remote.visible = false
      this.scene.overrideMaterial = this.caster
      this.renderer.setRenderTarget(shadow)
      this.renderer.render(this.scene, beam)
      this.renderer.setRenderTarget(null)
      this.scene.overrideMaterial = null
      if (remote) remote.visible = true
    }
    this.scene.traverseVisible((o) => {
      if (o.userData.miniature) o.userData.miniature(this.quality === 5)
      if (o.userData.fine) {
        const pins = o as T.InstancedMesh
        const sphere = pins.boundingSphere!
        pins.count =
          sphere.center.distanceTo(this.camera.position) - sphere.radius <
          [11, 16, 22, 28, 9, 7][this.quality]
            ? pins.instanceMatrix.count
            : 0
      }
    })
    if ((this.reflective || this.basin) && this.quality < 4 && !this.submerged) {
      const cam = this.reflected,
        src = this.camera
      cam.copy(src)
      cam.position.y *= -1
      cam.rotation.x *= -1
      cam.rotation.z *= -1
      for (const m of this.mains) m.material = this.mats[0]
      if (this.level === 1 || this.basin) {
        this.bed.setSize(this.mirror.width, this.mirror.height)
        poolPass.value = 1
        this.renderer.setRenderTarget(this.bed)
        this.renderer.render(this.scene, src)
        poolPass.value = 2
      }
      this.renderer.setRenderTarget(this.mirror)
      this.renderer.render(this.scene, cam)
      this.renderer.setRenderTarget(null)
      poolPass.value = 0
      for (const m of this.mains) m.material = this.mats[2]
    }
    if (this.quality >= 4) this.pixels.render()
    else this.pipeline.render()
  }
}
