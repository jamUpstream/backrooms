import { glslFn } from 'three/tsl'
export let webgl = false
export async function detectBackend() {
  try {
    if (await navigator.gpu?.requestAdapter()) return
  } catch {}
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl)
    throw new Error(
      "Your browser can't run Backrooms. WebGPU is unavailable and WebGL 2 could not start. Enable hardware acceleration or use a newer browser, then reload.",
    )
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  webgl = true
}
export function useFallback() {
  webgl = true
}
// Portable fragment path. Reuse the generator's light probes, atlas and
// portal coordinates. No depth copies, floating point MRTs or compute passes.
export const surfaceGL =
  glslFn(`vec3 indoor(vec3 p,vec3 eye,vec3 n,vec3 uvm,vec4 paint,vec4 dye,vec4 bake,vec3 tint,vec3 haze,vec3 beyond,vec3 torch,vec4 gate,vec4 span,float limit,float hall,float time,float steady,vec4 lamp0,vec4 lamp1,vec4 wake,vec2 decks){
 float tag=mod(floor((uvm.z+.1)/32.),32.);
 bool remote=abs(tag-span.z)>.45;
 if(uvm.z>=3072. && abs(gate.w)==1.) remote=(p.z-gate.z)*gate.w<0.;
 if(gate.w!=0.){
 bool upright=abs(gate.w)<1.5;
 float a=upright?eye.z-gate.z:eye.y-gate.y;
 float b=upright?p.z-gate.z:p.y-gate.y;
 vec3 hit=mix(eye,p,a/(a-b+.0000001))-gate.xyz;
 bool through=a*sign(gate.w)>=-.0001 && b*sign(gate.w)<0. && abs(hit.x)<span.x && abs(upright?hit.y:hit.z)<span.y;
 if(remote!=through)discard;
 }
 vec3 L=remote?beyond:tint;
 float d=length(p-eye);
 vec3 v=normalize(eye-p);
 float beam=smoothstep(.87,.986,dot(-v,torch))*max(dot(v,n),0.)*mix(11.,16.,hall)/(1.5+d*d*mix(1.,.09,hall));
 float m=mod(floor(uvm.z+.5),32.);
 float fail=bake.w>.001?(1.-steady)*smoothstep(.84,1.,sin(time*3.+bake.w))*.55:0.;
 vec3 diffuse=pow(max(dye.rgb*paint.rgb,vec3(.001)),vec3(2.2));
 vec3 rgb=diffuse*(L*(bake.x+bake.y-bake.z*fail)+beam)*(.84+.16*n.y);
 if(m==7.&&dye.a>0.)rgb=L*dye.rgb*paint.rgb*dye.a*(1.-fail);
 // The two stair halves carry a 1024 or 2048 offset in the material tag.
 // Both can lie below the current floor without being submerged.
 if(p.y<-.05 && uvm.z<1024. && !remote){
  vec2 pos=p.xz+p.y*vec2(.54,-.31);
  float net=sin(pos.x*5.2+time*.82)+cos(pos.y*6.4+sin(pos.x*4.+time));
  rgb+=vec3(.032,.078,.081)*exp(-abs(net)*10.);
 }
 if(m==8.){
   vec2 q=p.xz;
   float r=length(q-wake.xy);
   float age=max(.0,time-wake.z);
   float ripple=sin((r-age*1.32)*32.)*exp(-abs(r-age*1.32)*3.7-age*1.88)*wake.w;
   vec2 drift=sin(q*vec2(7.2,6.9)+sin(q.yx*3.2+time)+time*.83)+.45*sin(q.yx*21.+q*6.-time);
   vec3 N=normalize(vec3(drift.x*.032+ripple*.093,1.,drift.y*.032+ripple*.093));
   float edge=pow(1.-clamp(dot(v,N),0.,1.),3.);
   vec3 reflected=reflect(-v,N);
   float spec=0.;
   for(int k=0;k<2;k++){
     vec4 lamp=k==0?lamp0:lamp1;
     spec+=lamp.w*pow(max(.0,dot(reflected,normalize(lamp.xyz-p))),119.);
   }
   float caustic=pow(clamp(1.-abs(.41*drift.x+.48*drift.y),0.,1.),8.);
   float deck=remote?decks.y:decks.x;
   bool pool=mod(tag,16.)==1.;
   vec3 scatter=pool&&deck==-2.?vec3(.16,.006,.008):pool&&deck==-1.?vec3(.009,.045,.053):vec3(.026,.16,.165);
   vec2 cell=abs(fract(q/12.)-.5)*12.;
   float deep=dye.w>1.?1.-smoothstep(4.7,4.86,max(cell.x,cell.y)+N.x*.32):0.;
   vec2 joint=abs(fract((q-v.xz*.42/(.84+abs(v.y))+N.xz*.54)*3.333)-.5);
   float grout=smoothstep(.455,.495,max(joint.x,joint.y))*(1.-smoothstep(2.,7.,d));
   vec3 bed=scatter*(.34+bake.x+bake.y)*(.32+(1.-deep*.76)*(1.-.26*grout+.27*caustic));
   rgb=L*(mix(bed,scatter*.52+vec3(.064),edge)+.095*beam+.17*spec+.10*abs(ripple));
 }
 return mix(rgb*mix(1.,exp(-.037*max(0.,d-8.)),hall),mix(haze,vec3(.003,.004,.006),hall),smoothstep(limit*.38,max(.1,limit),d));
}`)
export const stockGL =
  glslFn(`vec3 finishGL(vec3 c,vec2 q,vec4 g,vec4 lens,float t,vec4 wake,vec4 chip,float retro){
 vec2 xy=q-.5;
 float r=dot(xy,xy);
 float noise=fract(sin(dot(floor(q*1340.),vec2(1.909,7.471))+floor(t*24.))*3914.32)-.5;
 vec3 x=max(c*1.16*exp2(g.y)*max(.15,1.-.72*lens.x*r),vec3(.0));
 vec3 col=x*(1.+x*.19)/(1.+x*.73);
 float y=dot(col,vec3(.2126,.7152,.0722));
 vec3 stock=col;
 if(g.x==2.)stock=vec3(y);
 if(g.x==1.)stock=mix(col,vec3(y),.4)*vec3(.8,1.,1.13)*(.92+.08*sin(q.y*800.));
 if(g.x==3.)stock=sqrt(y)*vec3(.18,1.17,.32);
 if(g.x==4.)stock=col*vec3(1.24,.93,.69);
 if(g.x==5.)stock=col*vec3(.78,1.04,.98)*(.95+.05*sin(q.y*600.));
 col=mix(col,stock,g.z)+noise*.065*lens.y*sqrt(y);
 col=col*(1.-.79*chip.z)+vec3(.82,.92,1.)*chip.w*(1.12*sqrt(y)+.51*y);
 if(retro>.5){
   float levels=retro>1.5?45.:80.;
   vec3 mapped=pow(max(col,vec3(0.)),vec3(.45455));
   col=pow(max(vec3(0.),floor(mapped*levels+.5+noise*.67)/levels),vec3(2.2));
 }
 float lid=(1.-smoothstep(wake.x*.72-.12,wake.x*.72+.04,abs(xy.y)+xy.x*xy.x*.31))*smoothstep(0.,.58,wake.x);
 return lid*max(col,vec3(0.))*g.w;
}`)
