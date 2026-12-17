import { webgl } from '../compat'
import { steady } from '../shade'
import * as T from 'three/webgpu'
import {
  attribute,
  mix,
  screenCoordinate,
  positionWorld,
  normalWorld,
  cameraPosition,
  uniform,
  wgslFn,
  texture,
  vec4,
  vec2,
} from 'three/tsl'
import type { Piece } from '../../levels/motion/layout'
import { torch } from '../shade'

const paint =
  wgslFn(`fn tempera(p:vec3f, n:vec3f, eye:vec3f, dye:vec4f, lighting:vec4f, detail:vec3f, beam:vec3f, shadow:f32,castle:vec2f,actor0:vec2f,actor1:vec2f,actor2:vec2f)->vec3f{
 let t=lighting.x;
 let night=lighting.y;
 let delta=p-eye;
 let d=length(delta);
 let dir=normalize(delta);
 let sky=mix(vec3f(.79,.664,.516),vec3f(.048,.067,.16),night);
 let glaze=detail.r-.5;
 let fuzz=detail.g-.5;
 let noise=detail.b-.5;
 let spot=vec2f(sin(t*19.),cos(t*7.))*.002;
 let uv=p.xz+vec2f(.9,-.54)*p.y+spot;
 let rings=length((fract(uv*.85)-.48)*vec2f(1.,.72));
 let thumb=.03*sin(407.*rings+glaze*3.)*smoothstep(0.,.22,.39-rings)*(1.-smoothstep(1.,6.,d));
 var base=dye.rgb;
 let scratch=smoothstep(.19,.36,glaze)*smoothstep(.96,1.,sin(uv.x*395.+sin(uv.y*12.)*1.98));
 let paper=1.+glaze*.27+fuzz*.47+noise*.24+thumb+scratch*.19*(1.-smoothstep(1.,4.,d));
 if(dye.a < -.5){
 let y=smoothstep(-.1,.52,dir.y+.03*glaze);
 let day=mix(sky,vec3f(.127,.565,.751),y);
 let dusk=mix(sky,vec3f(.018,.024,.074),y);
 let star=pow(max(0.,2.*fuzz),35.)*night;
 return (mix(day,dusk,night)+star)*paper*(1.+.017*sin(t*43.));
 }
 var ao=1.;
 if(dye.a>1.5){
 let wood=1.-smoothstep(-.3,.28,max(abs(p.x)-13.,abs(p.z+9.)-17.)+.15*noise);
 let u=p.x*2.45+glaze*.02;
 let v=p.z*.34+sin(floor(u)*2.734);
 let join=min(min(fract(u),1.-fract(u)),min(fract(v),1.-fract(v))*6.);
 let groove=mix(.41,1.,smoothstep(.006,.027,join+smoothstep(5.,21.,d)*.027));
 let grain=sin(91.*u+noise*8.+sin(v*4.)*3.);
 let timber=vec3f(.66,.354,.125)*groove*(.96+.117*sin(floor(u)*8.)+.038*grain+.15*noise);
 let felt=mix(vec3f(.047,.134,.024),vec3f(.338,.453,.082),clamp(.51+noise+.24*sin(p.z*.4+p.x*.21)+fuzz*.33,0.,1.));
 base=mix(felt,timber,select(wood,1.,dye.a>2.5));
 let carpet=smoothstep(6.5,9.9,p.z+.35*glaze)*lighting.z;
 base=mix(base,vec3f(.44,.293,.08),carpet);
 ao=shadow;
 {
 let actors=array<vec2f,3>(actor0,actor1,actor2);
 for(var i=0;i<3;i++){
 let c=p.xz-actors[i];
 let reach=clamp(dot(c,vec2f(.76,-.49)),0.,1.);
 let b=c-vec2f(.86,-.54)*reach;
 ao*=1.-.56*exp(-19.*dot(c,c))-.38*exp(-12.*dot(b,b))*(1.-reach*.61);
 }
 }
 }
 let key=normalize(vec3f(-.68,.89,.42));
 let nn=normalize(n+vec3f(fuzz,noise,glaze)*.093);
 let face=max(dot(key,nn),0.);
 let rim=max(dot(normalize(vec3f(.46,.62,-.81)),nn),0.);
 let spec=pow(clamp(dot(normalize(key-dir),nn),0.,1.),24.);
 let bounce=.33+.18*nn.y;
 let day=vec3f(.81,.755,.72)*bounce+face*vec3f(1.09,.91,.69)+vec3f(.45,.59,.76)*rim;
 let cold=vec3f(.124,.179,.414)*(.22+.43*rim+.23*face+.24*nn.y);
 let lamp=vec3f(abs(p.x)-3.88,p.y-2.9,p.z-4.+8.*clamp(round((4.-p.z)/8.),0.,3.));
 let practical=7.*max(0.,-dot(nn,normalize(lamp))+.28)/(1.+dot(lamp,lamp))*exp(-.069*dot(lamp,lamp));
 let localZ=p.z-castle.x;
 let tour=vec3f(9.,13.9,castle.x)-p;
 let room=select(0.,.25+max(0.,dot(nn,normalize(tour)))*.73,abs(localZ)<6. && abs(p.x)<13. && p.y>9.9);
 let bulb=vec3f(1.,.51,.15)*(practical*night+room*.51);
 let flash=5.*smoothstep(.87,.99,dot(beam,dir))/(1.+.08*d*d);
 var rgb=(base*paper*(mix(day,cold,night)+bulb+flash)+spec*.082*(1.-night))*ao;
 if(dye.a>2.5){
 let spacing=fract(p.xz/6.)*6.-3.;
 let pool=exp(-dot(spacing,spacing)*.38);
 rgb*=vec3f(1.,.81,.63)*(.29+.86*pool)+.14;
 rgb+=vec3f(.39,.18,.052)*pool*(night+.18);
 }
 if(dye.a>.5 && dye.a<1.5){rgb+=base*(.38+night*1.51);}
 if(p.y>=10. && abs(localZ)<6. && abs(p.x)<13.) {
 let edge=min(abs(abs(p.x)-13.),abs(abs(localZ)-6.));
 let contact=min(length(max(abs(p.xz-vec2f(-8.8,castle.x-3.))-vec2f(2.5,1.62),vec2f(0.))),length(max(abs(p.xz-vec2f(8.7,castle.x-3.3))-vec2f(2.24,1.21),vec2f(0.))));
 rgb*=.52+.48*smoothstep(0.,1.26,min(contact,edge)+p.y-10.);
 }
 rgb*=1.+sin(t*19.)*.015;
 if(abs(p.x)<1.24 && p.z < -28. && p.z > -53. && p.y>-.5 && dye.a<1.){
 rgb+=vec3f(.28,.137,.034)*night*pow(abs(p.x)*.79,4.);
 }
 rgb+=vec3f(1.,.617,.24)*lighting.w;
 if(abs(localZ)<8. && p.y>9.){rgb=mix(sky,rgb,castle.y);}
 if(dye.a<-.2 && n.y>.6){
 rgb+=vec3f(.16,.34,.42)*(.51+.46*sin(p.z*4.+t*4.));
 rgb=mix(rgb,sky,smoothstep(8.,17.,d)*.36);
 }
 return mix(rgb,sky,smoothstep(42.,105.,d));
}`)

export class Studio {
  readonly light = uniform(new T.Vector4())
  readonly castle = uniform(new T.Vector2())
  readonly feet = Array.from({ length: 3 }, () => uniform(new T.Vector2(999, 999)))
  readonly origin = uniform(new T.Vector3())
  private maps: T.Texture[] = []
  private canvas = document.createElement('canvas')
  private shade = new T.CanvasTexture(this.canvas)
  readonly miniature: T.MeshBasicNodeMaterial
  readonly surface: T.MeshBasicNodeMaterial
  readonly field: T.MeshBasicNodeMaterial
  readonly tread: T.MeshBasicNodeMaterial
  readonly sky: T.MeshBasicNodeMaterial
  constructor(rng: () => number) {
    const bytes = new Uint8Array(512 * 512)
    for (let i = 0; i < bytes.length; i++) bytes[i] = rng() * 256
    const grain = new T.DataTexture(bytes, 512, 512, T.RedFormat)
    grain.wrapS = grain.wrapT = T.RepeatWrapping
    grain.magFilter = T.LinearFilter
    grain.generateMipmaps = true
    grain.minFilter = T.LinearMipmapLinearFilter
    grain.needsUpdate = true
    this.canvas.width = this.canvas.height = 1024
    this.maps.push(grain, this.shade)
    const material = (mode: number, fitted = false) => {
      const m = new T.MeshBasicNodeMaterial()
      const p = positionWorld.sub(this.origin)
      const uv = p.xz.add(p.y.mul(0.761)).add(this.light.x.mul(43).sin().mul(0.00043))
      const tex = texture(grain, uv.mul(0.092)).r
      const fine = texture(grain, uv.mul(0.85)).r
      const macro = texture(grain, uv.mul(0.004)).r
      const sample = texture(
        this.shade,
        p.xz
          .mul(1 / 120)
          .add(0.5)
          .add(vec2(0, 0.25)),
      ).r
      const pigment = attribute('pigment', 'vec4')
      const dye = fitted
        ? vec4(
            mix(attribute('paint', 'vec3'), pigment.rgb, attribute('finish', 'vec2').y),
            pigment.w,
          )
        : pigment
      m.colorNode = paint({
        p,
        n: normalWorld,
        eye: cameraPosition.sub(this.origin),
        dye: mode === 0 ? dye : vec4(1, 1, 1, mode),
        lighting: vec4(this.light.x.mul(steady.oneMinus()), this.light.yzw),
        detail: vec4(tex, fine, macro, 1).xyz,
        actor0: this.feet[0],
        actor1: this.feet[1],
        actor2: this.feet[2],
        beam: torch,
        castle: this.castle,

        shadow: mode === 2 ? sample : uniform(1),
      }) as T.Node<'vec3'>
      if (webgl) {
        const color =
          mode === 0
            ? dye.rgb
            : mode === 2
              ? vec4(0.34, 0.54, 0.17, 1).rgb.mul(sample)
              : vec4(0.38, 0.68, 0.91, 1).rgb
        m.colorNode = color
          .mul(tex.mul(0.23).add(0.83))
          .mul(this.light.y.mul(-0.79).add(1))
          .mul(normalWorld.y.mul(0.26).add(0.78))
      }
      if (mode === -1) m.side = T.BackSide
      else if (mode === 2) m.maskNode = p.z.lessThan(this.light.z.oneMinus().mul(2000000).add(9.98))
      return m
    }
    this.surface = material(0)
    this.miniature = material(0, true)
    this.tread = material(0)
    if (webgl) this.tread.maskNode = positionWorld.xz.distance(cameraPosition.xz).lessThan(14)
    else
      this.tread.maskNode = wgslFn(`fn glimmer(xy:vec2f,len:f32)->bool {
      let threshold=fract(52.982*fract(dot(floor(xy),vec2f(.06711,.005838))));
      return threshold>=smoothstep(8.,16.,len);
    }`)({
        xy: screenCoordinate.xy,
        len: positionWorld.xz.distance(cameraPosition.xz),
      }) as T.Node<'bool'>
    this.field = material(2)
    this.sky = material(-1)
  }
  shadows(items: Piece[]) {
    const ctx = this.canvas.getContext('2d')!
    this.shade.flipY = false
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 1024, 1024)
    ctx.save()
    ctx.scale(1024 / 120, 1024 / 120)
    ctx.translate(60, 90)
    for (const { x, z, w, d, h, kind } of items) {
      if (kind === 'castle' || kind === 'tower' || (z < -40 && Math.abs(x) < 16)) continue
      for (let k = 11; k >= 0; k--) {
        const off = k * h * 0.044
        ctx.fillStyle = 'rgba(10,8,17,.065)'
        ctx.fillRect(x - w / 2 + off, z - d / 2 - off * 0.56, w, d)
      }
      ctx.shadowColor = 'black'
      ctx.shadowBlur = 6
      ctx.fillStyle = '#353535'
      ctx.fillRect(x - w * 0.48, z - d * 0.48, w * 0.96, d * 0.96)
      ctx.shadowBlur = 0
    }
    ctx.restore()
    this.shade.needsUpdate = true
  }
  dispose() {
    for (const m of [this.tread, this.miniature, this.surface, this.field, this.sky, ...this.maps])
      m.dispose()
  }
}
