import { View } from '../src/render/view'
import { Player } from '../src/player/player'
import { World } from '../src/render/world'
import { Sound } from '../src/audio/sound'
import { SIZE, type Level } from '../src/gen/types'
import { poolDepth } from '../src/gen/pool'
import { leaveWake } from '../src/render/shade'
import { opening, eye } from '../src/player/travel'
import { names, nearest, type Link } from '../src/gen/routes'

const view = new View()
await view.init()
const params = new URLSearchParams(location.search)
const seconds = Number(params.get('seconds') || 600)
const level = Number(params.get('level') || 0) as Level
if (!names[level]) throw Error('Invalid benchmark level')
const world = new World(view, 2417, level)
view.setLevel(level, world.seed)
const second = new World(view, world.seed, level)
second.layer.visible = false
let pending: Link | undefined
function portals() {
  const link = nearest(world.seed, p.x, p.z, level, 22)
  if (link?.x !== pending?.x || link?.z !== pending?.z) {
    second.reset(world.seed, link?.to ?? level, link?.storey ?? 0)
    second.layer.visible = false
    view.closePortal()
    pending = link
  }
  if (!link) return
  second.update(p.x, p.z)
  if (
    !second.ready ||
    link.kind === 'lift' ||
    (link.kind === 'wall' && Math.hypot(p.x - link.x, p.z - link.z) >= 0.94)
  )
    return
  const o = opening(link)
  second.layer.visible = true
  second.layer.position.y = link.offset
  view.portal(link.to, link.x, o.y, link.z, o.axis, o.w, o.h, link.offset, link.storey)
}
const p = new Player()
p.z -= Number(params.get('start') || 0)
const initialZ = p.z
// Track callback gaps separately from CPU time spent submitting the preceding frame.
let previousSubmitMs = 0
if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
  new PerformanceObserver((list) => {
    if (!start) return
    for (const t of list.getEntries())
      console.log(
        'Main-thread task',
        Math.round(t.startTime - start),
        'ms from start, took',
        Math.round(t.duration),
        'ms',
      )
  }).observe({ type: 'longtask' })
}
const button = document.querySelector('button')!
let sound: Sound | undefined
button.onclick = () => {
  sound = new Sound()
  sound.play()
  sound.reset(world.seed, world.level)
  sound.volume(0.32)
  button.remove()
  p.keys.add('KeyW')
  p.yaw = 0
}
let start = 0,
  last = 0,
  frame = 0,
  previous = 0,
  total = 0,
  peak = 0,
  late = 0,
  miss = 0
const times: number[] = []
const heap = performance as Performance & { memory?: { usedJSHeapSize: number } }
const mb = (bytes: number) => Math.round(bytes / 1048576)
view.renderer.setAnimationLoop((now) => {
  if (now - last < 8) return
  const begin = performance.now()
  world.update(p.x, p.z)
  if (world.error) throw Error(world.error)
  if (!world.ready) return
  button.disabled = false
  if (sound) {
    if (!start) {
      start = now
      last = now
      previous = now
    }
    const dt = (now - last) * 0.001
    last = now
    const step = p.update(
      Math.min(0.06, dt),
      world.solids,
      world.loaded,
      true,
      false,
      level === 9,
      level === 1 ? poolDepth(world.seed, p.x, p.z) : 0,
    )
    if (step && p.wakeStrength > 0.01) leaveWake(p.x, p.z, now * 0.001, p.wakeStrength, p.yaw)
    sound.update(dt, p, world.lamps, step, now * 0.001, world.solids)
    portals()
    total++
    frame++
    peak = Math.max(peak, Math.round(dt * 1000))
    if (dt > 0.05)
      console.log(
        'Long frame',
        Math.round(dt * 1000),
        'ms at',
        (10.95 - p.z).toFixed(2),
        'm. Prior submission',
        previousSubmitMs.toFixed(2),
        'ms. Standby tiles',
        second.tiles.size,
      )
    late += Number(dt > 0.05)
    times.push(dt * 1000)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const x = Math.floor(p.x / SIZE) + i,
          z = Math.floor(p.z / SIZE) + j
        const dx = Math.max(0, Math.abs(p.x - SIZE * x - SIZE / 2) - SIZE / 2)
        const dz = Math.max(0, Math.abs(p.z - SIZE * z - SIZE / 2) - SIZE / 2)
        if (Math.hypot(dx, dz) < 27 && !world.tiles.has(x + ',' + z)) miss++
      }
    const finished = now - start >= seconds * 1000
    if (now - previous >= 10000 || finished) {
      const memory = view.renderer.info.memory
      times.sort((a, b) => a - b)
      const sample = {
        level: names[level],
        seconds: Math.round((now - start) / 1000),
        meters: +(initialZ - p.z).toFixed(1),
        fps: +((1000 * frame) / (now - previous)).toFixed(1),
        average: +((1000 * total) / (now - start)).toFixed(1),
        p99ms: +times[Math.floor(times.length * 0.99)].toFixed(1),
        peakMs: peak,
        over50ms: late,
        missing: miss,
        chunks: world.tiles.size,
        standby: second.tiles.size,
        meshes: view.mains.size,
        geometries: memory.geometries,
        gpuMiB: mb(memory.total),
        heapMiB: heap.memory && mb(heap.memory.usedJSHeapSize),
      }
      console.log(JSON.stringify(sample))
      times.length = 0
      frame = 0
      previous = now
      if (finished) {
        document.body.dataset.result = JSON.stringify(sample)
        void view.renderer.setAnimationLoop(null)
      }
    }
  }
  const pose = eye(p, world.seed, level)
  view.camera.position.set(pose.x, pose.y, pose.z)
  view.camera.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ')
  view.draw(now * 0.001)
  previousSubmitMs = performance.now() - begin
})
