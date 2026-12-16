import { torch, tint } from './incident'
export { torch, tint }
import { submerged } from './water/optics'
import { wallInk } from '../materials/ink'
import { webgl, surfaceGL } from './compat'
import { retro } from './retro'
import { RES } from './contact'
import { roomCube } from './optics'
import { cubeTexture, reflect } from 'three/tsl'
import * as T from 'three/webgpu'
import {
  attribute,
  uniform,
  wgslFn,
  texture,
  positionWorld,
  positionLocal,
  normalWorld,
  cameraPosition,
  vec4,
  vec3,
  float,
  int,
  screenUV,
} from 'three/tsl'
import { patina, reliefUV } from './patina'
import { M } from '../gen/types'
import { maps } from '../materials/maps'

export const glimmers = [uniform(new T.Vector4()), uniform(new T.Vector4())]
function reflectedSmile(color: T.Node<'vec3'>) {
  let light = color
  for (const source of glimmers) {
    const delta = source.xyz.sub(positionWorld)
    const falloff = source.w
      .mul(normalWorld.dot(delta).max(0).div(delta.dot(delta).add(0.001).sqrt()))
      .div(delta.dot(delta).add(0.34))
    light = light.add(vec3(1, 0.86, 0.54).mul(falloff))
  }
  return light
}
export const inspectSurface = uniform(0)
export const steamValve = uniform(new T.Vector4())
export const cones = [uniform(new T.Vector4()), uniform(new T.Vector4())]
export const beamMatrix = uniform(new T.Matrix4())
export const shadow = new T.RenderTarget(768, 768, {
  depthTexture: new T.DepthTexture(768, 768),
})
const cube = roomCube()
export const slots = 256
export const contactData = new Uint8Array(RES * RES * slots)
export const contacts = new T.DataArrayTexture(contactData, RES, RES, slots)
contacts.format = T.RedFormat
contacts.magFilter = contacts.minFilter = T.LinearFilter
contacts.needsUpdate = true
export const impact = uniform(new T.Vector3(0, 0, -8))
// Pool pass 1 captures the submerged geometry. Pass 2 clips it from the
// reflection. No render target is sampled while it is being written.
export const deckPair = uniform(new T.Vector2())
export const poolPass = uniform(0)
export const dividerWake = uniform(new T.Vector4(0, 0, -9, 0))
export const wakes = Array.from({ length: 4 }, () => uniform(new T.Vector4(0, 0, -9, 0)))
let foot = 0
let slot = 0
export function bodyWake(x: number, z: number, t: number, strength: number) {
  wakes[slot].value.set(x, z, t, strength)
  slot = (slot + 1) % wakes.length
}
export function leaveWake(x: number, z: number, t: number, strength: number, yaw: number) {
  const side = foot % 2 ? 0.158 : -0.158
  bodyWake(
    x + side * Math.cos(yaw) - 0.23 * Math.sin(yaw),
    z - side * Math.sin(yaw) - 0.23 * Math.cos(yaw),
    t,
    strength,
  )
  foot = (foot + 1) % wakes.length
}
export function resetWater() {
  for (const w of wakes) w.value.w = 0
  foot = slot = 0
  dividerWake.value.w = 0
  impact.value.z = -8
}
const wave =
  wgslFn(`fn poolWaves(p:vec3f,m:f32,origin:vec3f,t:f32,one:vec4f,two:vec4f,three:vec4f,four:vec4f,line:vec4f)->vec3f{
 if(m!=8.){return vec3f(0.);}
 let a=p.xz;
 let d=sin(dot(a,vec2f(2.9,4.8))-1.13*t+sin(a.x*1.43+t*.46));
 let r=sin(dot(a,vec2f(-7.13,6.4))+.91*t+1.6*d);
 let f=sin(dot(a,vec2f(11.5,9.21))-.8*t+2.6*r);
 var s=vec2f(d-.62*r+.28*f,.68*d+.54*r+.24*f)*.005;
 var crests=0.;
 let points=array<vec4f,6>(one,two,three,four,vec4f(origin,2.85),line);
 for(var i=0;i<6;i++){
   let hit=points[i];
   let age=t-hit.z;
   if(age<0.||age>3.2||hit.w<.001){continue;}
   let offset=a-hit.xy;
   let radius=length(offset);
   let front=radius-.1-age*1.48;
   let strength=hit.w*exp(-6.*front*front-age*1.06)*smoothstep(0.,.078,age)*smoothstep(0.,.12,radius);
   let phase=26.*front+sin(radius*3.)+d*.33;
   let slope=(sin(phase)+.32*cos(phase*1.6))*strength;
   s+=offset/max(.01,radius)*.049*slope;
   crests+=strength*(pow(max(0.,cos(phase)),9.)-.31*max(0.,-cos(phase)));
 }
 return vec3f(s,crests);
}`)
export const beacon = uniform(new T.Vector4())
export const passageBlend = uniform(0)
const floorPoint = wgslFn(`fn floorPoint(p:vec3f,key:f32,span:vec4f)->vec3f{
 let flight=floor((key+.1)/1024.);
 let upper=flight==1.;
 let tag=floor((key+.1)/32.)-flight*32.;
 return p-vec3f(0.,select(0.,span.w,tag!=span.z)-select(0.,4.76,upper),0.);
}`)
export const arrivalLight = uniform(new T.Vector4(1, 1, 1, -1))
export const daylight = uniform(new T.Vector4())
export const shutter = uniform(new T.Vector3(0, 0, 1))
export const aperture = uniform(new T.Vector4()),
  windowSize = uniform(new T.Vector4()),
  beyondLight = uniform(new T.Vector3()),
  beyondMist = uniform(new T.Vector3())
export const steady = uniform(0)
export const hallFade = uniform(0)
export const visibility = uniform(27)
export const weatherOffset = uniform(new T.Vector2())
export const clock = uniform(0),
  mist = uniform(new T.Vector3(0.115, 0.09, 0.041))
const lighting = wgslFn(`
fn illuminate(p:vec3f,n:vec3f,eye:vec3f,uvm:vec3f,dye:vec4f,bake:vec4f,dir:vec4f,paint:vec4f,bump:vec4f,dirt:vec4f,light:vec3f,fog:vec3f,beam:vec3f,t:f32,rangeLimit:f32,hall:f32,steady:f32,reflection:vec3f,gate:vec4f,span:vec4f,other:vec3f,haze:vec3f,lampA:vec4f,lampB:vec4f,valve:vec4f,wear:vec3f,audit:f32,contact:f32,environment:vec3f,projection:mat4x4f,shadow:texture_depth_2d,beacon:vec4f,transition:f32,poolMode:f32,transmitted:vec3f,distortion:vec3f,decks:vec2f,day:vec4f,pixels:f32,arrival:vec4f)->vec3f{
 let rawTag=floor((uvm.z+.1)/32.);
 let flight=floor(rawTag/32.);
 let tag=rawTag-flight*32.;
 let id=tag-16.*floor(tag/16.);
 let m=round(uvm.z-rawTag*32.);
 let remote=tag!=span.z;
 let deck=select(decks.x,decks.y,remote);
 let sanguine=id==1.&&deck== -2.;
 let deep=id==1.&&deck== -1.;
 let sunny=id==1.&&deck==1.;
 if(poolMode>.5&&m==8.){discard;}
 if(poolMode>1.5&&p.y<-.001){discard;}
 // Both halves reference the same sloped stair run in metres. Preserve
 // the common centre even while swapping which world is the preview.
 let steps=flight>0.;
 let along=fract(p.z/12.)*12.-6.;
 let weight=select(0.,1.-smoothstep(.32,4.65,abs(along)),steps);
 let own=select(light,other,remote);
 let blend=select(0.,weight,abs(gate.w)==1.&&span.y>1.25&&abs(p.z-gate.z)<5.&&abs(p.x-gate.x)<1.5);
 let lightColor=mix(own,(light+other)*.5,blend);
 let sky=mix(select(fog,haze,remote),vec3f(.003,.004,.006),hall);
 // Test the segment from the eye to each surface against the actual opening.
 if(gate.w!=0.){
 let upright=abs(gate.w)<1.5;
 let origin=select(eye.y-gate.y,eye.z-gate.z,upright);
 let endpoint=select(p.y-gate.y,p.z-gate.z,upright);
 let hit=eye+(p-eye)*(origin/(origin-endpoint+.0000001))-gate.xyz;
 let through=origin*sign(gate.w)>=-.0001 && endpoint*sign(gate.w)<0. && abs(hit.x)<span.x && abs(select(hit.z,hit.y,upright))<span.y;
 if(remote!=through){discard;}
 }
 let q=p-vec3f(0.,select(0.,span.w,remote)-select(0.,4.76,flight==1.),0.);

 let look=eye-p;
 let dist=length(look);
 let V=normalize(look);
 let isFlat=abs(n.y)>.5;
 let U=select(vec3f(n.z,0.,-n.x),vec3f(1.,0.,0.),isFlat);
 let W=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),isFlat);
 let N=normalize(n+(U*(bump.x-.5)+W*(bump.y-.5))*1.35);
 let grain=dirt.rgb;
 var weather=mix(vec3f(1.),grain*1.13,select(.27,.73,m<4.));
 if(m==0.){
   weather*=1.-.23*exp(-max(0.,q.y)*3.)-.085*smoothstep(.53,.8,dirt.a);
   weather*=mix(vec3f(1.),vec3f(.65,.63,.79),bump.a*step(.91,dirt.a));
 }
 if(m==1.){
 weather*=1.-.165*smoothstep(.76,.96,dirt.a);
 weather*=.96+.06*abs(dot(V,N));
 }
 if(m==2.){
   let id=floor(p.xz/.6);
   let shade=fract(52.982*fract(dot(id,vec2f(.06711,.00584))));
   weather*=.89+.16*shade;
 }
 let alb=pow(max(vec3f(.001),dye.rgb*paint.rgb*weather*wear),vec3f(2.2));
 if(audit>.5){return alb*bump.z;}
 let phase=bake.w*(1.-steady);
 let flutter=sin(t*4.+phase)*.5+sin(t*2.153+phase)*.5;
 let cycle=fract((t+phase*73.)/119.);
 let fail=select(0.,smoothstep(.916,.926,cycle)*(1.-smoothstep(.967,.998,cycle)),phase>0.);
 let preheat=select(0.,(.31+.11*sin(10.*t+phase))*(1.-smoothstep(.02,1.4,t)),phase>0.);
 let cut=min(.998,fail+preheat+select(0.,(.045+.025*sin(t*10.)+smoothstep(.87,.98,flutter)*(.34+.21*sin(t*10.))),phase>.001));
 let flash=dot(beam,-V);
 let spot=smoothstep(.88,.98,flash)*(1.+1.35*smoothstep(.968,.996,flash)+.22*exp(-abs(flash-.958)*160.));

 var lit=1.;
 if(flash>.875&&!remote&&pixels<1.5&&(pixels<.5||dist<6.)){
 let h=projection*vec4f(p,1.);
 let texel=h.xy/h.w*vec2f(.5,-.5)+.5;
 if(h.w>.07&&all(abs(texel-.5)<vec2f(.496))){
 let xy=vec2i(texel*768.);
 let bias=.00019+.00047*(1.-abs(dot(n,V)))+.00032/max(.1,dist);
 for(var i=-1;i<=1;i++){
 for(var j=-1;j<=1;j++){
 lit-=select(0.,.1,textureLoad(shadow,xy+vec2i(i,j),0)+bias<h.z/h.w);
 }
 }
 }
 }
 let white=vec3f(.97,.99,1.)*spot*mix(lit,1.,transition)*max(0.,dot(N,V))*mix(4.7,8.6,hall)/(1.45+dist*dist*mix(1.,.09,hall));
 let at=arrival.w;
 let ramp=smoothstep(0.,.12,at)*(1.-smoothstep(.54,1.,at));
 var tint=mix(vec3f(1.),arrival.rgb,ramp);
 var flare=vec3f(0.);
 if(at>=0.){
 if(id==0.){tint=mix(vec3f(.42,.55,.77),tint,smoothstep(0.,.66,at));}
 if(id==1.){flare=vec3f(.072,.144,.196)*ramp*(1.-exp(-dist*.29));}
 if(id==2.||id==6.){
 let row=floor(min(21.,dist)/2.8);
 let start=.09+row*.066;
 let ignition=smoothstep(start,start+.054,at);
 let fault=(1.-steady)*(1.-smoothstep(start+.048,start+.14,at))*smoothstep(start,start+.042,at);
 tint*=.24+.76*ignition*(1.-fault*.56);
 if(m==7.){flare=vec3f(.74,.85,.92)*ramp*ignition*(1.-fault*.73);}
 }
 if(id==3.){
 let sweep=(at-.4)*4.;
 let width=abs(abs(V.x-sweep)-.123);
 flare=vec3f(.53,.4,.21)*exp(-width*width*67.)*ramp*(.21+.56*max(n.y,0.))*exp(-abs(p.y-.58)*.65);
 }
 }
 let L=normalize(dir.xyz+vec3f(.0001));
 let H=normalize(V+L);
 let nv=clamp(dot(N,V),.01,1.);let nl=clamp(dot(N,L),.01,1.);
 let nh=max(.0,dot(N,H));
 let metal=select(0.,.72,m==5.);
 let rough=clamp(paint.a,.15,1.);
 let a2=pow(rough,4.);
 let D=a2/(3.14159*pow(1.+nh*nh*(a2-1.),2.));
 let k=(rough+1.)*(rough+1.)*.125;
 let G=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
 let F0=mix(vec3f(.033),alb,metal);
 let F=F0+(1.-F0)*pow(1.-clamp(dot(H,V),0.,1.),5.);
 let diffuse=max(0.,bake.y-cut*bake.z)*clamp(1.+dot(N-n,L),.5,1.5);
 let indirect=bake.x*lightColor*mix(lightColor,vec3f(1.),.32);
 var rgb=alb*((indirect+lightColor*diffuse)*(1.-metal*.56)+white)*bump.z;
 rgb+=min(vec3f(1.5),F*G*D)*lightColor*diffuse;
 // A curved or beveled fitting should catch a strip of light along its rim.
 if((dye.a>=2. && m!=7. && m!=8.) || dye.a< -2.5){
   let tag=max(0.,dye.a-2.);
   let xz=select(vec2f(.41,.33),(vec2f(tag%256.,floor(tag/256.))-127.)/127.,dye.a>0.);
   let key=normalize(vec3f(xz.x,sqrt(max(.001,1.-dot(xz,xz))),xz.y));
   let facing=max(0.,dot(n,key));
   let sheen=pow(max(0.,dot(normalize(V+key+vec3f(.0001)),n)),select(46.,11.,m==9.));
   let grazing=pow(1.-max(0.,dot(n,V)),3.);
   rgb*=.68+.8*facing;
   rgb+=lightColor*(bake.x+.12*white.x)*(.045*grazing+select(.19,.034,m==9.||m==13.)*sheen);
   if(dye.a< -4.5){
     let ray=reflect(-V,N);
     let rib=pow(max(0.,abs(ray.y)),13.);
     let band=exp(-abs(ray.y-.49)*17.)*(.3+.7*abs(ray.x));
     let shine=(.14*rib+.24*band+.17*grazing)*(.36+bake.x+.16*white.x);
     rgb+=shine*(lightColor*.53+environment*.76)*(.73+.43*bump.z);
   }else if(dye.a< -3.5){
     let ray=reflect(-V,n);
     let strip=(1.-smoothstep(.016,.038,abs(ray.y-.024-.09*ray.x)))*(1.-smoothstep(.19,.39,abs(ray.x+.19)));
     rgb+=bake.x*(.12*environment+vec3f(.012,.024,.029)+lightColor*(.15*strip+.32*grazing+.06*max(0.,ray.y)));
   }
 }
 if(day.w>.5 && !remote){
   let v=p.xz-day.xy;
   let edge=abs(v.x+.225*v.y);
   let inside=step(-.02,v.y);
   let shaft=inside*(1.-smoothstep(.45,.58+.15*v.y,edge))*exp(-max(0.,v.y)*.55);
   let leak=exp(-abs(v.y)*5.-abs(p.y)*10.)*(1.-smoothstep(.42,.65,abs(v.x)));
   let tick=floor(t*11.);
   let shutter=select(1.,.83+.17*sin(t*10.),day.w>1.5 && steady<.5);
   let stripe=smoothstep(.55,.92,sin(12.*v.x+v.y*5.+tick*.51));
   if(day.w>1.5 && steady<.5){rgb*=1.-.34*stripe*exp(-length(v)*.88);}
   rgb+=vec3f(1.,.54,.19)*alb*shutter*(1.25*leak+day.z*(6.*shaft+.64*exp(-length(v)*.56)));
 }
 if(steps && m!=7.){
 let rise=q.y-(2.38+.5*along);
 let edge=1.-.36*exp(-max(0.,rise)*4.)*(1.-max(n.y,0.));
 let wash=(.185+.142*max(0.,n.y)+.038*clamp(rise,0.,2.))*edge;
 let fill=alb*(lightColor*wash+white)*bump.z;
 rgb=mix(rgb,fill,weight);
 }
 if(q.y<0.&&!steps){rgb+=alb*.05*smoothstep(0.,1.8,-q.y);if(id==0.){
   // Light leaking under the lip falls off rapidly along a deep shaft.
   rgb+=alb*lightColor*(.38+.13*n.x+.09*n.z)*exp(q.y*2.45)*bump.z;
   rgb*=exp(q.y*.98);
 }}

 if(m==7.&&dye.a>0.){
 let tube=1.-.18*abs(sin(uvm.y*6.283))-.36*pow(abs(uvm.x*2.-1.),8.);
 let ballast=1.-.38*step(.5,uvm.y)*smoothstep(.67,.96,flutter)*step(.001,phase);
 rgb=lightColor*dye.rgb*paint.rgb*dye.a*(1.-cut)*tube*ballast;
 }
 if((id==1.||q.y<-.01)&&m==4.&&!steps){
   // Drifting caustic lines on the floor and a soft band of thrown
   // light just above the waterline. Coordinates stay fixed to the basin.
   let a=q.xz+vec2f(.68,-.42)*q.y;
   let w=sin(dot(a,vec2f(5.7,4.4))+t*.73);
   let k=sin(dot(a,vec2f(-6.8,3.4))+1.92*w-t*.83);
   let h=sin(dot(a,vec2f(3.1,8.4))+k*1.69+t*.55);
   let filaments=exp(-abs(k+h*.69+w*.34)*11.);
   let depth=clamp(-q.y*2.,0.,1.);
   let above=step(.001,q.y)*max(n.y,0.);
   let wash=(1.-smoothstep(.01,1.16,q.y))*(1.-.94*above);
   rgb=rgb*(1.+wash*(.13*k+.48*filaments))+
     select(vec3f(.035,.104,.084),vec3f(.134,.008,.003),sanguine)*wash*select(1.,.39,deep)*(.28+filaments*.77+.39*depth);
   if(sunny){
     // Project a high strip of daylight through the roof mullions.
     let g=fract((q.xz+q.y*vec2f(.59,.32)+vec2f(1.,0.))/12.)*12.;
     let width=abs(g.x-5.65);
     let bar=abs(fract((g.y+.23*g.x)/2.12)-.5);
     let sun=(1.-smoothstep(1.35,2.15,width))*smoothstep(.013,.081,bar)
       *(1.-smoothstep(3.8,4.9,abs(g.y-6.)));
     rgb+=vec3f(1.,.68,.45)*sun*(.29+alb)*max(0.,dot(n,normalize(vec3f(.59,1.,.32))));
   }
   rgb*=1.-.33*(1.-abs(n.y))*exp(-abs(q.y-.021)*37.);
 }
 if(m==8.){
   let facing=clamp(abs(V.y)+distortion.y*1.86,.0,1.);
   let fresnel=.10+.86*pow(1.-facing,3.15);
   let path=.48/max(.22,facing);
   let extinction=select(select(vec3f(2.55,.58,.65),vec3f(3.2,1.95,1.36),deep),vec3f(.93,4.7,5.2),sanguine);
   let absorb=exp(-extinction*path);
   let scatter=select(select(vec3f(.014,.16,.137),vec3f(.004,.024,.03),deep),vec3f(.14,.002,.003),sanguine);
   let floorLight=mix(transmitted,scatter*1.68,max(transition,select(0.,1.,remote)));
   let water=floorLight*absorb+scatter*(1.-absorb);
   let reflected=mix(reflection,environment*.62,max(.63*ramp,max(transition,select(0.,1.,remote))));
   let glint=pow(max(0.,dot(normalize(vec3f(distortion.x*9.,1.,distortion.y*9.)),H)),84.);
   rgb=mix(water,reflected*vec3f(.77,.99,1.),fresnel)
      +select(vec3f(.62,.93,.96),vec3f(1.,.16,.11),sanguine)*(.166*max(0.,distortion.z)+glint*.15+.14*length(distortion.xy));
   rgb*=1.+max(-.4,min(0.,distortion.z)*.77);
   if(pixels>.5){
     // Single-pass water. Refract the tiled shelf, attenuate it at the lip
     // of a real basin, and deform reflected light with the live wake field.
     let ripple=distortion.xy;
     let cell=abs(fract(p.xz/12.)-.5)*12.;
     let plunge=select(0.,1.-smoothstep(4.70,4.86,max(cell.x,cell.y)+ripple.x*1.3),dye.w>1.);
     let bottom=p.xz-V.xz*.42/(.84+facing)+ripple*3.6;
     let joint=abs(fract(bottom*3.333)-.5);
     let grout=smoothstep(.455,.495,max(joint.x,joint.y))*(1.-smoothstep(2.,7.,dist));
     let caustic=pow(max(0.,1.-abs(ripple.x+ripple.y)*82.),5.);
     let irradiance=clamp(.27+bake.x+bake.y,.23,1.65);
     let shallow=(1.-plunge*.76)*(1.-.26*grout+.27*caustic);
     let bedlight=scatter*irradiance*(.55+shallow)*(.65+.35*lightColor);
     let rnormal=normalize(vec3f(ripple.x*6.,1.,ripple.y*6.));
     let bounce=reflect(-V,rnormal);
     var shine=0.;
     for(var j=0;j<2;j++){
       let lamp=select(lampA,lampB,j==1);
       let delta=lamp.xyz-p;
       shine+=lamp.w*pow(max(.0,dot(bounce,normalize(delta))),64.)/(3.+dot(delta,delta));
     }
     let sheen=pow(clamp(1.-abs(bounce.y-.27),.0,1.),12.);
     let skim=environment*lightColor*(.34+.33*irradiance)+scatter*(.66+sheen*.42);
     rgb=mix(bedlight,skim,fresnel)+white*.095+lightColor*(.12*glint+.34*shine)
       +select(vec3f(.42,.73,.68),vec3f(.62,.09,.055),sanguine)*max(0.,distortion.z)*.47;
   }
   if(id!=1.){
     let rim=abs(fract(p.xz/12.)-vec2f(.5))*12.;
     let edgeFoam=smoothstep(4.59,4.8,max(rim.x,rim.y)+distortion.x*.82);
     rgb+=vec3f(.12,.22,.21)*edgeFoam*(.85+.15*sin(t*2.+p.z*31.));
   }
 }
 if(pixels<.5&&m==3.&&q.y<.001&&(id==3.||id==4.)&&n.y>.9){
 rgb=mix(rgb,reflection,(1.-transition)*(.03+.39*smoothstep(.61,.88,dirt.a)));
 }
 if(m==4.&&pixels<.5){rgb+=.052*reflection*(1.-nv);}


 if(m==5.||m==15.){
 let key=normalize(vec3f(.42,1.,.34));
 let wrap=dot(N,key)*.5+.5;
 let shine=pow(max(0.,dot(reflect(-V,N),key)),19.);
 rgb=rgb*(.55+wrap*1.14)+lightColor*(.36*shine+.042*pow(1.-nv,2.))*(.22+mix(bake.x,.15,weight));
 }
 if(m==5.||m==4.||m==16.||m==8.){rgb+=environment*lightColor*(.032+.26*pow(1.-nv,2.))*(.4+mix(bake.x,.15,weight));}
 if(id==9.&&deck!=1.) {rgb=(alb+hall*vec3f(.082,.071,.053))*white*bump.z;}
 if(id==2.){rgb*=1.28;}
 if(id==0.&&deck== -1.&&m==0.){
   // In adjacent halls the old wallpaper is still visible under rime.
   let frost=1.-smoothstep(.09,1.29,q.y-.76*(dirt.a-.41)-.21*(paint.g-.8));
   rgb=mix(rgb,vec3f(.58,.81,.95)*(.091+indirect+diffuse+white)*(.84+.32*dirt.a),.77*frost);
   rgb+=environment*.14*pow(1.-nv,2.);
 }
 if(m==17.){
   let sheet=n.y>.96 && abs(q.y)<.012;
   let edge=pow(1.-nv,2.4);
   let vein=paint.r*(1.08+.67*dirt.a);
   let frost=smoothstep(.14,.97,paint.g+.28*(dirt.a-.5)+select(.0,.36*contact,sheet));
   let milky=mix(vec3f(.038,.185,.255),vec3f(.87,.96,1.),frost);
   let fill=lightColor*(.083+bake.x+diffuse*.89);
   let split=reflect(-V,N);
   let strip=pow(max(0.,split.y),24.)+.61*pow(max(0.,dot(split,normalize(vec3f(.32,.8,-.21)))),58.);
   let rim=select(.63,.24,sheet)*edge;
   let sparkle=(.47+paint.b)*(.21+frost*.46);
   rgb=(milky*(.89+.21*paint.b)+vein*vec3f(.74,.93,1.))*(fill+white);
   rgb+=(environment*(.16+edge*.74)+vec3f(.64,.94,1.)*(rim+strip*sparkle))*(.43+fill)*(1.-frost*.51);
   if(dye.a>=2.){
     // Cold transmission along the thin edges and trapped bubbles in the core.
     let flutes=pow(abs(dot(N,normalize(vec3f(.57,.21,.84)))),15.);
     let rime=smoothstep(.42,.94,N.y+.26*(paint.b-.5));
     rgb+=vec3f(.51,.86,1.)*(.07+.32*flutes+.23*rime+.25*edge)*(.82+fill);
   }
   rgb+=min(vec3f(1.45),F*G*D)*lightColor*diffuse;
   if(sheet&&!remote&&pixels<.5){
     rgb+=reflection*(.19+.63*edge)*(1.-frost*.69)*(1.-transition);
   }
 }
 if(id==10.&&m==16.){
 // Intersect the reflected direction with a virtual facade across the street.
 let pane=fract(52.982*fract(dot(floor(p.xz*.83333)+floor(p.y*.333),vec2f(.0671,.0058))));
 let ray=reflect(-V,N);
 let hit=q+ray*(3.93/max(.12,dot(ray,n)));
 let axis=hit.x*n.z-hit.z*n.x;
 let bays=fract(axis/12.);
 let stripe=fract(axis/1.72);
 let frame=1.-smoothstep(.012,.039,min(stripe,1.-stripe));
 let floors=fract((hit.y+.39)/3.);
 let ledge=smoothstep(.54,.62,floors);
 let road=1.-smoothstep(-.16,.13,hit.y);
 let breakline=smoothstep(.385,.408,abs(bays-.5));
 let opposite=mix(vec3f(.061,.094,.117),vec3f(.23,.216,.206),ledge)*(1.-.74*frame);
 let image=mix(opposite,vec3f(.37,.45,.5),max(breakline,smoothstep(5.,18.,hit.y)));
 rgb*=.18;
 rgb+=mix(image,vec3f(.061,.056,.054),road)*paint.rgb*(.32+.41*pane+.58*pow(1.-nv,3.));
 }
 if(id==5.){
 if(m==3.){rgb+=alb*vec3f(.085,.041,.026)*dir.w;}
 if(m==5.&&q.y<.03){rgb*=.46;}
 // A short vent at the actual stem. Project each rising puff onto the
 // visible ray, fading smoothly at occluders and at the eye.
 if(valve.w>0.&&!remote&&pixels<.5){
   let phase=t*.82+valve.x*3.1+valve.z;
   var vapor=0.;
   for(var i=0;i<6;i++){
     let age=fract(phase+f32(i)/6.);
     let width=.021+.104*age;
     let plume=valve.xyz+vec3f(-age*(.112+.053*sin(phase*4.-age*4.)),age*.495,.064*age*sin(phase*2.9-age*5.));
     let ray=eye-plume;
     let along=dot(ray,V);
     let off=ray-along*V;
     let visible=smoothstep(.13,.37,along)*smoothstep(-width,width,dist-along);
     vapor+=visible*exp(-dot(off,off)/(width*width))*smoothstep(0.,.16,age)*(1.-smoothstep(.19,1.,age));
   }
   let pressure=.25+.75*smoothstep(.02,.94,sin(phase*1.44));
   rgb=mix(rgb,vec3f(.41,.36,.29),min(.13,vapor*.062)*pressure*valve.w*(1.-transition));
 }
 }
 if(id==7.){rgb+=vec3f(.035,.031,.021)*smoothstep(1.,12.,dist);}

 // Integrate pools of light only along the visible portion of the camera ray.
 if(id!=9.&&!remote&&pixels<.5){
 let density=select(select(select(.009,.004,id==5.),.026,id==4.||id==7.),.003,id==1.||id==10.);
 var scatter=0.;
 for(var j=0;j<2;j++){
 let bulb=select(lampA,lampB,j==1);
 let center=bulb.xyz-vec3f(0.,1.06,0.);
 let d=clamp(dot(eye-center,V),0.,dist);
 let off=eye-d*V-center;
 scatter+=bulb.w*exp(-dot(off,off)*.69)*min(dist,3.)*.48;
 }
 let wind=eye*.024+vec3f(t*.005,t*.003,0.);
 let dust=fract(52.982*fract(dot(floor((V.xy+wind.xy*.032)*673.),vec2f(.06711,.00584))));
 rgb+=(1.-weight)*(1.-transition)*lightColor*density*scatter*(1.+smoothstep(.9989,1.,dust)*.66*(1.-smoothstep(1.8,4.,dist)));
 }
 if(m!=8.&&n.y>.99&&abs(q.y)<.021){rgb*=1.-.43*contact;}
 if(beacon.w>0.&&m==1.&&q.y<.021&&n.y>.9&&!remote){
 let axis=vec2f(cos(beacon.z),-sin(beacon.z));
 let d=q.xz-beacon.xy;
 let a=dot(d,axis);
 let b=dot(d,vec2f(-axis.y,axis.x));
 let soft=exp(-pow(max(0.,abs(a)-.135)*17.,2.)-b*b*421.);
 rgb*=1.-.84*soft*min(1.,beacon.w);
 let da=a-.15;
 let spread=.043+.255*max(0.,da);
 let off=(b-.075*da*sin(t*1.12))/spread;
 let beamGlow=exp(-off*off*1.87-1.52*abs(da))*smoothstep(-.04,.04,da);
 rgb+=vec3f(.99,.85,.48)*beacon.w*(beamGlow*.77+exp(-dot(d,d)*5.)*.049)*(bump.z*.82+.18);
 }
 let attenuation=smoothstep(min(5.,rangeLimit*.45),max(1.,rangeLimit),dist);
 rgb*=mix(1.,exp(-.037*max(0.,dist-8.)),hall);
 return mix(rgb*tint+flare,sky*select(1.,exp(min(0.,q.y)*.86),id==0.&&!steps),attenuation*attenuation);

}`)
const scale = wgslFn(
  `fn surfaceUV(q:vec3f)->vec2f{let m=round(q.z-floor((q.z+.1)/32.)*32.);
 if(m==17.){return q.xy*.181+vec2f(sin(q.y*1.43+q.x*.77),sin(q.x*.83-q.y*.51))*.023;}
 return q.xy*select(.833333,1.,abs(m-7.)<.25);}`,
)
// Signed blade coordinates run from the centre rib to either margin.
// Special instance finishes use negative dye tags. Positive tags encode the key light.
const plantTint = wgslFn(`fn bladeColor(base:vec4f,st:vec2f,dist:f32)->vec4f{
 if(base.a< -3.5){return base;}
 if(base.a< -2.5){
   let v=st.y+.032*sin(6.283*st.x+.42);
   let line=min(abs(v-.42),min(abs(v-.466),abs(v-.592)));
   let mold=1.-.35*exp(-abs(v-.5)*419.);
   return vec4f(mix(base.rgb,vec3f(.84,.73,.52),1.-smoothstep(.009,.012,line))*mold,base.a);
 }
 if(base.a>=0.){return base;}
 let u=abs(st.x);
 let v=st.y;
 if(base.a> -1.5){
   let falloff=mix(.57,1.15,smoothstep(.0,.85,v));
   return vec4f(base.rgb*falloff*mix(1.12,.88,u)+vec3f(.07,.038,.01)*v*v*v,0.);
 }
 let rib=1.-smoothstep(.01,.046,u);
 let sides=fract((v-.16*u-.078*u*u)*7.);
 let veins=1.-smoothstep(.016,.085,min(sides,1.-sides));
 let pattern=(rib*.26+veins*.14*(1.-u))*(1.-smoothstep(.6,3.2,dist));
 let light=.93+.18*st.x+.09*sin(3.14*v)-.16*u*u;
 return vec4f(base.rgb*light+vec3f(.72,.79,.31)*pattern,0.);
}`)
export function materials(seed: number, mirror: T.Texture, bed: T.Texture) {
  const [base, bump] = maps(seed)
  return [0, 1, 2, 3, 4].map((index) => {
    const furnishing = index === 4
    const detail = index === 1 || furnishing
    const mat = new T.MeshBasicNodeMaterial()
    // The Blender meshes pack a surface layer and a per-part paint mask.
    // Keep the room layer, baked illumination and key direction per instance.
    const surface = attribute('surface', 'vec3'),
      finish = attribute('finish', 'vec2'),
      data = furnishing ? vec3(surface.x.add(finish.x.mul(255).round()), surface.yz) : surface,
      plain = attribute('dye', 'vec4'),
      print = attribute('printUV', 'vec3'),
      dye = furnishing
        ? vec4(
            attribute('paint', 'vec3')
              .sqrt()
              .mul(vec3(1).add(plain.rgb.sub(1).mul(finish.y))),
            // The curved CRT uses the same reflection response as the original screen.
            finish.x.mul(255).round().equal(M.Glazing).select(float(-4), plain.w),
          )
        : detail
          ? plain
          : vec4(
              plain.rgb.mul(texture(wallInk(), print.xy).depth(int(print.z.add(0.5))).rgb),
              plain.w,
            )
    if (index === 3) {
      mat.transparent = true
      mat.depthWrite = false
      const view = cameraPosition.sub(positionWorld).normalize()
      const grazing = view.y.abs().oneMinus().pow(3)
      const cell = positionWorld.xz.div(12).fract().sub(0.5).abs().mul(12)
      const pool = cell.x
        .max(cell.y)
        .smoothstep(4.65, 4.85)
        .oneMinus()
        .mul(plain.w.smoothstep(0.55, 2))
      mat.opacityNode = grazing.mul(0.33).add(pool.mul(0.24)).add(0.38).min(0.92)
    }
    if (furnishing) {
      // Leaves rest at the centre seam. Only the active landing opens.
      const here = positionLocal.xz.sub(shutter.xy).length().lessThan(4)
      const travel = here.select(shutter.z.oneMinus().mul(surface.z), float(0))
      // The same instance channel carries +/-1 for lift leaves and a
      // tagged local pivot for the slow swing of wall-mounted doors.
      const phase = clock
        .mul(0.041)
        .add(positionLocal.x.div(12).floor().mul(9.71))
        .sin()
        .smoothstep(0.75, 1)
      // Turn all trim and hardware about the same jamb. Use a relative
      // z coordinate so a room's world offset does not change the swing.
      const angle = phase.mul(0.062)
      const dx = positionLocal.x.mod(12).add(12).mod(12).sub(data.z.sub(2))
      const dz = positionLocal.z.mod(12).add(12).mod(12).sub(0.173)
      const sin = angle.sin(),
        shift = angle.cos().sub(1)
      mat.positionNode = positionLocal.add(
        data.z
          .greaterThan(2)
          .select(
            vec3(dx.mul(shift).sub(dz.mul(sin)), 0, dx.mul(sin).add(dz.mul(shift))),
            vec3(travel, 0, 0),
          ),
      )
    }
    const detailCoords = (p: T.Node<'vec3'>) =>
      vec3(furnishing ? attribute('uv', 'vec2') : p.xz.add(p.yy), data.x)
    if (webgl) {
      const q = detail ? detailCoords(positionWorld) : data
      const layer = int(q.z.add(0.5).mod(32))
      mat.colorNode = surfaceGL({
        p: positionWorld,
        eye: cameraPosition,
        n: normalWorld,
        uvm: q,
        paint: texture(base, q.xy.mul(0.83333)).depth(layer),
        dye,
        bake: detail ? vec4(data.y, float(0), 0, 0) : attribute('irradiance', 'vec4'),
        tint,
        haze: mist,
        beyond: beyondLight,
        torch,
        gate: aperture,
        span: windowSize,
        limit: visibility,
        hall: hallFade,
        time: clock,
        steady,
        lamp0: cones[0],
        lamp1: cones[1],
        wake: wakes[0],
        decks: deckPair,
      }) as T.Node<'vec3'>
      mat.colorNode = submerged(reflectedSmile(mat.colorNode as T.Node<'vec3'>), torch, clock)
      return mat
    }
    const local = floorPoint({
      p: positionWorld,
      key: detail ? data.x : data.z,
      span: windowSize,
    }) as T.Node<'vec3'>
    const coords = detail ? detailCoords(local) : data
    const st = scale({ q: coords })
    const layer = int(coords.z.add(0.5).mod(32))

    const uv = reliefUV({
      st,
      layer: float(layer),
      P: positionWorld,
      E: cameraPosition,
      N: normalWorld,
      height: texture(bump, st).depth(layer).w,
    }) as T.Node<'vec2'>
    const relief = texture(bump, uv).depth(layer)
    const macro = texture(
      base,
      coords.xy.mul(0.116).add(local.zy.mul(0.044)).add(weatherOffset),
    ).depth(int(10))
    const second = texture(
      base,
      coords.xy.mul(0.293).add(local.yx.mul(0.087)).sub(weatherOffset),
    ).depth(int(10))
    const wear = patina({
      q: local,
      n: normalWorld,
      uv: coords,
      a: macro,
      b: second,
      seed: weatherOffset,
      ao: detail ? float(1) : attribute('directionAO', 'vec4').w,
    })
    const mirrorUV = vec3(screenUV.x, screenUV.y.oneMinus(), 0).xy.add(
      relief.xy.sub(0.5).mul(0.066),
    )
    const distortion = wave({
      p: positionWorld,
      m: float(layer),
      t: clock,
      origin: impact,
      one: wakes[0],
      two: wakes[1],
      three: wakes[2],
      four: wakes[3],
      line: dividerWake,
    }) as T.Node<'vec3'>
    mat.colorNode = lighting({
      contact: detail
        ? float(0)
        : texture(contacts, positionWorld.xz.div(12).fract()).depth(
            int(attribute('contactLayer', 'float').add(0.5)),
          ).x,
      projection: beamMatrix,
      beacon,
      transition: passageBlend,
      shadow: texture(shadow.depthTexture!),
      environment: cubeTexture(
        cube,
        reflect(positionWorld.sub(cameraPosition).normalize(), normalWorld),
      ).rgb,
      lampA: cones[0],
      lampB: cones[1],
      valve: steamValve,
      gate: aperture,
      day: daylight,
      pixels: retro,
      arrival: arrivalLight,
      span: windowSize,
      other: beyondLight,
      haze: beyondMist,
      p: positionWorld,
      n: normalWorld,
      eye: cameraPosition,
      uvm: coords,
      dye:
        index === 1
          ? plantTint({
              base: dye,
              st: attribute('uv', 'vec2'),
              dist: positionWorld.sub(cameraPosition).length(),
            })
          : dye,
      bake: detail ? vec4(data.y, float(0), 0, 0) : attribute('irradiance', 'vec4'),
      dir: detail ? vec4(0, 1, 0, 1) : attribute('directionAO', 'vec4'),
      paint: texture(base, uv).depth(layer),
      bump: relief,
      dirt: macro,
      wear,
      audit: inspectSurface,
      light: tint,
      fog: mist,
      beam: torch,
      t: clock,
      rangeLimit: visibility,
      hall: hallFade,
      steady,
      decks: deckPair,
      poolMode: poolPass,
      distortion,
      transmitted: index === 2 ? texture(bed, screenUV.sub(distortion.xy.mul(0.68))).rgb : vec3(0),
      reflection:
        index === 2 ? texture(mirror, mirrorUV.add(distortion.xy.mul(1.85))).rgb : vec3(0),
    }) as T.Node<'vec3'>
    mat.colorNode = submerged(reflectedSmile(mat.colorNode as T.Node<'vec3'>), torch, clock)
    return mat
  })
}
