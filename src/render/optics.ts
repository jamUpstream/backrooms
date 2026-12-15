import { uniform, wgslFn } from 'three/tsl'
import { Vector4, CubeTexture, DataTexture, LinearFilter } from 'three/webgpu'

// A pre-blurred six-face environment, modulated by the local probe in the material.
export function roomCube() {
  const sides = []
  for (let f = 0; f < 6; f++) {
    const pixels = new Uint8Array(64 * 64 * 4)
    for (let i = 0; i < 4096; i++) {
      const u = ((i % 64) - 31.5) / 32,
        v = (Math.floor(i / 64) - 31.5) / 32
      const lamp = Math.exp(-6 * u * u - 44 * v * v)
      const a =
        f === 2
          ? 0.22 + lamp * 0.78
          : f === 3
            ? 0.071
            : 0.103 + 0.12 * (0.5 - v * 0.5) + 0.41 * Math.exp(-48 * (v + 0.62) ** 2 - 8 * u * u)
      pixels.set([a * 255, a * 253, a * 229, 255], i * 4)
    }
    sides.push(new DataTexture(pixels, 64, 64))
  }
  const cube = new CubeTexture(sides)
  cube.minFilter = LinearFilter
  cube.generateMipmaps = false
  cube.needsUpdate = true
  return cube
}

export const farClip = uniform(30)
export const shotParams = uniform(new Vector4(3, 0, 0, 0))
export const miniature = uniform(0)
export const glass = uniform(new Vector4(0, 0, 0, 1))

// WebGPU NDC depth lies in [0,1]. Reconstruct a view-space tangent plane and
// trace the reflected ray into the visible depth buffer. Keep the planar or
// environment reflection when marching misses or leaves the viewport.
export const optics =
  wgslFn(`fn optics(c:vec3f,uv:vec2f,frame:texture_2d<f32>,depth:texture_depth_2d,far:f32,settings:vec4f,glass:vec4f,mood:f32,mini:f32,wake:vec4f)->vec3f{
 let size=vec2f(textureDimensions(frame));
 let at=clamp(vec2i(uv*size),vec2i(0),vec2i(size)-1);
 let z=(.035*far)/(far-textureLoad(depth,at,0)*(far-.035));
 let axis=vec2f(-.5,.5)+uv*vec2f(1.,-1.);
 let lens=vec2f(settings.z*size.x/size.y,settings.z);
 let ray=vec3f(axis*lens,-1.);
 let p=ray*z;
 let normal=normalize(cross(dpdy(p),dpdx(p)));
 var src=c;
 if(settings.w>.0 && z<19.){
 let bounce=reflect(normalize(ray),normal);
 for(var i=1;i<=10;i++){
 let pos=p+bounce*(.095*f32(i*i)+.078);
 if(pos.z>-.08){break;}
 let guess=.5+pos.xy*vec2f(-1.,1.)/(pos.z*lens);
 if(any(abs(guess-.5)>vec2f(.49))){break;}
 let coord=vec2i(guess*size);
 let scene=(.035*far)/(far-textureLoad(depth,coord,0)*(far-.035));
 let gap=-pos.z-scene;
 if(gap>.012&&gap<.045+.061*f32(i)){
 let weight=settings.w*pow(1.-abs(dot(normal,normalize(ray))),2.);
 src=mix(c,textureLoad(frame,coord,0).rgb,weight);
 break;
 }
 }
 }
 // A narrow horizontal diffusion streak from overdriven fluorescents.
 var smear=vec3f(0.);
 for(var j=1;j<=6;j++){
 let shift=vec2i(i32(.00085*f32(j*j)*size.x),0);
 let a=textureLoad(frame,clamp(at-shift,vec2i(0),vec2i(size)-1),0).rgb;
 let b=textureLoad(frame,clamp(at+shift,vec2i(0),vec2i(size)-1),0).rgb;
 smear+=(max(a-.91,vec3f(0.))+max(b-.91,vec3f(0.)))/f32(6+j*j);
 }
 src+=smear*vec3f(.17,.146,.082)*mood*glass.w;
 src*=1.-mood*.48*smoothstep(5.,24.,z);
 let delta=axis*vec2f(1.,-1.)*dot(axis,axis)*(.002+.005*mood)*glass.w;
 if(mini>.01 && settings.y==0.){
 let radius=mini*.006*smoothstep(.12,.57,abs(uv.y-.49));
 var col=vec3f(0.);
 let taps=9;
 for(var i=0;i<taps;i++){
 let a=f32(i)*2.39996;
 let du=vec2f(cos(a),sin(a))*sqrt((f32(i)+.5)/f32(taps))*radius*size.y;
 col+=textureLoad(frame,clamp(at+vec2i(du),vec2i(0),vec2i(size)-1),0).rgb;
 }
 src=(col+src)/f32(taps+1);
 }
 if(wake.y>.001){
   var blur=vec3f(0.);
   let separation=vec2f(.024,.005)*wake.y*size;
   for(var i=0;i<17;i++){
     let a=f32(i)*2.39996;
     let d=vec2f(cos(a),sin(a))*sqrt((f32(i)+.5)/17.)*size.y*wake.y*.015;
     let ghost=select(vec2f(0.),separation,i%3==0);
     blur+=textureLoad(frame,clamp(at+vec2i(d+ghost),vec2i(0),vec2i(size)-1),0).rgb;
   }
   src=mix(src,blur/17.,smoothstep(0.,.19,wake.y));
 }
 if(mini>0.){
 let dotCell=floor(uv*size*.45);
 let seed=dot(dotCell,vec2f(71.31,5.32))+floor(mood*12.);
 let speck=fract(sin(seed)*2733.41);
 src+=mini*.24*smoothstep(.9998,1.,speck);
 }
 let offset=delta;
 let px=vec2i(round(offset*size));
 let left=textureLoad(frame,clamp(at-px,vec2i(0),vec2i(size)-1),0).rgb;
 let right=textureLoad(frame,clamp(at+px,vec2i(0),vec2i(size)-1),0).rgb;
 let fringe=.22*glass.w*smoothstep(.18,.59,length(axis));
 return mix(src,mix(left,right,vec3f(.03,.5,.97)),fringe*vec3f(1.,0.,1.))*exp2(glass.z);
}`)
