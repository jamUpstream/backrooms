import { hash, random, SPAWN } from '../gen/types'

export const duration = 13.6
export function ease(t: number, a: number, b: number) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return u * u * u * (10 + u * (-15 + 6 * u))
}
export function startingLight(seed: number) {
  const rng = random(hash(seed, 882, 31))
  return {
    x: SPAWN.x + (rng() - 0.5) * 0.28,
    z: SPAWN.z - 2.84 - rng() * 0.65,
    angle: -0.48 - rng() * 0.66,
    phase: 6.28 * rng(),
  }
}
export function wakePose(seed: number, seconds: number, comfort = false) {
  const t = Math.min(duration, Math.max(0, seconds))
  const phi = startingLight(seed).phase
  const side = phi < Math.PI ? 1 : -1
  const sway = comfort ? 0 : 1
  const settle = 1 - ease(t, 11.35, duration)
  const rise = ease(t, 6.3, 9.85),
    elbow = ease(t, 4.35, 6.89)
  const breathe = Math.sin(t * 2.19 + phi) * settle
  const stumble = ease(t, 9.1, 9.77) - ease(t, 9.77, 10.91)
  const turn = ease(t, 3.3, 5.33) - ease(t, 5.33, 7.65)
  const roll = side * (0.29 * (1 - elbow) + 0.54 * turn - 0.08 * stumble)
  return {
    x: SPAWN.x + side * sway * (0.114 * turn - 0.093 * stumble + 0.029 * breathe),
    y: 0.161 + 0.505 * elbow + 1.034 * rise + sway * (0.009 * breathe - 0.168 * stumble),
    z: SPAWN.z + sway * (0.076 * turn - 0.138 * stumble + 0.018 * breathe),
    pitch:
      1.306 -
      1.48 * ease(t, 2.56, 6.39) -
      0.166 * ease(t, 5.85, 7.06) +
      0.283 * ease(t, 7.1, 9.75) -
      0.171 * ease(t, 11.8, 13.6) +
      sway * (0.025 * breathe - 0.101 * stumble),
    yaw:
      side *
        ((0.168 + 0.035 * Math.cos(phi)) * (1 - elbow) -
          0.44 * turn +
          0.32 * ease(t, 7.94, 10.53) -
          0.67 * ease(t, 10.35, 12.23) +
          0.35 * ease(t, 12.12, duration)) +
      0.021 * breathe * sway,
    roll: roll * sway,
    eyes: ease(t, 0.26, 2.96) * (1 - 0.9 * (ease(t, 2.62, 2.91) - ease(t, 2.91, 3.65))),
    blur: (1 - ease(t, 1.24, 6.3)) * (0.8 + 0.17 * Math.sin(t * 3)) + 0.12 * stumble * sway,
  }
}
// The five-second version has the same final framing and accepts a local clock.
export function respawnPose(seed: number, seconds: number, comfort = false) {
  return wakePose(seed, (seconds * duration) / 5, comfort)
}
export class Opening {
  time = 0
  held = 0
  active = false
  owned = false
  hint = 0
  dip = 0
  constructor(
    public seed: number,
    play = true,
  ) {
    this.active = play
    this.owned = !play
  }
  advance(dt: number, hold: boolean) {
    if (!this.active) return
    this.held = hold ? this.held + dt : 0
    this.time += dt
    if (this.held >= 0.64 || (hold && this.time >= duration)) this.skip()
    else if (this.time >= duration) this.active = false
  }
  skip() {
    this.owned = true
    this.active = false
    this.time = duration
  }
  walk(x: number, z: number, atStart: boolean, dt: number) {
    this.hint = Math.max(0, this.hint - dt)
    this.dip = Math.max(0, this.dip - dt)
    if (this.active || this.owned || !atStart) return false
    const lamp = startingLight(this.seed)
    if (Math.hypot(x - lamp.x, z - lamp.z) > 0.94) return false
    this.owned = true
    this.dip = 0.81
    this.hint = 10.34
    return true
  }
}
