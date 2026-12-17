import { TimberDoor } from '../player/doors'
import { landingDoor } from '../gen/elevator'
import { passageAt } from '../gen/routes'
import { Waters } from '../water/volumes'
import { Physics, type Impact } from '../physics/scene'
import { PropBatch } from './loose'
import type { Point } from '../player/player'
import { hallAt } from '../gen/halls/layout'
import type { Patch } from '../audio/foley'
import type { Overhang } from '../ai/headroom'
import { Group } from 'three/webgpu'
import type { Level, Rect, Lamp, Cut, Box } from '../gen/types'
import { SIZE } from '../gen/types'
import type { View } from './view'
import type { Batch } from './geometry'
interface Data {
  leak?: import('../water/leak').LeakSite
  epoch: number
  x: number
  z: number
  scene?: string
  phone?: { x: number; z: number }
  supply?: import('../player/supplies').Supply
  marker?: import('../player/supplies').Supply
  boards: Box[]
  surfaces: Patch[]
  overhead: Overhang[]
  cuts: Cut[]
  h: number
  solids: Rect[]
  lamps: Lamp[]
  batch: Batch
  leaves: Box[]
}
interface Tile extends Omit<Data, 'batch' | 'epoch' | 'leaves'> {
  doors: TimberDoor[]
  moving: PropBatch
  remove: () => void
}
const key = (x: number, z: number) => x + ',' + z
function distance(px: number, pz: number, x: number, z: number) {
  return Math.hypot(
    Math.max(0, Math.abs(px - (x + 0.5) * SIZE) - SIZE / 2),
    Math.max(0, Math.abs(pz - (z + 0.5) * SIZE) - SIZE / 2),
  )
}
import { address, Deltas } from '../save/deltas'
export class World {
  changes = new Deltas()
  private chunk(x: number, z: number) {
    return address(this.level, this.storey, x, z)
  }
  readonly layer = new Group()
  tiles = new Map<string, Tile>()
  private queue: Data[] = []
  private pending = new Set<string>()

  get water() {
    return this.physics.water!
  }
  setSwimming(y: number | undefined, splash: (x: number, z: number, n: number) => void) {
    this.physics.swimmerY = y
    this.physics.splash = splash
  }
  private physics: Physics
  private shadowsDirty = false
  simulate(dt: number, from: Point, to: Point, impact?: Impact) {
    this.physics.step(dt, from, to, impact)
    for (const { x, z, moving, phone } of this.tiles.values()) {
      moving.props.forEach(({ body: b, dirty, spec, soak }, i) => {
        if (dirty)
          this.changes.put(this.chunk(x, z), spec.kind + i, [
            ...b.position.toArray(),
            ...b.quaternion.toArray(),
            ...(soak ? [soak] : []),
          ])
      })
      if (moving.props.some((p) => p.dirty) && moving.sync(phone)) this.shadowsDirty = true
    }
    if (!this.shadowsDirty) return
    const props = Array.from(this.tiles.values()).flatMap((t) => t.moving.props)
    for (const { moving } of this.tiles.values()) moving.shade(props)
    for (const p of props) p.dirty = false
    this.shadowsDirty = false
  }

  private free: Worker[] = []
  private lastX = Infinity
  private lastZ = Infinity
  doors: TimberDoor[] = []
  solids: Rect[] = []
  lamps: Lamp[] = []
  storey = 0
  progress = 0
  ready = false
  coverage = 0
  span = 0
  private epoch = 0
  error = ''
  constructor(
    private view: View,
    public seed: number,
    public level: Level,
  ) {
    this.physics = new Physics(seed, level, 0, new Waters(seed, level, 0))
    this.layer.userData.level = level
    view.scene.add(this.layer)
    for (let i = 0; i < Math.min(3, Math.max(1, navigator.hardwareConcurrency - 2)); i++) {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })

      this.free.push(worker)
      worker.onmessage = ({ data }: MessageEvent<Data>) => {
        if (data.epoch === this.epoch) this.queue.push(data)
        this.free.push(worker)
        this.lastX = Infinity
      }
      worker.onerror = (e) => {
        this.error = e.message || 'Chunk generation failed.'
      }
    }
  }
  loaded = (x: number, z: number) => World.contains(this.tiles, x, z)
  static contains(tiles: { has: (id: string) => boolean }, x: number, z: number) {
    // Include the adjacent cell's wall before the camera can get near a seam.
    for (const a of [-0.45, 0.45])
      for (const b of [-0.45, 0.45]) {
        if (!tiles.has(key(Math.floor((x + a) / SIZE), Math.floor((z + b) / SIZE)))) return false
      }
    return true
  }
  update(px: number, pz: number) {
    const data = this.queue.shift()
    if (data) {
      const { x, z, batch, solids, lamps, cuts, overhead, surfaces, h } = data
      this.pending.delete(key(x, z))
      if (distance(px, pz, x, z) < (hallAt(this.seed, x, z) ? 66 : 39)) {
        const link = passageAt(this.seed, x, z, this.level, this.storey)
        if (link?.kind === 'lift') solids.push(landingDoor(link))
        // Worker structured cloning preserves the identity of a solid leaf.
        // False doors have no original collision slab of their own.
        for (const leaf of data.leaves) if (!solids.includes(leaf)) solids.push(leaf)
        const moving = new PropBatch(
          x,
          z,
          this.physics.mount(x, z, solids, batch.loose, cuts),
          batch.contacts,
        )
        const remove = this.view.add(batch, this.layer, moving)
        const doors = data.leaves.map(
          (leaf) =>
            new TimberDoor(leaf, this.seed, this.changes, this.chunk(x, z), (p, angle) => {
              this.view.swing(p.x, p.z, angle, this.layer)
              this.physics.poseDoor(leaf)
            }),
        )
        this.tiles.set(key(x, z), {
          doors,
          x,
          z,
          solids: solids.filter((b) => !b.supportOnly),
          overhead,
          surfaces,
          scene: data.scene,
          leak: data.leak,
          phone: data.phone,
          supply: data.supply,
          marker: data.marker,
          boards: data.boards,
          lamps,
          cuts,
          h,
          moving,
          remove,
        })
        this.changes.replay(
          this.chunk(x, z),
          solids,
          h,
          (id, v) => {
            const prop = moving.props.find((p, i) => p.spec.kind + i === id)
            if (!prop || v[1] <= this.water.sample(v[0], v[2], v[1]).floor) return
            prop.soak = v[7] ?? 0
            const b = prop.body
            b.position.set(v[0], v[1], v[2])
            b.quaternion.set(v[3], v[4], v[5], v[6])
            b.updateAABB()
          },
          (x, z, a) => this.view.swing(x, z, a),
        )
        if (moving.props.length) {
          moving.sync(data.phone)
          moving.shade(moving.props)
          for (const p of moving.props) p.dirty = false
        }
      }
    }
    if (!data && Math.abs(this.lastX - px) + Math.abs(this.lastZ - pz) < 0.24) return
    this.lastX = px
    this.lastZ = pz
    this.doors.length = 0
    this.solids.length = 0
    this.lamps.length = 0
    for (const [id, tile] of this.tiles) {
      const dist = distance(px, pz, tile.x, tile.z)
      if (
        dist > (dist > 39 && hallAt(this.seed, tile.x, tile.z) ? 66 : 39) &&
        !tile.moving.props.some(({ body: { position: p } }) => Math.hypot(px - p.x, pz - p.z) < 30)
      ) {
        if (tile.moving.props.length) this.shadowsDirty = true
        this.physics.unload(tile.x, tile.z)
        tile.remove()
        this.tiles.delete(id)
        continue
      }
      if (dist < 9) {
        this.doors.push(...tile.doors)
        this.lamps.push(...tile.lamps)
      }
      if (dist < 2) this.solids.push(...tile.solids)
    }
    if (this.level === this.view.level && this.storey === this.view.storey)
      this.view.nearby(px, pz, this.lamps, this.solids)
    const cx = Math.floor(px / SIZE),
      cz = Math.floor(pz / SIZE),
      jobs = []
    let close = true,
      needed = 0,
      present = 0
    const hall = hallAt(this.seed, cx, cz)
    this.span = hall ? Math.hypot(hall.w, hall.d) * SIZE : 0
    this.coverage = hall ? 59 : 27
    const radius = hall ? 6 : 3
    for (let z = cz - radius; z <= cz + radius; z++)
      for (let x = cx - radius; x <= cx + radius; x++) {
        const d = distance(px, pz, x, z)
        const far = hall && hallAt(this.seed, x, z)
        if (far && d >= 27 && !this.tiles.has(key(x, z))) this.coverage = Math.min(this.coverage, d)
        if (d < 27) {
          needed++
          if (this.tiles.has(key(x, z))) present++
        }
        if (d > (far ? 64 : 33) || this.tiles.has(key(x, z))) continue
        if (d < 27) {
          close = false
          this.coverage = Math.min(this.coverage, d)
        }
        if (!this.pending.has(key(x, z))) jobs.push({ x, z, d })
      }
    this.progress = present / Math.max(1, needed)
    if (close) this.ready = true
    jobs.sort((a, b) => a.d - b.d)
    for (const { x, z } of jobs) {
      const worker = this.free.pop()
      if (!worker) break
      this.pending.add(key(x, z))
      worker.postMessage({
        epoch: this.epoch,
        x,
        z,
        seed: this.seed,
        level: this.level,
        storey: this.storey,
      })
    }
  }
  reset(seed: number, level: Level, storey = 0) {
    this.shadowsDirty = false
    this.physics = new Physics(seed, level, storey, new Waters(seed, level, storey))
    this.storey = storey
    this.layer.userData.storey = storey
    this.seed = seed
    this.layer.userData.level = level
    this.level = level
    this.epoch++
    this.queue.length = 0
    this.pending.clear()
    this.lastX = Infinity
    this.progress = 0
    this.ready = false
    this.coverage = 0
    this.error = ''
    for (const t of this.tiles.values()) t.remove()
    this.tiles.clear()
    this.doors.length = 0
    this.solids.length = 0
    this.lamps.length = 0
    this.layer.position.y = 0
  }
}
