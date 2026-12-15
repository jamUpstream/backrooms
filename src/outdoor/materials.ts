import { mix } from 'three/tsl'
import { webgl } from '../render/compat'
import * as T from 'three/webgpu'
import {
  cameraPosition,
  positionWorld,
  uniform,
  texture,
  wgslFn,
  vec2,
  vec3,
  normalWorld,
} from 'three/tsl'

function field(bytes: Uint8Array) {
  const size = 512
  const map = new T.DataTexture(bytes, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const sunset = wgslFn(`fn duskSky(ray:vec3f,a:vec3f,b:vec3f,c:vec3f,sun:vec3f,dim:f32)->vec3f{
 let y=max(0.,ray.y);
 let d=length(ray-sun);
 let aureole=exp(-d*3.4);
 let base=mix(vec3f(.94,.401,.165),vec3f(.094,.167,.301),smoothstep(.0,.59,y));
 var sky=mix(base,vec3f(.036,.075,.169),smoothstep(.43,1.,y));
 let glow=vec3f(1.,.52,.175)*dim;
 sky+=glow*(.47*exp(-y*8.)+.65*aureole);
 let f=.65*a.x+.25*b.x+.10*c.x;
 let depth=smoothstep(.374,.64,f)*smoothstep(.008,.12,y);
 let edges=clamp(.5+4.*(a.g-a.r)+2.*(b.g-b.r),0.,1.);
 let vapor=mix(vec3f(.1,.113,.18),vec3f(.29,.22,.27),edges)+glow*(.45+1.25*aureole)*edges*(1.-smoothstep(.42,.65,f));
 let haze=.44*smoothstep(.45,.65,b.r)*exp(-y*1.6);
 sky=mix(sky,vec3f(.96,.595,.382),haze);
 sky=mix(sky,vapor,depth*.94);
 sky+=glow*(.013/(.012+d*d*2.7)+8.*(1.-smoothstep(.017,.020,d)))*(1.-.60*depth);
 return sky*dim;
}`)
const earth = wgslFn(`fn earth(p:vec3f,a:vec3f,b:vec3f,c:vec3f)->vec3f{
 let x=p.x;
 let z=-p.z;
 let edge=abs(x)-1.34+.112*(c.r-.5)+.06*(b.r-.5);
 let path=max(edge,z-4.38+.29*(b.r-.5)+.04*(c.b-.5));
 let line=abs(fract((z+.12)/1.48)-.5);
 let join=1.-smoothstep(.001,.007,line);
 let grain=.58+.3*b.r+.16*c.r+.22*c.b;
 var concrete=vec3f(.24,.19,.144)*grain*(1.-.51*join);
 let stain=smoothstep(.45,.71,a.r*.35+b.r*.65);
 concrete*=1.-.38*stain-.62*exp(-abs(edge)*21.);
 let road=abs(z-13.1)-2.58;
 let grass=mix(vec3f(.106,.064,.022),vec3f(.31,.18,.051),a.r)*grain*.66;
 var ground=mix(grass,concrete,1.-smoothstep(-.004,.004,path));
 if(road<.12){
   let paint=(1.-smoothstep(.039,.06,abs(road+.235)))*.6+(1.-smoothstep(.039,.06,abs(z-13.1)))*step(.43,fract(x*.23));
   ground=mix(vec3f(.058,.052,.05),vec3f(.49,.36,.19),paint)*grain;
 }
 let pole=abs(x+7.75+.229*(17.3-z));
 ground*=1.-.78*(1.-smoothstep(.041,.26,pole))*step(z,17.3);
 ground*=1.-.53*exp(-pow(abs(z-15.82)*1.7,2.));
 ground*=1.-.57*smoothstep(.36,.68,b.r)*smoothstep(15.4,16.6,z);
 let shadow=x-.235*z;
 let posts=abs(fract((shadow+2.31+.33)/2.75+.5)-.5);
 ground*=1.-.55*(1.-smoothstep(.009,.036,posts))*step(z,9.8);
 ground*=.24+.76*smoothstep(.04,.36,z);
 let crack=abs(x-.38+.48*(z-2.1)+.17*(b.r-.5)+.07*(c.r-.5));
 ground*=1.-.69*(1.-smoothstep(.001,.009,crack))*smoothstep(1.3,2.1,z)*(1.-smoothstep(3.65,4.08,z));
 return mix(ground,vec3f(.63,.285,.13),smoothstep(13.,76.,z)*.62);
}`)

export class DuskLight {
  map: T.DataTexture
  sun = uniform(new T.Vector3(0.229, 0.106, -1).normalize())
  time = uniform(0)
  gain = uniform(1)
  dim = uniform(1)
  constructor(bytes: Uint8Array) {
    this.map = field(bytes)
  }
  sky() {
    const m = new T.MeshBasicNodeMaterial()
    m.side = T.BackSide
    m.depthWrite = false
    const ray = positionWorld.sub(cameraPosition).normalize()
    const uv = ray.xz
      .div(ray.y.max(0.0).add(0.045))
      .mul(vec2(0.096, 0.067))
      .add(vec2(this.time.mul(0.0017), 0.43))
    if (webgl) {
      m.colorNode = mix(vec3(0.98, 0.47, 0.22), vec3(0.14, 0.23, 0.48), ray.y.smoothstep(0, 0.56))
        .add(ray.dot(this.sun).smoothstep(0.998, 1).mul(2))
        .mul(texture(this.map, uv).r.mul(0.36).add(0.77))
        .mul(this.gain)
        .mul(this.dim)
      return m
    }
    m.colorNode = (
      sunset({
        ray,
        sun: this.sun,
        dim: this.dim,
        a: texture(this.map, uv).rgb,
        b: texture(this.map, uv.mul(3.31)).rgb,
        c: texture(this.map, uv.mul(11.2)).rgb,
      }) as T.Node<'vec3'>
    ).mul(this.gain)
    return m
  }
  ground(x: number, z: number) {
    const m = new T.MeshBasicNodeMaterial()
    const p = positionWorld.sub(vec3(x, 0, z))
    if (webgl) {
      m.colorNode = texture(this.map, p.xz.mul(0.39))
        .rgb.mul(vec3(0.27, 0.23, 0.11))
        .mul(this.gain)
        .mul(this.dim)
      return m
    }
    m.colorNode = (
      earth({
        p,
        a: texture(this.map, p.xz.mul(0.06)).rgb,
        b: texture(this.map, p.xz.mul(0.39)).rgb,
        c: texture(this.map, p.xz.mul(1.87)).rgb,
      }) as T.Node<'vec3'>
    )
      .mul(this.gain)
      .mul(this.dim)
    return m
  }
  paint(hex: number) {
    const m = new T.MeshBasicNodeMaterial()
    m.colorNode = normalWorld
      .dot(this.sun)
      .max(0)
      .mul(0.78)
      .add(0.46)
      .mul(uniform(new T.Color(hex)))
      .mul(this.dim)
      .mul(this.gain)
    return m
  }
}
