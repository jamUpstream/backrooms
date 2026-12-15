import { Vector4 } from 'three/webgpu'
import { wgslFn, uniform } from 'three/tsl'

// Corrupt small groups of rows at tape speed. Integer loads avoid sampling
// outside the frame and require no derivatives inside divergent branches.
export const signalLoss = uniform(0)
export const tracking =
  wgslFn(`fn tracking(src:vec3f,uv:vec2f,frame:texture_2d<f32>,t:f32,loss:f32)->vec3f{
 if(loss<.001){return src;}
 let tick=floor(t*17.);
 let size=vec2f(textureDimensions(frame));
 let last=vec2i(size)-1;
 let px=floor(uv*size);
 let row=floor(uv.y*32.+tick*.71);
 let h=fract(sin(row*17.193+tick)*4273.781);
 let scan=fract(sin(px.y*26.57+tick)*2861.49);
 let band=1.-smoothstep(.001,.018,abs(uv.y-fract(tick*.281)));
 let split=smoothstep(.7,.86,h);
 let block=fract(sin(dot(floor(px/vec2f(42.,9.)),vec2f(5.7,11.09))+tick)*1724.94);
 let torn=loss*max(band,split);
 let x=(.083*(h-.85)*split*4.+.061*band*(scan-.22)+.002*(scan-.5))*loss;
 let tap=vec2i(px+size*vec2f(x,select(0.,.018*torn,block>.76)));
 let off=vec2i(1+i32(.009*size.x*torn),0);
 let red=textureLoad(frame,clamp(tap+off,vec2i(0),last),0).r;
 let green=textureLoad(frame,clamp(tap,vec2i(0),last),0).g;
 let blue=textureLoad(frame,clamp(tap-off,vec2i(0),last),0).b;
 let grit=fract(sin(dot(px,vec2f(1.237,93.32))+tick)*8424.76);
 let dropout=select(1.,.24,block>.84 && torn>.2);
 let rgb=vec3f(red,green,blue)*dropout*(.78+.21*scan)+grit*(band*.22+.027*split);
 return mix(src,rgb,loss*.10+torn*.89);
}`)

// xyzw = pressure, signed intrusion strength, elapsed seconds and seed phase
export const disturbance = uniform(new Vector4())
export const bendLens = wgslFn(`fn bendLens(coord:vec2f, fx:vec4f, t:f32)->vec2f{
 if(fx.x<=.0001){return coord;}
 let p=coord-.5;
 let r=length(p);
 let roll=t*9.+p.y*7.;
 let tear=exp(-420.*pow(abs(p.y-.38*sin(t*4.7)),2.));
 let pulse=(.084+.027*sin(roll)+.058*sin(r*17.-t*12.))*fx.x;
 return clamp(.5+p*(1.-pulse)+fx.x*vec2f(.006*sin(roll)+tear*.026*sin(roll*6.),.004*cos(roll+p.x*4.)),vec2f(.002),vec2f(.998));
}`)

// A relief carved from asymmetric elliptical fields. Finite differences light
// the brows, cheek planes and sunken sockets as the face crosses the lens.
export const intrusion =
  wgslFn(`fn intrusion(base:vec3f,coord:vec2f,fx:vec4f,res:vec2f,t:f32)->vec3f{
 let amt=abs(fx.y);
 if(amt<.001){return base;}
 let v=fx.w;
 let s=sign(fx.y);
 let u=clamp((fx.z-.34)*5.5,0.,1.);
 let q=(coord-.5)*vec2f(res.x/res.y,1.);
 let p=(q-vec2f(s*(.48-.34*sqrt(u)),.032*sin(v)+.081*u))/(.39+.369*sqrt(u));
 let angle=s*(.26+.088*sin(v)-.163*u);
 let a=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
 let xy=vec2f(a.x+.052*sin(4.*a.y+v),a.y);
 let R=length(xy*vec2f(1.55+.52*max(0.,xy.y),1.04));
 let seed=vec2f(71.47,93.61);
 let noise=fract(52.982*fract(dot(coord*res,vec2f(.06711,.005837))+floor(t*36.)*.16));
 let grain=fract(41.71*fract(dot(floor(xy*280.),seed)));
 let streak=sin(191.*xy.x+6.*sin(xy.y*7.+v)+9.*sin(xy.x*29.));
 var h=vec3f(0.);
 var depth=0.;
 var gleam=0.;
 for(var i=0;i<3;i++){
   let uv=xy+vec2f(select(0.,.006,i==1),select(0.,.006,i==2));
   let side=sign(uv.x);
   let x=abs(uv.x);
   let y=uv.y+.023*tanh(17.*uv.x);
   let socket=vec2f((x-.253)*5.3,(y+.117-.12*x)*7.4);
   let eye=dot(socket,socket);
   let ridge=vec2f(socket.x*.69,(socket.y+1.22)*1.44);
   let cheek=vec2f((x-.363)*7.,(y-.153)*5.);
   let nose=vec2f((x-.049)*10.8,(y-.135)*10.);
   let split=select(vec2f((uv.x+.033*sin(uv.y*9.))*(6.9+1.15*sin(v)),(uv.y-.56)*3.64),vec2f(uv.x*3.11,(uv.y-.404+1.33*uv.x*uv.x)*17.3),cos(v)>.36);
   let mouth=dot(split,split);
   let arch=vec2f(uv.x*1.49,uv.y);
   h[i]=.48*sqrt(max(0.,1.-dot(arch,arch)))-.221*exp(-eye)+.075*exp(-dot(ridge,ridge))+.088*exp(-dot(cheek,cheek))+.114*exp(-dot(nose,nose))-.19*exp(-mouth);
   if(i==0){
     depth=(smoothstep(.41,1.77,eye)*.86+.022)*(smoothstep(.78,1.36,mouth)*.89+.006);
     let gl=socket-vec2f(.048*side,.073);
     gleam=exp(-dot(gl,gl)*170.)*(.22+.09*side);
   }
 }
 let N=normalize(vec3f(h.x-h.y,h.x-h.z,.006));
 let L=normalize(vec3f(-.74*s,-.64,.13+.21*u));
 let edge=1.-smoothstep(.76,1.,R);
 let fibers=.56+.29*grain+.107*streak+.121*noise;
 let clay=(.049+.82*max(0.,dot(N,L)))*depth*fibers*edge;
 let mask=vec3f(.74,.665,.451)*(clay+gleam*edge)+vec3f(.002+.008*noise);
 let cover=1.-smoothstep(.94,1.23,R+streak*.031);
 return mix(base, mix(base*.155,mask,cover),amt);
}`)
