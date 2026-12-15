import type { Scenery } from './bake'
import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { DoorSite } from '../gen/exit'
import { random } from '../gen/types'
import type { Glimpse } from '../sequences/glimpse'
import { DuskLight } from './materials'
import { treeLine, meadow } from './field'

export class Dusk extends T.Group {
  private maps: T.Texture[] = []
  private light: DuskLight
  constructor(seed: number, site: DoorSite, data: Scenery) {
    super()
    this.position.set(site.x, 0, site.z)
    const rng = random(seed ^ 9578),
      light = (this.light = new DuskLight(data.noise))
    this.maps.push(light.map)
    const sky = new T.Mesh(new T.SphereGeometry(124, 48, 32), light.sky())
    sky.renderOrder = 9
    const ground = new T.Mesh(
      new T.PlaneGeometry(195, 108).rotateX(-Math.PI / 2),
      light.ground(site.x, site.z),
    )
    ground.position.set(0, -0.003, -53.99)
    this.add(sky, ground, meadow(data, light))
    for (let i = 0; i < 3; i++) {
      const { mesh, map } = treeLine(data, i, light)
      this.add(mesh)
      this.maps.push(map)
    }
    const parts: T.BufferGeometry[] = []
    function timber(x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
      parts.push(new T.BoxGeometry(w, h, d).rotateZ(a).translate(x, y, z))
    }
    function cable(points: T.Vector3[], r: number) {
      parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 22, r, 5))
    }
    // Low post-and-wire fence with a pedestrian opening at the path.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        const x = sign * (2.42 + i * 2.75)
        const z = -9.8 + (rng() - 0.5) * 0.11
        timber(x, 0.52, z, 0.117, 1.12 + rng() * 0.14, 0.136, (rng() - 0.5) * 0.085)
        for (const y of [0.29, 0.62, 0.96]) {
          timber(x, y, z, 0.15, 0.032, 0.155)
          cable(
            [
              new T.Vector3(x, y, z),
              new T.Vector3(x + sign * 1.375, y - 0.035, -9.8),
              new T.Vector3(x + sign * 2.75, y, -9.8),
            ],
            0.008,
          )
        }
      }
    }
    for (let i = -4; i <= 4; i++) {
      const x = -7.75 + i * 18,
        z = -17.3
      parts.push(new T.CylinderGeometry(0.088, 0.179, 8.35, 14).translate(x, 4.15, z))
      timber(x, 7.84, z, 0.19, 0.138, 2.19)
      timber(x, 7.25, z, 0.105, 1.34, 0.08, 0.37)
      for (const offset of [-0.89, 0, 0.89]) {
        const y = offset ? 8.11 : 8.56
        timber(x, y - 0.155, z + offset, 0.065, 0.3, 0.065)
        for (let j = 0; j < 3; j++)
          parts.push(
            new T.CylinderGeometry(0.082, 0.087, 0.038, 10).translate(x, y - j * 0.055, z + offset),
          )
        cable(
          [
            new T.Vector3(x, y, z + offset),
            new T.Vector3(x + 4.5, y - 0.71, z + offset),
            new T.Vector3(x + 9, y - 0.95, z + offset),
            new T.Vector3(x + 13.5, y - 0.71, z + offset),
            new T.Vector3(x + 18, y, z + offset),
          ],
          0.014,
        )
      }
    }
    const g = mergeGeometries(parts)
    this.add(new T.Mesh(g, light.paint(0x644637)))
    for (const p of parts) p.dispose()
  }
  set(t: number, frame: ReturnType<Glimpse['sample']>) {
    this.light.time.value = t
    this.light.gain.value = frame.exposure
    this.light.dim.value = frame.sun
  }
  dispose() {
    this.removeFromParent()
    this.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose()
        m.material.dispose()
      }
    })
    this.maps.forEach((m) => m.dispose())
    this.clear()
  }
}
