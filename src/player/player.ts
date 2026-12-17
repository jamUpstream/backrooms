import type { Contacts } from './contacts'
import { WATER_DEPTH } from '../gen/pool'
import { SPAWN, type Rect } from '../gen/types'
export const RADIUS = 0.235
export interface Point {
  x: number
  z: number
}
const clamp = (n: number, b: number) => Math.max(-b, Math.min(n, b))
export function resolve(p: Point, b: Rect, radius = RADIUS) {
  const dx = p.x - b.x,
    dz = p.z - b.z
  const c = Math.cos(b.a),
    s = Math.sin(b.a)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  const du = u - clamp(u, b.w / 2),
    dv = v - clamp(v, b.d / 2)
  const d2 = du * du + dv * dv
  if (d2 >= radius * radius) return false
  if (d2 === 0) {
    if (b.w / 2 - Math.abs(u) < b.d / 2 - Math.abs(v)) {
      const correction = (u < 0 ? -1 : 1) * (b.w / 2 + radius) - u
      p.x += c * correction
      p.z -= s * correction
    } else {
      const correction = (v < 0 ? -1 : 1) * (b.d / 2 + radius) - v
      p.x += s * correction
      p.z += c * correction
    }
  } else {
    const k = radius / Math.sqrt(d2) - 1
    p.x += (du * c + dv * s) * k
    p.z += (dv * c - du * s) * k
  }
  return true
}
export function move(
  p: Point & { contacts?: Contacts },
  dx: number,
  dz: number,
  solids: Rect[],
  loaded: (x: number, z: number) => boolean,
) {
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.075)
  for (let i = 0; i < steps; i++) {
    const x = p.x,
      z = p.z
    p.x += dx / steps
    p.z += dz / steps
    for (let pass = 0; pass < 4; pass++) {
      let hit = p.contacts?.resolve(p, x, z) ?? false
      for (const b of solids) if (resolve(p, b)) hit = true
      if (!hit) break
    }
    if (
      !loaded(p.x, p.z) ||
      p.contacts?.resolve(p, x, z, RADIUS - 0.0001, true) ||
      solids.some((b) => resolve({ x: p.x, z: p.z }, b, RADIUS - 0.0001))
    ) {
      p.x = x
      p.z = z
      return
    }
  }
}
export class Player {
  contacts?: Contacts
  x = SPAWN.x
  z = SPAWN.z
  eye = 1.7
  yaw = 0
  pitch = -0.072
  roll = 0
  lean = 0
  get cameraX() {
    return this.x + Math.cos(this.yaw) * (this.lean + this.sway)
  }
  get cameraZ() {
    return this.z - Math.sin(this.yaw) * (this.lean + this.sway)
  }
  sprintSeconds = 7
  stamina = 1
  battery = 1
  private unlimited = false
  get developer() {
    return this.unlimited
  }
  set developer(active: boolean) {
    this.unlimited = active
    if (active) {
      this.stamina = this.battery = 1
      this.exhausted = false
    }
  }
  hasTorch = true
  toggleTorch() {
    if (!this.hasTorch || this.battery <= 0.01) return false
    this.torch = !this.torch
    return true
  }
  torch = false
  photo = false
  exhausted = false
  swimUp = false
  submerged = false
  markTap = false
  keys = new Set<string>()
  toggleCrouch = false
  crouchLatched = false
  get crouching() {
    return (
      this.crouchLatched ||
      this.keys.has('KeyC') ||
      this.keys.has('ControlLeft') ||
      this.keys.has('ControlRight')
    )
  }
  press(key: string, swimming: boolean) {
    // Only latch a land posture. Dive and free-camera descent need real key releases.
    if (
      this.toggleCrouch &&
      !swimming &&
      !this.photo &&
      (key === 'KeyC' || key === 'ControlLeft' || key === 'ControlRight')
    ) {
      this.crouchLatched = !this.crouchLatched
    } else this.keys.add(key)
  }
  private stride = 0
  get footfalls() {
    return this.stride
  }
  private speed = 0
  immersion = 0
  wakeStrength = 0
  displacement = 0
  private untilWake = 0
  lowered = false
  private surgeDelay = 0
  running = false
  quietStep = false
  private breath = 0
  private turn = 0
  private heading = 0
  private brush = 0
  private sway = 0
  private residualYaw = 0
  private residualPitch = 0
  private gait = 0
  private bounce = 0
  private gaitRoll = 0
  mouseLook(dx: number, dy: number) {
    if (this.submerged) {
      dx *= 0.64
      dy *= 0.64
    }
    this.residualYaw -= dx * 0.002
    this.residualPitch = clamp(this.pitch + this.residualPitch - dy * 0.002, 1.54) - this.pitch
  }
  private glance = 0
  get rearAngle() {
    return -Math.PI * this.glance * this.glance * (3 - 2 * this.glance)
  }
  advanceGlance(dt: number, allowed = true) {
    const held = this.keys.has('MouseRight') || this.keys.has('KeyR')
    this.glance =
      allowed && !this.photo ? Math.min(1, Math.max(0, this.glance + dt * (held ? 4.8 : -5.8))) : 0
  }
  releaseInput() {
    this.markTap = false
    this.glance = 0
    this.swimUp = false
    this.keys.clear()
    this.residualYaw = this.residualPitch = 0
  }
  advanceLook(elapsedMs: number, delayMs: number) {
    const settled = Math.max(Math.abs(this.residualPitch), Math.abs(this.residualYaw)) < 1e-7
    const blend = settled || delayMs <= 0 ? 1 : -Math.expm1(-elapsedMs / delayMs)
    this.residualPitch = clamp(this.pitch + this.residualPitch, 1.54) - this.pitch
    this.pitch += this.residualPitch * blend
    this.yaw += this.residualYaw * blend
    this.residualYaw *= 1 - blend
    this.residualPitch *= 1 - blend
  }
  height = 1.7
  finishPassage(low: boolean) {
    this.glance = 0
    this.speed = this.immersion = this.wakeStrength = 0
    this.displacement = this.untilWake = this.surgeDelay = 0
    this.lowered = low
    if (!low) this.crouchLatched = false
    this.height = this.eye = low ? 1.12 : 1.7
    this.keys.delete('Space')
  }
  look(dx: number, dy: number) {
    if (this.submerged) {
      dx *= 0.64
      dy *= 0.64
    }
    this.yaw -= dx * 0.002
    this.pitch = clamp(this.pitch - dy * 0.002, 1.54)
  }
  update(
    dt: number,
    solids: Rect[],
    loaded: (x: number, z: number) => boolean,
    bob: boolean | number,
    crawl = false,
    dark = false,
    depth = 0,
  ) {
    const key = (name: string) => Number(this.keys.has(name))
    const f = key('KeyW') - key('KeyS'),
      r = key('KeyD') - key('KeyA')
    const crouch = crawl || this.crouching
    const sprint = !crouch && !this.exhausted && (f || r) && (key('ShiftLeft') || key('ShiftRight'))
    const water = (this.immersion = Math.min(1, Math.max(0, depth / WATER_DEPTH)))
    const length = Math.hypot(f, r)
    const dry = crouch ? 1.02 : sprint ? 4.45 : 1.88
    const wading = crouch ? 0.56 : sprint ? 1.74 : 1.08
    const target = length ? dry + (wading - dry) * water : 0
    this.speed += (target - this.speed) * -Math.expm1(-dt * (14 - 8.7 * water))
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw)
    const beforeX = this.x,
      beforeZ = this.z
    if (length)
      move(
        this,
        ((r * c - f * s) * this.speed * dt) / length,
        ((-f * c - r * s) * this.speed * dt) / length,
        solids,
        loaded,
      )
    const distance = Math.hypot(this.x - beforeX, this.z - beforeZ)
    this.running = !!sprint && distance > 0.0001
    this.quietStep = !!crouch
    this.wakeStrength = water * Math.min(1.55, distance / Math.max(0.0001, dt))
    const contact = length && distance < this.speed * dt * 0.93
    if (contact) this.speed *= Math.exp(-dt * 1.4)
    this.brush += ((contact ? 1 : 0) - this.brush) * (1 - Math.exp(-dt * 9))
    this.breath += dt * (1.43 + 0.9 * (1 - this.stamina))
    this.turn += (clamp(this.yaw - this.heading, 0.065) - this.turn) * (1 - Math.exp(-dt * 7))
    this.heading = this.yaw
    if (!this.unlimited) {
      this.stamina = Math.max(
        0,
        Math.min(
          1,
          this.stamina +
            (sprint && distance > 0.0001
              ? (-dt * (1 + 0.52 * water)) / this.sprintSeconds
              : dt / 11),
        ),
      )
      if (this.stamina === 0) this.exhausted = true
      if (this.stamina > 0.3) this.exhausted = false
      this.battery = Math.min(
        1,
        Math.max(0, this.battery + dt * (this.torch ? -1 / (dark ? 34 : 95) : 1 / 145)),
      )
      if (!this.battery) this.torch = false
    }
    const last = Math.floor(this.stride)
    this.stride += distance / ((sprint ? 1.29 : crouch ? 0.64 : 0.94) * (1 - 0.28 * water))
    this.height += ((crawl ? 0.725 : crouch ? 1.12 : 1.7) - this.height) * (1 - Math.exp(-dt * 11))
    // Hysteresis prevents small camera movements from making repeated waves.
    // Measure actual travel so pushing against a wall cannot churn the water.
    const lowered = this.height < (this.lowered ? 1.54 : 1.43)
    this.displacement = 0
    this.surgeDelay = Math.max(0, this.surgeDelay - dt)
    if (water > 0.04 && !crawl) {
      this.untilWake = distance ? this.untilWake - distance : 0
      if (lowered !== this.lowered && !this.surgeDelay) {
        this.displacement = water * (lowered ? 1.53 : 1.08)
        this.surgeDelay = 0.18
        this.untilWake = 0.26
      } else if (this.untilWake < 0) {
        this.displacement = Math.max(water * 0.42, this.wakeStrength * 0.64)
        this.untilWake += 0.32
      }
    } else this.untilWake = 0
    this.lowered = lowered
    // Stillwater's distance-driven phase and independent vertical and roll damping.
    const amount = this.photo ? 0 : Number(bob)
    const strength = amount * Math.min(1.4, this.speed / 1.88)
    const travelSpeed = distance / Math.max(0.00001, dt)
    this.gait = (this.gait + (Math.PI * distance) / (0.58 + 0.207 * travelSpeed)) % Math.PI
    const gain = distance > 0 ? amount : 0
    this.bounce +=
      (gain * (0.032 + 0.014 * water) * Math.cos(2 * this.gait) - this.bounce) *
      -Math.expm1(-dt * 22)
    this.gaitRoll +=
      (gain * 0.006 * Math.sin(2 * this.gait) - this.gaitRoll) * -Math.expm1(-dt * 12)
    this.eye = this.height + (amount ? this.bounce : 0)
    this.roll = amount ? this.gaitRoll : 0
    const desired = (key('KeyE') - key('KeyQ')) * 0.35
    const next = this.lean + (desired - this.lean) * (1 - Math.exp(-dt * 13))
    // Sweep the head independently of the feet, including when turning against a wall.
    this.lean = 0
    if (Math.abs(next) > 0.0005)
      for (let i = 1; i <= 12; i++) {
        const offset = (next * i) / 12,
          x = this.x + c * offset,
          z = this.z - s * offset
        if (
          !loaded(x, z) ||
          this.contacts?.resolve({ x, z }, this.x, this.z, 0.153, true) ||
          solids.some((b) => resolve({ x, z }, b, 0.153))
        )
          break
        this.lean = offset
      }
    this.sway = 0
    if (bob && !this.photo && !crawl) {
      const stumble = Math.max(0, Math.sin(this.stride * 2.155) - 0.957) * 0.31 * strength
      this.eye += amount * (0.004 * Math.sin(this.breath) - 0.008 * this.brush) - stumble
      this.sway = Math.sin(this.stride * Math.PI) * (0.012 + 0.035 * water) * strength
      this.roll +=
        amount *
        (this.turn * 0.235 +
          0.006 * (1.7 - this.height) +
          0.005 * this.brush * Math.cos(this.stride))
    }
    this.roll -= this.lean * 0.39
    this.eye -= this.lean * this.lean * 0.31
    return Math.floor(this.stride) !== last
  }
}
