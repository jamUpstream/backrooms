import * as T from 'three/webgpu'
import { View } from '../src/render/view'
import { inspectSurface } from '../src/render/shade'
import { meshRoom } from '../src/render/geometry'
import { room } from '../src/gen/room'
import { type Level, M } from '../src/gen/types'
import { names } from '../src/gen/routes'
const v = new View()
await v.init()
v.renderer.setSize(2000, 180)
const ctx = new OffscreenCanvas(2000, 180).getContext('2d')!
const camera = new T.OrthographicCamera(-10, 10, 0.9, -0.9, 0.05, 9)
inspectSurface.value = 1
const results = []
for (let i = 0; i < 11; i++)
  for (const horizontal of [true, false]) {
    const l = i as Level
    v.setLevel(l, 2417)
    const r = room(2417, 0, 0, l),
      floor = r.boxes[0]
    const wall = r.boxes.find((b) => b.h > 1.9 && !b.detail) ?? { color: 0xcabf87, m: M.Concrete }
    const { color, m } = horizontal ? floor : wall
    r.solids = []
    r.cuts = []
    r.lamps = []
    r.boxes = [
      {
        x: 10,
        y: horizontal ? 0 : 1.6,
        z: 0,
        w: 20,
        h: horizontal ? 0 : 1.8,
        d: horizontal ? 1.8 : 0.1,
        a: 0,
        m,
        color,
      },
    ]
    const remove = v.add(meshRoom(r, [r]))
    camera.position.set(10, horizontal ? 4 : 1.6, horizontal ? 0 : 4)
    camera.rotation.set(horizontal ? -Math.PI / 2 : 0, 0, 0)
    v.renderer.render(v.scene, camera)
    ctx.drawImage(v.renderer.domElement, 0, 0)
    const raw = ctx.getImageData(0, 0, 2000, 180).data
    const patches = []
    for (let x = 0; x + 120 <= 2000; x += 60) {
      const p = []
      for (let j = 0; j < 180; j += 2)
        for (let k = 0; k < 120; k += 2) {
          const o = (j * 2000 + x + k) * 4
          p.push(0.2126 * raw[o] + 0.7152 * raw[o + 1] + 0.0722 * raw[o + 2])
        }
      const avg = p.reduce((a, b) => a + b, 0) / p.length
      const norm = Math.sqrt(p.reduce((a, b) => a + (b - avg) ** 2, 0))
      patches.push({ p, avg, norm })
    }
    let minRMS = Infinity,
      maxCorrelation = -1,
      duplicates = 0
    for (let a = 0; a < patches.length; a++)
      for (let b = a + 2; b < patches.length; b++) {
        const A = patches[a],
          B = patches[b]
        let square = 0,
          product = 0
        for (let j = 0; j < A.p.length; j++) {
          square += (A.p[j] - B.p[j]) ** 2
          product += (A.p[j] - A.avg) * (B.p[j] - B.avg)
        }
        const rms = Math.sqrt(square / A.p.length),
          corr = product / (A.norm * B.norm || 1)
        if (rms < 2 || corr > 0.98) duplicates++
        minRMS = Math.min(minRMS, rms)
        maxCorrelation = Math.max(maxCorrelation, corr)
      }
    results.push({
      name: names[l],
      plane: horizontal ? 'floor' : 'wall',
      material: M[m],
      minRMS,
      maxCorrelation,
      duplicates,
    })
    remove()
  }
Object.assign(window, { results })
