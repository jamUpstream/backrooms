import { wgslFn } from 'three/tsl'
// The masks use metres. Their incommensurate scales separate weather from the
// factory repeat of brick, ceramic, printed paper and commercial carpet.
export const reliefUV =
  wgslFn(`fn offsetUV(st:vec2f,layer:f32,P:vec3f,E:vec3f,N:vec3f,height:f32)->vec2f{
 let d=E-P;
 let v=normalize(d);
 let flat=abs(N.y)>.5;
 let ray=select(vec2f(v.x*N.z-v.z*N.x,v.y),v.xz,flat);
 let depth=select(select(.0028,.0055,layer==11.),.0037,layer==1.);
 let amount=select(0.,depth,layer==1.||layer==2.||layer==4.||layer==11.);
 return st+ray*(height-.57)*amount*(1.-smoothstep(2.,7.,length(d)))/max(.34,dot(v,N));
}`)
export const patina =
  wgslFn(`fn weathering(q:vec3f,n:vec3f,uv:vec3f,a:vec4f,b:vec4f,seed:vec2f,ao:f32)->vec3f{
 let m=round(uv.z)-floor((uv.z+.1)/32.)*32.;
 let tag=floor((uv.z+.1)/32.);
 let id=tag-16.*floor(tag/16.);
 let flat=abs(n.y)>.5;
 let xy=select(vec2f(q.x*n.z-q.z*n.x,q.y),q.xz,flat);
 let cell=xy+seed*79.3;
 let code=fract(52.982*fract(dot(floor(cell/1.731),vec2f(.06711,.00584))));
 let local=fract(cell/1.731)-.5;
 let tone=fract(52.982*fract(dot(floor((q.xz+n.xz*.01)/12.),vec2f(.06711,.00584))+seed.x));
 let blotch=(a.a-.5)*.105+(b.a-.5)*.079+(b.x-.85)*.29;
 var tint=vec3f(.987+blotch)+vec3f(.048,.034,.017)*(tone-.5);
 let staining=smoothstep(.56,.92,a.a*.64+b.a*.59);
 let rim=exp(-abs(.68-a.a*.53-b.a*.61)*41.);
 let speckle=smoothstep(.55,.9,b.a+a.a*.16);
 if(m==7.){return vec3f(1.);}
 if(flat&&n.y>0.&&abs(q.y)<.16){
 let lane=1.-smoothstep(.32,1.27,abs(fract(q.x/12.)*12.-6.+(a.a-.5)*.55));
 let edge=pow(1.-clamp(ao,0.,1.),2.);
 tint*=1.-.29*edge-.13*staining-.035*rim;
 if(m==1.||m==13.||m==12.){
 tint*=1.-.095*lane+.032*sin(13.*q.x+4.*b.a);
 }
 if(id==3.||id==5.){
 let track=fract(q.x/12.)*12.;
 let under=select(min(abs(track-4.3),abs(track-7.2)),abs(abs(track-6.)-1.4),id==5.);
 tint*=1.-.31*exp(-under*under*6.)*smoothstep(.3,.75,b.a);
 }
 // Paired heel and toe stamps with interruptions in the dusty tread.
 if((id==2.||id==7.||id==4.||id==9.)&&code>.64){
 let j=floor((local.y+.5)*3.);
 let foot=vec2f(local.x-.077*cos(3.14159*j)+local.y*.14,fract((local.y+.5)*3.)-.5);
 let shape=min(length((foot-vec2f(0.,.108))*vec2f(29.,7.)),length((foot+vec2f(0.,.121))*vec2f(36.,11.)));
 tint*=1.-.18*(1.-smoothstep(.75,1.05,shape))*step(.22,fract(foot.y*30.+abs(foot.x)*17.))*(1.-speckle*.75);
 }
 }
 if(!flat){
 if(m==12.){tint*=1.03-.24*staining-.069*rim-.096*speckle;}
 let base=exp(-max(q.y,0.)*4.);
 let drip=pow(.5+.5*sin(68.*xy.x+13.*b.x+sin(q.y*2.)),9.);
 let scratch=exp(-abs(local.y+.092*local.x-.018*sin(34.*local.x)*b.a)*420.)*(1.-smoothstep(.064,.185,abs(local.x)));
 tint*=1.-base*(.089+.27*a.a)-.095*staining-.13*drip*staining*smoothstep(.29,.65,a.a);
 tint*=1.-.32*scratch*step(.33,code);
 let scuff=exp(-abs(q.y-.91-.083*(b.a-.5))*16.)*smoothstep(.46,.83,b.a);
 tint*=1.-scuff*.27;
 if(m==0.||m==6.||m==3.||m==9.){
 // Adhesive outlines, mineral trails and small ballpoint loops.
 let tape=abs(local-vec2f(.16,.06));
 let border=max(tape.x-.081,tape.y-.019);
 if(code>.9&&border<.002){tint*=vec3f(1.,.943,.788)*(.94+.09*b.a-.32*exp(-abs(border)*560.));}
 let mark=abs(local.y-.017*sin(163.*local.x+.6*sin(350.*local.x))-.37*local.x);
 if(code<.05&&abs(local.x)<.063){tint*=1.-.62*exp(-mark*760.);}
 tint*=1.-vec3f(.23,.21,.3)*speckle*base;
 }
 }
 if(n.y<-.7&&(m==2.||m==3.||m==4.)){
 tint*=1.-vec3f(.12,.185,.31)*(staining+.38*rim);
 }
 if(m==3.||m==11.||m==14.){
 let fault=abs(local.x+.44*local.y+.023*sin(29.*local.y)+.006*sin(66.*local.y+4.*b.a)+.018*a.a);
 tint*=1.-.53*exp(-fault*650.)*(1.-smoothstep(.18,.46,abs(local.y)))*step(.83,code);
 }
 if(m==4.){
 let grout=abs(fract(xy/.15)-.5);
 tint*=1.-.34*smoothstep(.465,.497,max(grout.x,grout.y))*a.a;
 }
 if(m==5.||m==15.){
 let chip=smoothstep(.91,1.07,a.a*.56+b.a*.63);
 tint*=1.-chip*vec3f(.13,.34,.58);
 }
 return tint;
}`)
