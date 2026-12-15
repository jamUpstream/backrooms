import { uniform, wgslFn } from 'three/tsl'
export const retro = uniform(0)
// Quantize after the film curve, so quantization cannot add ambient light.
export const palette = wgslFn(`fn palette(c:vec3f,uv:vec2f,res:vec2f,mode:f32)->vec3f{
 let px=vec2u(uv*res)%4u;
 let bayer=array<f32,16>(0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
 let noise=(bayer[px.y*4u+px.x]-7.5)/16.;
 let levels=select(80.,45.,mode>1.5);
 let mapped=pow(max(c,vec3f(0.)),vec3f(.45455));
 return pow(max(vec3f(0.),floor(mapped*levels+.5+noise*.67)/levels),vec3f(2.2));
}`)
