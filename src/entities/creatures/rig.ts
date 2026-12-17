import type { HeavyBuild } from '../variants'
import { joint as j, type Joint } from '../../anim/skeleton'
import { skeleton } from '../peekers/rig'
import { local } from '../peekers/sites'
import type { Appearance } from '../peekers/family'
import type { Navigation } from '../../ai/navigation'

export function heavy(stride: number, t: number, reach = 0) {
  return heavyPose('Brute', stride, t, reach)
}

export function heavyPose(build: HeavyBuild, stride: number, t: number, reach = 0) {
  const phase = stride / 1.18,
    a = phase * Math.PI * 2
  const hip = j(0.062 * Math.sin(a), 1.012 + 0.029 * Math.cos(2 * a), 0.011)
  const { rig, link, bend } = skeleton(hip)
  const hunched = build === 'Hunched'
  const tilt =
    (hunched ? 0.503 : build === 'Grinning' ? 0.218 : 0.306) +
    0.042 * Math.sin(t * 2.3) +
    0.24 * reach
  const chest = (rig.chest = link(
    hip,
    j(hip.x, hip.y + 0.617 * Math.cos(tilt), hip.z - 0.617 * Math.sin(tilt)),
    0.216,
    0.305,
  ))
  const neck = link(chest, j(chest.x, chest.y + 0.143, chest.z - 0.093), 0.231, 0.149)
  rig.face = link(neck, j(neck.x, neck.y + 0.109, neck.z - 0.111), 0.156, 0.139)
  for (const side of [-1, 1]) {
    const roll = 0.123 * Math.sin(a) + (hunched ? 0.178 : 0)
    const span = hunched ? 0.318 : build === 'Grinning' ? 0.337 : 0.374
    const shoulder = link(
      chest,
      j(chest.x + side * span * Math.cos(roll), chest.y - side * span * Math.sin(roll), chest.z),
      0.213,
      0.164,
    )
    const hand = bend(
      shoulder,
      j(
        shoulder.x + side * ((hunched ? 0.148 : 0.051) - 0.281 * reach),
        shoulder.y - (hunched ? 0.861 : 0.744) + 0.478 * reach,
        shoulder.z + 0.126 * side * Math.sin(a) - (hunched ? 0.081 : 0.149) - 0.501 * reach,
      ),
      0.467,
      j(side * 0.69, -0.23, 1),
      0.153,
      0.094,
    )
    const palm = link(
      hand,
      j(hand.x, hand.y - 0.112 * Math.cos(reach), hand.z - 0.112 * Math.sin(reach)),
      0.086,
      0.076,
    )
    // Oppose the thumb to four unevenly curled fingers. In the rest pose
    // each palm turns toward the leg. Rotate the whole hand for a reach.
    const yaw = 0.64 * side
    function digit(start: Joint, x: number, y: number, z: number, r: number, end: number) {
      const across = x * Math.cos(yaw) - z * Math.sin(yaw)
      const depth = x * Math.sin(yaw) + z * Math.cos(yaw)
      return link(
        start,
        j(
          start.x + across,
          start.y + y * Math.cos(reach) - depth * Math.sin(reach),
          start.z + depth * Math.cos(reach) + y * Math.sin(reach),
        ),
        r,
        end,
        'finger',
      )
    }
    const thumb = digit(palm, -side * 0.09, -0.012, -0.039, 0.035, 0.026)
    digit(thumb, -side * 0.033, -0.066, 0.009, 0.024, 0.017)
    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) * side
      const length = [0.093, 0.11, 0.098, 0.079][i]
      const knob = digit(
        palm,
        spread * 0.042,
        -0.069 + 0.008 * Math.abs(spread),
        -0.006,
        0.03,
        0.024,
      )
      const curl = 0.16 + i * 0.172 + 0.14 * Math.cos(t + i + side)
      digit(knob, spread * 0.014, -length * Math.cos(curl), length * Math.sin(curl), 0.023, 0.014)
    }
    const f = (phase + (side > 0 ? 0.5 : 0)) % 1
    const u = Math.max(0, (f - 0.63) / 0.37)
    const z = 1.18 * (f - 0.315 - u * u * (3 - 2 * u))
    const knee = link(hip, j(hip.x + 0.167 * side, hip.y, hip.z), 0.178, 0.159)
    const ankle = bend(
      knee,
      j(0.213 * side, 0.112 + 0.135 * Math.sin(u * Math.PI), z),
      0.535,
      j(0.13 * side, 0, -1),
      0.154,
      0.089,
      'cloth',
    )
    const rollFoot = 0.39 * Math.sin(u * Math.PI * 2)
    const heel = link(ankle, j(ankle.x, ankle.y - 0.052, ankle.z + 0.054), 0.087, 0.063, 'foot')
    const toe = link(
      heel,
      j(heel.x, heel.y - 0.233 * Math.sin(rollFoot), heel.z - 0.233 * Math.cos(rollFoot)),
      0.077,
      0.062,
      'foot',
    )
    rig.feet.push(toe)
  }
  return rig
}
// The fixed grip plane is local Y=2.79. Swing arcs are measured from distance
// travelled, so a stance point cancels translation along the direction of travel.
export function spindle(stride: number, t: number, reach = 0, wall?: Joint, ground = false) {
  const cycle = stride / 1.18,
    a = cycle * 2 * Math.PI
  const top = j(0.044 * Math.sin(a), 2.19 + 0.053 * Math.cos(a * 2), 0)
  const { rig, link, bend } = skeleton(top)
  rig.chest = top
  rig.face = link(top, j(top.x + 0.046, top.y + 0.109, -0.137), 0.052, 0.064)
  let spine = top
  for (let i = 0; i < 6; i++) {
    const k = 0.235 * Math.sin(i * 2.35 + t * 0.96)
    spine = link(
      spine,
      j(spine.x + 0.133 * Math.sin(k), spine.y - 0.133 * Math.cos(k), spine.z + 0.012),
      0.035 - i * 0.002,
      0.033 - i * 0.002,
    )
  }
  for (const side of [-1, 1]) {
    const shoulder = link(top, j(top.x + side * 0.184, top.y + 0.038, 0.019), 0.071, 0.042)
    const phase = (cycle + (side === 1 ? 0.5 : 0)) % 1,
      u = Math.max(0, (phase - 0.61) / 0.39)
    const z = 1.18 * (phase - 0.305 - u * u * (3 - 2 * u))
    const grip = bend(
      shoulder,
      ground
        ? j(
            side * (0.21 + 0.05 * Math.cos(a)),
            1.62 + 0.13 * side * Math.sin(a),
            -0.22 + 0.18 * side * Math.cos(a),
          )
        : j(side * 0.458, 2.79 - 0.124 * Math.sin(Math.PI * u), z),
      0.46,
      j(side, 0.1, 0.31),
      0.034,
      0.017,
    )
    if (!ground && !u) rig.palms.push(grip)
    for (const sign of [-1, 1])
      link(grip, j(grip.x + sign * 0.075, grip.y, grip.z + 0.054), 0.016, 0.005, 'finger')
    const root = link(spine, j(spine.x + side * 0.115, spine.y - 0.034, spine.z), 0.033, 0.029)
    const leg = bend(
      root,
      j(side * 0.245 + 0.057, 0.798 + 0.053 * side * Math.sin(a), ground ? 0.118 : 0.276),
      0.438,
      j(side * 0.25, 0, -1),
      0.03,
      0.021,
    )
    const foot = bend(
      leg,
      j(side * 0.354, (ground ? 0.012 : 0.04) + 0.135 * Math.sin(Math.PI * u), z),
      0.505,
      j(-side * 0.13, 0.14, 1),
      0.022,
      0.012,
    )
    rig.feet.push(foot)
    if (ground) {
      // Long toes stay in a fixed stance until the foot lifts.
      for (const fork of [-1, 1])
        link(foot, j(foot.x + fork * 0.057, foot.y - 0.012, foot.z - 0.132), 0.014, 0.004, 'finger')
    }
    const elbow = bend(
      shoulder,
      j(side * 0.657, 1.48 + 0.156 * side * Math.cos(a), -0.12),
      0.573,
      j(side * (side === 1 ? 1 : 0.36), 0.16, -1),
      0.045,
      0.03,
    )
    const end =
      wall && side * wall.x > 0
        ? wall
        : j(
            side * (0.624 - 0.29 * reach),
            0.484 + 0.067 * side + 0.528 * reach,
            -0.263 + 0.128 * Math.sin(t * 1.46 + side) - 0.731 * reach,
          )
    const wrist = bend(elbow, end, 0.676, j(side * (side === 1 ? 0.28 : 0.47), 0, -1), 0.032, 0.015)
    if (end === wall) rig.tips.push(wrist)
    else
      for (let i = -1; i <= 1; i++) {
        const curl = 0.3 * i + 0.18 * Math.sin(t * 1.46 + side)
        const pin = link(
          wrist,
          j(wrist.x + 0.13 * Math.sin(curl), wrist.y - 0.13 * Math.cos(curl), wrist.z - 0.024),
          0.014,
          0.008,
          'finger',
        )
        link(pin, j(pin.x - 0.026 * side, pin.y - 0.087, pin.z - 0.056), 0.009, 0.002, 'finger')
      }
  }
  return rig
}
// Probe the rendered wall's plane, excluding detail props and passage triggers.
export function wallGrip(e: Appearance, nav: Navigation) {
  const s = e.scale
  for (const side of [-1, 1]) {
    const q = local(e, e.yaw, 1.5 * s * side, 0)
    for (const b of nav.tile(q)?.solids ?? []) {
      if (
        b.prop ||
        b.guard ||
        b.gate ||
        b.duct ||
        b.shelter ||
        !b.h ||
        b.h < (e.roof ?? 0) - 1.58 * s
      )
        continue
      const c = Math.cos(b.a),
        sn = Math.sin(b.a)
      // Hold the contact fixed during stance. During the short transfer the
      // fingertips move along the same face to their next purchase.
      const phase = (e.stride / (1.18 * s) + (side === 1 ? 0.5 : 0)) % 1
      const transfer = Math.max(0, (phase - 0.61) / 0.39)
      const advance = 1.18 * s * (phase - 0.305 - transfer * transfer * (3 - 2 * transfer))
      const dx = e.x - b.x + advance * Math.sin(e.yaw),
        dz = e.z - b.z + advance * Math.cos(e.yaw)
      const u = dx * c - dz * sn,
        v = dx * sn + dz * c
      const contact = local(
        b,
        b.a,
        Math.max(-b.w / 2, Math.min(b.w / 2, u)),
        Math.max(-b.d / 2, Math.min(b.d / 2, v)),
      )
      const x = ((contact.x - e.x) * Math.cos(e.yaw) - (contact.z - e.z) * Math.sin(e.yaw)) / s
      const z = ((contact.z - e.z) * Math.cos(e.yaw) + (contact.x - e.x) * Math.sin(e.yaw)) / s
      if (x * side >= 1.065 && x * side < 1.57 && Math.abs(z) < 0.42) return j(x, 1.21, z)
    }
  }
}
