import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export function workshop() {
  const pos: number[] = [],
    rgb: number[] = []
  function append(g: T.BufferGeometry, y: number, color: number, x = 0, z = 0) {
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      c = new T.Color(color)
    for (let j = 0; j < (g.index?.count ?? p.count); j++) {
      const i = g.index?.getX(j) ?? j
      pos.push(x + p.getX(i), y + p.getY(i), z + p.getZ(i))
      const rim = Math.max(0, 0.47 * n.getX(i) + 0.62 * n.getY(i) + 0.627 * n.getZ(i))
      const f = 0.63 + 0.35 * n.getY(i) + 0.19 * n.getX(i) + 0.12 * n.getZ(i) + 0.55 * rim ** 10
      rgb.push(c.r * f, c.g * f, c.b * f)
    }
    g.dispose()
  }
  const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) =>
    append(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.19), y, c, x, z)
  const band = (r: number, h: number, y: number, c: number) =>
    append(new T.CylinderGeometry(r, r, h, 64), y, c)

  const print = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) =>
    append(new T.BoxGeometry(w, h, d), y, c, x, z)
  const ring = (r: number, t: number, y: number, c: number, x = 0, z = 0) =>
    append(new T.TorusGeometry(r, t, 10, 48).rotateX(Math.PI / 2), y, c, x, z)
  const wire = (points: number[][], r: number, c: number, segments = 36) =>
    append(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))),
        segments,
        r,
        10,
      ),
      0,
      c,
    )
  return {
    box,
    append,
    band,
    print,
    ring,
    wire,
    finish: () => {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
      return g
    },
  }
}
