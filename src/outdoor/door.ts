import { webgl } from '../render/compat'
import { prefs } from '../ui/accessibility'
import * as T from 'three/webgpu'
import {
  positionLocal,
  positionWorld,
  cameraPosition,
  normalWorld,
  uniform,
  wgslFn,
} from 'three/tsl'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../gen/types'
import type { DoorSite } from '../gen/exit'
const veneer =
  wgslFn(`fn grain(p:vec3f,n:vec3f,dye:vec3f,amount:f32,lit:f32,metal:f32,eye:vec3f)->vec3f{
 let u=p.x+.004*sin(8.*p.y+13.*p.x)+.008*sin(p.y*3.+p.x*49.);
 let grain=.9+.06*sin(252.*u+1.23*sin(81.*u))+.041*sin(u*785.);
 let dust=fract(sin(dot(floor(p.xy*530.),vec2f(14.719,73.87)))*467.22);
 let v=grain*(.94+.12*dust)*clamp(.76+.15*n.x+.47*n.y+.12*n.z,.18,1.32);
 let shine=pow(max(0.,dot(n,normalize(normalize(eye)+vec3f(-.32,.71,.56)))),16.);
 let fleck=.96+.045*dust;
 return metal*vec3f(.96,.72,.42)*(.82*shine+.069*dust)+dye*fleck*(v+.41*lit)+vec3f(.46,.234,.076)*amount*(.21+.67*max(0.,-n.z));
}`)
export class ExitDoor extends T.Group {
  private leaf = new T.Group()
  private leak: T.MeshBasicMaterial
  private open = uniform(0)
  private torch = uniform(0)
  constructor(site: DoorSite, seed: number) {
    super()
    this.position.set(site.x, 0, site.z)
    const rng = random(seed ^ 98)
    const wood = (hex: number, metal = 0) => {
      const m = new T.MeshBasicNodeMaterial()
      m.colorNode = veneer({
        p: positionLocal,
        n: normalWorld,
        dye: uniform(new T.Color(hex).multiplyScalar(0.47 + 0.13 * rng())),
        amount: this.open,
        lit: this.torch,
        metal: uniform(metal),
        eye: cameraPosition.sub(positionWorld),
      }) as T.Node<'vec3'>
      if (webgl) m.colorNode = uniform(new T.Color(hex)).mul(this.torch.add(0.28).add(this.open))
      return m
    }
    const jamb = wood(0x7a4931),
      panel = wood(0x986346),
      recess = wood(0x714328),
      brass = wood(0xd2ad67, 1),
      tarnish = wood(0x845520, 0.5),
      dark = wood(0x251b15)
    const leak = (this.leak = new T.MeshBasicMaterial({ color: new T.Color(4.4, 2.4, 0.8) }))
    const slab = (
      parent: T.Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      m: T.Material,
    ) => {
      const obj = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.004), m)
      obj.position.set(x, y, z)
      parent.add(obj)
    }
    this.add(this.leaf)
    this.leaf.position.set(-0.532, 0, 0.051)
    for (const side of [-1, 1]) {
      slab(this, side * 0.585, 1.084, 0.034, 0.103, 2.168, 0.135, jamb)
      slab(this, side * 0.614, 1.086, 0.111, 0.041, 2.172, 0.033, panel)
      slab(this, side * 0.553, 1.057, 0.111, 0.023, 2.114, 0.021, recess)
      for (const y of [0.24, 1.08, 1.88])
        if (side < 0) slab(this, -0.53, y, 0.096, 0.025, 0.127, 0.03, brass)
    }
    slab(this, 0, 2.146, 0.042, 1.272, 0.096, 0.15, jamb)
    slab(this, 0, 2.183, 0.123, 1.273, 0.027, 0.026, panel)
    slab(this, 0, 0.008, 0.053, 1.071, 0.015, 0.076, leak)
    slab(this, 0.531, 1.054, 0.019, 0.004, 2.078, 0.004, leak)
    slab(this.leaf, 0.531, 1.055, 0, 1.061, 2.078, 0.068, panel)
    for (const x of [0.056, 0.53, 1.006])
      slab(this.leaf, x, 1.055, 0.038, 0.098, 2.069, 0.012, jamb)
    for (const y of [0.18, 1.04, 1.96]) slab(this.leaf, 0.53, y, 0.041, 0.858, 0.124, 0.017, jamb)
    for (const y of [0.237, 1.011, 1.86]) {
      const pin = new T.Mesh(new T.CylinderGeometry(0.017, 0.017, 0.167, 18), tarnish)
      pin.position.set(0.006, y, 0.057)
      this.leaf.add(pin)
      slab(this.leaf, 0.044, y, 0.05, 0.062, 0.135, 0.012, brass)
    }
    slab(this.leaf, 0.53, 0.085, 0.051, 0.967, 0.111, 0.011, tarnish)
    for (const x of [0.079, 0.24, 0.53, 0.82, 0.98])
      slab(this.leaf, x, 0.084, 0.061, 0.011, 0.012, 0.009, brass)
    for (const x of [0.299, 0.76])
      for (const [y, h] of [
        [0.597, 0.687],
        [1.497, 0.754],
      ]) {
        slab(this.leaf, x, y, 0.037, 0.418, h, 0.009, recess)
        slab(this.leaf, x, y, 0.045, 0.389, h - 0.034, 0.011, panel)
        slab(this.leaf, x, y, 0.052, 0.342, h - 0.08, 0.009, recess)
        slab(this.leaf, x, y, 0.061, 0.297, h - 0.137, 0.017, panel)
      }
    slab(this.leaf, 0.965, 0.969, 0.067, 0.087, 0.214, 0.02, tarnish)
    for (const [z, r, depth] of [
      [0.086, 0.047, 0.024],
      [0.105, 0.018, 0.084],
      [0.131, 0.027, 0.016],
    ]) {
      const knob = new T.Mesh(new T.CylinderGeometry(r, r, depth, 24).rotateX(Math.PI / 2), brass)
      knob.position.set(0.965, 1, z)
      this.leaf.add(knob)
    }
    const grip = new T.Mesh(new T.SphereGeometry(0.047, 28, 18), brass)
    grip.position.set(0.965, 1, 0.17)
    this.leaf.add(grip)
    slab(this.leaf, 0.965, 0.91, 0.079, 0.012, 0.034, 0.008, dark)
    for (const y of [0.879, 1.057]) slab(this.leaf, 0.965, y, 0.079, 0.01, 0.01, 0.009, brass)
  }
  set(open: number, torch: boolean, filmTime?: number) {
    const gain =
      filmTime === undefined || prefs.steady
        ? 1
        : 0.68 + 0.32 * Math.sin(Math.floor(filmTime * 11) * 13.8)
    this.leak.color.setRGB(4.4 * gain, 2.4 * gain, 0.8 * gain)
    this.leaf.rotation.y = -open * 1.68
    this.open.value = open
    this.torch.value = +torch
  }
  dispose() {
    this.removeFromParent()
    const materials = new Set<T.Material>()
    this.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose()
        materials.add(m.material)
      }
    })
    materials.forEach((m) => m.dispose())
  }
}
