import {
  Body,
  Box,
  Material,
  Plane,
  SAPBroadphase,
  Vec3,
  World,
  type ContactEquation,
} from 'cannon-es'
import { SIZE, type Level, type Cut, type Rect } from '../gen/types'
import { basinRadius, basinSteps, stepCenter } from '../water/layout'
import { Waters, wetLevels } from '../water/volumes'
import { buoyancy } from '../water/buoyancy'
import { shelf, WATER_DEPTH } from '../gen/pool'
import type { Loose, LooseKind } from '../gen/loose'
import { RADIUS, type Point } from '../player/player'
import { propBody, type Prop } from './props'

const tick = 1 / 120
const key = (i: number, j: number) => i + ',' + j
type Cell = { walls: Rect[]; fixed?: Body[]; props: Prop[] }
export type Impact = (kind: LooseKind, force: number, at: Point) => void

export class Physics {
  private panels = new WeakMap<Rect, Body>()
  poseDoor(slab: Rect) {
    const body = this.panels.get(slab)
    if (!body) return
    body.position.x = slab.x
    body.position.z = slab.z
    body.quaternion.setFromEuler(0, slab.a, 0)
    body.aabbNeedsUpdate = true
    this.sim.broadphase.dirty = true
  }
  private sim = new World({ gravity: new Vec3(0, -9.81, 0), allowSleep: true })
  private cells = new Map<string, Cell>()
  private active = new Set<Cell>()
  private surface = new Material({ friction: 0.82, restitution: 0.84 })
  private carry = 0
  private onImpact?: Impact
  private carpet: boolean
  private floor: number
  constructor(
    private seed: number,
    private level: Level,
    private storey = 0,
    public water?: Waters,
  ) {
    this.carpet = [0, 2, 7, 8, 9].includes(level)
    this.floor = level === 1 ? -WATER_DEPTH : level === 10 ? 0.019 : level === 5 ? 0.012 : 0.002
    const plane = new Body({ shape: new Plane(), material: this.surface })
    plane.position.y = this.floor
    plane.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
    if (!water || !wetLevels.includes(level)) this.sim.addBody(plane)
    this.sim.broadphase = new SAPBroadphase(this.sim)
    this.sim.defaultContactMaterial.friction = 0.48
  }

  mount(i: number, j: number, walls: Rect[], loose: Loose[] = [], cuts: Cut[] = []) {
    const props = loose.map((spec) => {
      const p = propBody(spec, this.carpet)
      this.sim.addBody(p.body)
      p.body.addEventListener('collide', ({ contact }: { contact: ContactEquation }) => {
        const speed = Math.abs(contact.getImpactVelocityAlongNormal())
        if (speed > 0.66) this.impact(p, speed)
      })
      return p
    })
    const borders = cuts.filter((c) => !c.ceiling).map((c) => ({ ...c, a: 0, h: 0.3 }))
    const cell: Cell = { props, walls: borders.length ? [...walls, ...borders] : walls }
    this.cells.set(key(i, j), cell)
    return props
  }

  private impact(p: Prop, speed: number) {
    if (this.sim.time - p.lastImpact < 0.105) return
    this.onImpact?.(p.spec.kind, Math.min(1, speed / 4), p.body.position)
    p.lastImpact = this.sim.time
  }

  private release(cell: Cell) {
    if (cell.fixed) for (const b of cell.fixed) this.sim.removeBody(b)
    cell.fixed = undefined
    this.active.delete(cell)
  }

  unload(i: number, j: number) {
    const id = key(i, j),
      cell = this.cells.get(id)
    if (!cell) return
    this.release(cell)
    for (const p of cell.props) this.sim.removeBody(p.body)
    this.cells.delete(id)
  }

  // Solid walls are only needed around awake objects. Use the same rotated
  // footprints as player collision, with a solid lip around floor cutouts.
  private obstacles(i: number, j: number, cell: Cell) {
    if (cell.fixed) return
    const fixed: Body[] = (cell.fixed = [])
    this.active.add(cell)
    const box = (
      x: number,
      z: number,
      w: number,
      d: number,
      top: number,
      a: number,
      bottom = this.floor - 0.12,
    ) => {
      const h = top - bottom
      if (w <= 0 || d <= 0 || h <= 0) return
      const b = new Body({
        shape: new Box(new Vec3(w / 2, h / 2, d / 2)),
        material: this.surface,
        position: new Vec3(x, top - h / 2, z),
      })
      b.quaternion.setFromEuler(0, a, 0)
      this.sim.addBody(b)
      fixed.push(b)
      return b
    }
    for (const b of cell.walls) {
      const body = box(b.x, b.z, b.w, b.d, b.h ?? 3, b.a)
      if (body && 'timber' in b) this.panels.set(b, body)
    }
    if (this.water && wetLevels.includes(this.level)) {
      const x = i * 12 + 6,
        z = j * 12 + 6,
        w = this.water.at(x, z)
      if (!w) box(x, z, 12, 12, this.floor, 0)
      else {
        box(x, z, 12, 12, -w.depth, 0, -w.depth - 0.24)
        const deck = SIZE / 2 - basinRadius
        for (const s of [-1, 1]) {
          const offset = (basinRadius + deck / 2) * s
          box(x + offset, z, deck, SIZE, this.floor, 0, -w.depth)
          box(x, z + offset, basinRadius * 2, deck, this.floor, 0, -w.depth)
        }
        for (let n = 0; n < basinSteps.count; n++)
          box(
            x,
            z + stepCenter(n),
            basinSteps.width,
            basinSteps.run,
            (w.pool ? -WATER_DEPTH : 0) - basinSteps.rise * (n + 1),
            0,
            -w.depth,
          )
        if (w.tube) box(x, z, 2.72, 5.8, -w.depth + 2.37, 0, -w.depth + 2.12)
        if (!w.pool) box(x - 2.8, z - 1, 0.81, 1.68, -w.depth + 0.71, 0, -w.depth)
        return
      }
    }
    if (this.level === 1) {
      const b = shelf(this.seed, i, j, this.storey)
      if (b)
        for (let n = 0; n < 3; n++)
          box(
            i * SIZE + b.x,
            j * SIZE + b.z,
            b.w + 0.48 * n,
            b.d + 0.48 * n,
            0.018 - (n * 0.518) / 3,
            0,
          )
    }
  }

  private bump(p: Prop, x: number, z: number, vx: number, vz: number) {
    const { body: b, spec, tip } = p
    const ball = spec.kind === 'ball'
    const { lowerBound: min, upperBound: max } = b.aabb
    const dx = ball ? b.position.x - x : Math.max(min.x, Math.min(max.x, x)) - x
    const dz = ball ? b.position.z - z : Math.max(min.z, Math.min(max.z, z)) - z
    const d = Math.hypot(dx, dz)
    if (!d || d > RADIUS + (ball ? p.center : 0)) return
    const nx = dx / d,
      nz = dz / d
    const approach = vx * nx + vz * nz
    if (approach < 0.03) return
    const fresh = this.sim.time - p.lastBump > 0.25
    const speed = approach - (nx * b.velocity.x + nz * b.velocity.z)
    if (speed < 0.01) return
    b.wakeUp()
    p.lastBump = this.sim.time
    const force = Math.min(
      7,
      speed * (ball ? 1.65 : spec.kind === 'crate' ? 0.16 : fresh ? 1.05 : 0.92),
    )
    b.velocity.x += nx * force
    b.velocity.z += nz * force
    if (fresh) {
      this.impact(p, force)
      if (ball) {
        b.velocity.y += Math.min(1.12, 0.17 * force)
      } else if (approach > 0.85) {
        // A shoulder/foot strike above the centre of mass. Keep torque
        // lower on tall stands and on the heavy CRT cabinet.
        const spin = Math.min(12, force * tip * 4.8)
        b.angularVelocity.x += nz * spin
        b.angularVelocity.z -= nx * spin
      }
    }
  }

  swimmerY: number | undefined
  splash?: (x: number, z: number, force: number) => void
  step(dt: number, from: Point, to: Point, onImpact?: Impact) {
    if (dt <= 0) return
    const vx = (to.x - from.x) / dt,
      vz = (to.z - from.z) / dt
    const nearby: Prop[] = []
    let awake = false
    for (const { props } of this.cells.values())
      for (const p of props) {
        const b = p.body
        if (
          this.water &&
          (this.level === 1 ||
            this.water.floods.length ||
            this.water.at(b.position.x, b.position.z))
        ) {
          const s = this.water.sample(b.position.x, b.position.z, b.position.y)
          if (
            s.depth > 0.01 &&
            (b.aabb.lowerBound.y < s.top || (s.deep && !p.wet)) &&
            Math.hypot(b.position.x - to.x, b.position.z - to.z) < 20 &&
            (!p.wet ||
              (p.soak < 108 && ['carton', 'case'].includes(p.spec.kind)) ||
              (b.position.y > s.floor + 1 && s.top > b.position.y - 0.6))
          )
            b.wakeUp()
        }
        const moving = b.sleepState !== Body.SLEEPING
        if (moving) awake = true
        if (moving || (Math.abs(b.position.x - to.x) < 2.5 && Math.abs(b.position.z - to.z) < 2.5))
          nearby.push(p)
      }
    if (!awake && (!nearby.length || (!vx && !vz))) {
      for (const cell of this.active) this.release(cell)
      this.carry = 0
      return
    }

    this.onImpact = onImpact
    const needed = new Set<Cell>()
    for (const { body: b } of nearby) {
      const { x, z } = b.position
      for (let i = Math.floor((x - 2.6) / SIZE); i <= Math.floor((x + 2.6) / SIZE); i++)
        for (let j = Math.floor((z - 2.6) / SIZE); j <= Math.floor((z + 2.6) / SIZE); j++) {
          const cell = this.cells.get(key(i, j))
          if (cell) {
            needed.add(cell)
            this.obstacles(i, j, cell)
          }
        }
    }
    for (const cell of this.active) if (!needed.has(cell)) this.release(cell)
    this.carry += Math.min(dt, 0.1)
    while (this.carry >= tick) {
      this.carry -= tick
      for (const p of nearby) {
        const { body: b } = p
        if (b.aabbNeedsUpdate) b.updateAABB()
        if (
          this.swimmerY === undefined ||
          (b.aabb.upperBound.y > this.swimmerY - 1.1 && b.aabb.lowerBound.y < this.swimmerY + 0.3)
        )
          this.bump(p, to.x - vx * this.carry, to.z - vz * this.carry, vx, vz)
        if (b.sleepState === Body.SLEEPING) continue
        // A sleeping upper box (or a ball on a seat) has no contact impulse
        // to wake it when its support slides sideways out from under it.
        if (b.velocity.lengthSquared() + b.angularVelocity.lengthSquared() > 0.04) {
          const { lowerBound: lo, upperBound: hi } = b.aabb
          for (const { body: other } of nearby) {
            if (other.sleepState !== Body.SLEEPING) continue
            const { lowerBound: a, upperBound: c } = other.aabb
            if (
              a.y > lo.y &&
              a.y < hi.y + 0.015 &&
              a.x < hi.x &&
              c.x > lo.x &&
              a.z < hi.z &&
              c.z > lo.z
            )
              other.wakeUp()
          }
        }
        p.dirty = true
        if (
          this.water &&
          (this.level === 1 ||
            this.water.floods.length ||
            this.water.at(b.position.x, b.position.z))
        ) {
          const { x, y, z } = b.position,
            s = this.water.sample(x, z, y)
          const { wet, lift } = buoyancy(
            p.spec.kind,
            p.soak,
            b.aabb.lowerBound.y,
            b.aabb.upperBound.y,
            s.top,
            b.velocity.y,
          )
          if (wet && s.depth > 0.01) {
            b.sleepSpeedLimit = 0.024
            if (!p.wet && b.velocity.y < -0.28) this.splash?.(x, z, Math.min(2, -b.velocity.y))
            p.soak = Math.min(110, p.soak + tick)
            p.wet = true
            b.velocity.y += tick * lift
            b.velocity.x += (s.dx - b.velocity.x) * tick * wet * 2.2
            b.velocity.z += (s.dz - b.velocity.z) * tick * wet * 2.2
            b.angularVelocity.scale(1 - 0.024 * wet, b.angularVelocity)
          } else {
            b.sleepSpeedLimit = 0.14
            p.wet = false
          }
        } else if (this.level === 1 && b.position.y < 0) {
          b.velocity.scale(0.978, b.velocity)
          b.angularVelocity.scale(0.976, b.angularVelocity)
        }
        if (b.velocity.length() > 8) b.velocity.scale(8 / b.velocity.length(), b.velocity)
      }
      this.sim.step(tick)
    }
    this.onImpact = undefined
    // Keep a pinned, upright cabinet from swallowing the camera. Roll back
    // only movement that increases penetration, so backing away stays free.
    for (const { body: b } of nearby) {
      if (b.aabbNeedsUpdate) b.updateAABB()
      const { lowerBound: lo, upperBound: hi } = b.aabb
      if (
        this.swimmerY !== undefined
          ? hi.y < this.swimmerY - 0.42 || lo.y > this.swimmerY + 0.25
          : hi.y - this.floor < 0.54
      )
        continue
      const clearance = ({ x, z }: Point) =>
        Math.hypot(Math.max(lo.x - x, 0, x - hi.x), Math.max(lo.z - z, 0, z - hi.z))
      const gap = clearance(to)
      if (gap < RADIUS * 0.65 && gap < clearance(from)) {
        to.x = from.x
        to.z = from.z
        break
      }
    }
  }
}
