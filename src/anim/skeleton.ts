export type Joint = { x: number; y: number; z: number }
export type Chain = { root: Joint; hinge: Joint; tip: Joint; length: number }
export const joint = (x: number, y: number, z: number): Joint => ({ x, y, z })
export const offset = (a: Joint, b: Joint) => joint(a.x - b.x, a.y - b.y, a.z - b.z)
export const norm = (a: Joint) => Math.hypot(a.x, a.y, a.z)
const unit = joint(1, 1, 1)
// Solve in the scaled character's metric. The pole determines the plane of flexion.
export function solve(
  root: Joint,
  tip: Joint,
  length: number,
  pole: Joint,
  scale: Joint = unit,
): Chain {
  const a = offset(tip, root)
  const dx = a.x * scale.x,
    dy = a.y * scale.y,
    dz = a.z * scale.z
  const span = Math.hypot(dx, dy, dz) || 1e-9
  const projected = (pole.x * dx + pole.y * dy + pole.z * dz) / (span * span)
  const x = pole.x - dx * projected,
    y = pole.y - dy * projected,
    z = pole.z - dz * projected
  const h = Math.sqrt(Math.max(0, length ** 2 - span ** 2 / 4)) / (Math.hypot(x, y, z) || 1)
  return {
    root,
    tip,
    length,
    hinge: joint(
      root.x + a.x * 0.5 + (x * h) / scale.x,
      root.y + a.y * 0.5 + (y * h) / scale.y,
      root.z + a.z * 0.5 + (z * h) / scale.z,
    ),
  }
}
export function leg(
  kind: 'watcher' | 'sitter' | 'biped',
  s: number,
  hip: number,
  x: number,
  y: number,
  z: number,
  scale = unit,
) {
  const watcher = kind === 'watcher'
  return solve(
    joint(watcher ? s * 0.074 : x, hip + (watcher ? 0.014 : 0.012), watcher ? 0.047 : 0),
    joint(x, y, z),
    Math.hypot((watcher ? 1.01 : 0.93) * scale.y, (watcher ? 0.376 : 0.36) * scale.z) / 2,
    joint(0.075 * s, 0, -1),
    scale,
  )
}
export function crawler(s: number, end: number, x: number, y: number, z: number, scale = unit) {
  const rear = end > 0
  return solve(
    joint(s * 0.218, rear ? 0.422 : 0.368, end * 0.148),
    joint(x, y, z),
    Math.hypot(0.14 * scale.x, (rear ? 0.412 : 0.36) * scale.y, 0.354 * scale.z) * 0.5,
    joint(s, 1, rear ? 1 : -1),
    scale,
  )
}
export function arm(start: Joint, hand: Joint, span: number, s: number, scale = unit, pole = 0.51) {
  return solve(
    start,
    hand,
    Math.hypot(span * scale.y, 0.33 * scale.z, 0.14 * scale.x) * 0.5,
    joint(s * pole, 0, 1),
    scale,
  )
}
type Mark = { x: number; z: number }
export class Walk {
  private phase = 0
  private last?: Mark
  private feet: Mark[] = []
  sample(
    x: number,
    z: number,
    yaw: number,
    s: number,
    hostile: boolean,
    height: (x: number, z: number) => number,
  ) {
    const c = Math.cos(yaw),
      d = Math.sin(yaw)
    const dist = this.last ? Math.hypot(this.last.x - x, this.last.z - z) : 0
    const stride = 0.82 * s
    if (dist > 0.55 * s) this.feet = []
    this.last = { x, z }
    this.phase = (this.phase + dist / stride) % 1
    const angle = this.phase * 2 * Math.PI
    const sway = 0.026 * Math.sin(angle)
    const legs = [-1, 1].map((sign, i) => {
      const at = (this.phase + 0.5 * i) % 1
      const swing = Math.max(0, (at - 0.56) / 0.44)
      const aim = (u: number) => ({
        x: x + s * (sign * 0.124 * c + d * u),
        z: z + s * (-sign * 0.124 * d + c * u),
      })
      if (!this.feet[i]) this.feet[i] = aim(0.82 * (0.28 - at))
      const foot = this.feet[i]
      if (swing > 0) {
        const dest = aim(0.82 * (1.28 - at))
        const u = Math.min(1, swing * 1.27)
        const blend = u * u * (3 - 2 * u)
        foot.x += (dest.x - foot.x) * blend
        foot.z += (dest.z - foot.z) * blend
      }
      // If a dropped frame crossed heel strike or the actor pivoted, replant on reachable ground.
      if (Math.hypot(foot.x - x, foot.z - z) > 0.38 * s) Object.assign(foot, aim(0.16))
      const lift = 0.113 * Math.sin(Math.PI * swing)
      const dx = (foot.x - x) / s,
        dz = (foot.z - z) / s
      return {
        sign,
        tip: joint(c * dx - d * dz, height(foot.x, foot.z) / s + 0.071 + lift, d * dx + c * dz),
        sole: height(foot.x, foot.z),
        stance: swing === 0,
        heel: lift * 1.6,
      }
    })
    let hip = height(x, z) / s + 0.663 + 0.019 * Math.cos(angle * 2)
    for (const f of legs)
      hip = Math.min(
        hip,
        f.tip.y +
          Math.sqrt(
            Math.max(0, 0.716 ** 2 - (f.tip.x - f.sign * 0.124 - sway) ** 2 - f.tip.z ** 2),
          ),
      )
    const pelvis = joint(sway, hip, 0),
      lean = hostile ? 0.17 : 0.047
    const torso = joint(sway * 0.5, hip + 0.232, lean * 0.5)
    const neck = joint(sway * 0.34, hip + 0.477, lean)
    const head = joint(neck.x, neck.y + 0.275, neck.z + 0.044)
    const limbs = legs.map(({ sign, tip, sole, stance, heel }) => {
      const leg = solve(joint(pelvis.x + sign * 0.124, hip, 0), tip, 0.36, joint(0.08 * sign, 0, 1))
      // Keep the clavicle attachment length constant as the shoulder swings.
      const reach = lean * 0.5 - 0.042 * sign * Math.sin(angle)
      const shoulder = joint(
        torso.x + sign * Math.sqrt(0.239 ** 2 + (lean * 0.5) ** 2 - reach ** 2),
        hip + 0.367,
        torso.z + reach,
      )
      const len = hostile ? 0.47 : 0.248
      const a = 0.45 * sign * Math.cos(angle)
      const hand = joint(
        shoulder.x + 0.089 * sign,
        shoulder.y - 1.81 * len * Math.cos(a),
        shoulder.z + 1.8 * len * Math.sin(a),
      )
      return { leg, arm: solve(shoulder, hand, len, joint(sign * 0.19, 0, -1)), sole, stance, heel }
    })
    return { pelvis, torso, neck, head, limbs }
  }
}
