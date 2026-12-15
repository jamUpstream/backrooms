import { officePlan, plans } from '../src/gen/office'
import { passageAt } from '../src/gen/routes'
import { objects } from '../src/gen/misplaced'
import { View, lens } from '../src/render/view'
import { World } from '../src/render/world'
import { torch } from '../src/render/shade'
import { random, type Level } from '../src/gen/types'
import { resolve } from '../src/player/player'
import { poolDepth } from '../src/gen/pool'
import { terrain } from '../src/gen/routes'
import { room } from '../src/gen/room'
const v = new View()
await v.init()
const world = new World(v, 2417, 0)
const seed = 2417
const frame = () => new Promise<void>((ok) => requestAnimationFrame(() => ok()))
const poses = (level: Level, randomCount: number) => {
  const r = room(seed, 0, 0, level),
    rng = random(9287 + level)
  const near = [r, room(seed, 1, 0, level), room(seed, 0, 1, level)]
  const clear = (x: number, z: number) =>
    near.every((c) => !c.solids.some((b) => resolve({ x, z }, b, 0.32)))
  const points: number[][] = []
  for (let i = 0; i < 550; i++) {
    const x = 0.57 + rng() * 10.86,
      z = 0.57 + rng() * 10.86
    if (clear(x, z)) points.push([x, z, rng() * 6.28, rng() * 0.86 - 0.48])
  }
  if (randomCount) return points.slice(0, randomCount)
  const nearest = (x: number, z: number, yaw: number, pitch: number) => {
    const d = ([a, b]: number[]) => Math.hypot(a - x, b - z)
    const p = [...points].sort((a, b) => d(a) - d(b))[0]
    return [p[0], p[1], yaw, pitch]
  }
  const lamp = r.lamps.find((l) => l.power && l.x > 4 && l.x < 8) ??
    r.lamps.find((l) => l.power) ?? { x: 6, z: 4 }
  return [
    [6, 3.4, 0, 0],
    [6, 10.95, -0.2, -0.08],
    nearest(0.83, 0.86, 0.79, -0.21),
    nearest(lamp.x, lamp.z + 1, 0, 0.96),
    nearest(1.66, 0.65, 0, -0.18),
    [6, 8.6, 0.51, 1.25],
    [6, 6, 0.18, -1.27],
  ]
}
async function shots(level: Level, n: number) {
  world.reset(seed, level)
  v.setLevel(level)
  const list = poses(level, n)
  const images: string[] = []
  const sheet = document.createElement('canvas')
  sheet.width = 176 * list.length
  sheet.height = 99
  const ctx = sheet.getContext('2d')!
  for (const [x, z, yaw, pitch] of list) {
    v.camera.position.set(
      x,
      1.7 + terrain(seed, level, x, z) - (level === 1 ? poolDepth(seed, x, z) : 0),
      z,
    )
    v.camera.rotation.set(pitch, yaw, 0, 'YXZ')
    torch.value.set(0, 0, 0)
    if (level === 9) v.camera.getWorldDirection(torch.value)
    do {
      await frame()
      world.update(x, z)
      if (world.error) throw Error(world.error)
    } while (!world.ready || world.coverage < 26)
    for (let i = 0; i < 3; i++) {
      await frame()
      v.draw(13.61 + i / 60)
    }
    ctx.drawImage(v.renderer.domElement, 176 * images.length, 0, 176, 99)
    images.push(v.renderer.domElement.toDataURL('image/jpeg', 0.95))
  }
  return { images, list, sheet: sheet.toDataURL('image/jpeg', 0.95) }
}
Object.assign(window, { shots })

async function wings(office = false) {
  world.reset(seed, office ? 7 : 0)
  v.setLevel(office ? 7 : 0)
  const arcade = room(seed, -1, 0).boxes.find((b) => b.arch && b.d === 1.5)!
  const manila = room(seed, 0, 1).solids.find((b) => b.w === 2.37)!
  const points: [string, number, number, number, number][] = [
    ['entry', 6, 10.95, 0, -0.07],
    ['arcade', -6, 11, arcade.x < -6 ? 0.78 : -0.78, -0.015],
    ['atrium', 18, 10.6, -0.16, 0.45],
    ['colonnade', 6, -12.83, -0.23, 0.125],
    ['manila', 6, 23, manila.x < 6 ? 0.49 : -0.49, -0.17],
    ['shafts', 6, -24.93, 0.28, -0.43],
    ['showroom', -6, -1.33, 0.08, -0.047],
    ['shutters', 18, -1.54, 0.51, -0.025],
    ['blackout', 6, -37.15, 0, -0.09],
    ['lintel', 6, 2.9, 0, 0.36],
    [
      'arc',
      arcade.x + (arcade.x < -6 ? 1.35 : -1.35),
      arcade.z,
      arcade.x < -6 ? Math.PI / 2 : -Math.PI / 2,
      0.31,
    ],
    ['ungraded', 6, 10.95, 0, -0.07],
  ]
  if (office) {
    points.length = 0
    const shots = new Map<string, [string, number, number, number, number]>()
    shots.set('ball', ['ball', 6, 10.95, 0.14, -0.325])
    for (let i = 0; i < 2300 && shots.size < plans.length + objects.length; i++) {
      const cx = (i % 47) - 23,
        cz = Math.floor(i / 47) - 23
      if (passageAt(seed, cx, cz, 7)) continue
      const name = officePlan(seed, cx, cz)
      const r = room(seed, cx, cz, 7)
      if (!shots.has(name)) {
        const turned = r.solids.some((b) => b.a === Math.PI / 2)
        const angle =
          name === 'boardroom'
            ? Math.sign(turned ? cz * 12 + 6 - r.lamps[0].z : r.lamps[0].x - cx * 12 - 6) * -0.38
            : 0.09
        shots.set(
          name,
          turned
            ? [name, cx * 12 + 10.95, cz * 12 + 6, Math.PI / 2 + angle, -0.17]
            : [name, cx * 12 + 6, cz * 12 + 10.95, angle, -0.17],
        )
      }
      if (r.oddity && !shots.has(r.oddity)) {
        const obj = r.solids.at(-1)!
        const pos = { x: obj.x, z: obj.z + 2.08 }
        if (obj.z - cz * 12 < 9 && !r.solids.some((s) => resolve({ ...pos }, s, 0.43)))
          shots.set(r.oddity, [
            r.oddity,
            pos.x,
            pos.z,
            0.035,
            r.oddity === 'clock' || r.oddity === 'birdhouse' ? -0.29 : -0.54,
          ])
      }
    }
    for (const name of [...plans, ...objects]) points.push(shots.get(name)!)
  }
  const sheet = document.createElement('canvas')
  sheet.width = office ? 1680 : 1260
  sheet.height = 944
  const ctx = sheet.getContext('2d')!
  const shots: Record<string, string> = {}
  let t = 5
  for (const [i, [name, x, z, yaw, pitch]] of points.entries()) {
    v.camera.position.set(x, 1.7, z)
    v.camera.rotation.set(pitch, yaw, 0, 'YXZ')
    v.mood = name === 'ungraded' ? 0 : 0.76
    do {
      await frame()
      world.update(x, z)
      if (world.error) throw Error(world.error)
    } while (!world.ready || world.coverage < 26.99)
    for (let j = 0; j < (office ? 10 : 19); j++) {
      await frame()
      v.draw((t += 1 / 60))
    }
    shots[name] = v.renderer.domElement.toDataURL('image/jpeg', 0.95)
    ctx.drawImage(
      v.renderer.domElement,
      (i % (office ? 4 : 3)) * 420,
      Math.floor(i / (office ? 4 : 3)) * 236,
      420,
      236,
    )
  }
  return { ...shots, overview: sheet.toDataURL('image/jpeg', 0.94) }
}
Object.assign(window, { wings })

// The same room with a long sight line and with a pillar just inside the
// focus cross. Freeze time and grain to measure the lens, not film noise.
async function focusStudy() {
  v.automatic = false
  v.focus = 0
  lens.value.y = 0
  const canvas = v.renderer.domElement
  const ctx = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d')!
  const results = []
  for (const [x, z] of [
    [6, 10.95],
    [3.69, 7.05],
  ]) {
    v.camera.position.set(x, 1.7, z)
    v.camera.rotation.set(0, 0, 0)
    do {
      await frame()
      world.update(x, z)
      if (world.error) throw Error(world.error)
    } while (!world.ready || world.coverage < 26)
    for (const strength of [0, 1]) {
      v.aperture = strength
      for (let i = 0; i < 8; i++) {
        await frame()
        v.draw(12)
      }
      ctx.drawImage(canvas, 0, 0)
      const w = canvas.width,
        h = canvas.height
      const pixels = ctx.getImageData(0, 0, w, h).data
      function contrast(from: number, to: number) {
        let energy = 0
        for (let y = Math.floor(h * 0.18); y < h * 0.81; y++)
          for (let u = Math.floor(w * from); u < w * to; u++) {
            const at = (y * w + u) * 4 + 1
            energy += (pixels[at] - pixels[at + 4]) ** 2 + (pixels[at] - pixels[at + w * 4]) ** 2
          }
        return energy
      }
      results.push({
        center: contrast(0.24, 0.51),
        right: contrast(0.65, 0.92),
        image: canvas.toDataURL('image/jpeg', 0.96),
      })
    }
  }
  return results
}
Object.assign(window, { focusStudy })
