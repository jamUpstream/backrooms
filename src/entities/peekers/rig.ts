import { joint as j, solve, type Joint } from '../../anim/skeleton'

export type Bone = {
  a: Joint
  b: Joint
  r: number
  end: number
  role: 'skin' | 'finger' | 'cloth' | 'foot'
}
export type Rig = {
  root: Joint
  bones: Bone[]
  face?: Joint
  palms: Joint[]
  tips: Joint[]
  digits?: Joint[][]
  smallDigits?: Joint[][]
  feet: Joint[]
  chest?: Joint
}

export function skeleton(root: Joint) {
  const rig: Rig = { root, bones: [], tips: [], palms: [], feet: [] }
  function link(a: Joint, b: Joint, r: number, end = r, role: Bone['role'] = 'skin') {
    rig.bones.push({ a, b, r, end, role })
    return b
  }
  function bend(
    a: Joint,
    b: Joint,
    l: number,
    pole: Joint,
    r: number,
    end: number,
    role: Bone['role'] = 'skin',
  ) {
    const { hinge } = solve(a, b, l, pole)
    link(a, hinge, r, (r + end) / 2, role)
    return link(hinge, b, (r + end) / 2, end, role)
  }
  return { rig, link, bend }
}

// The solid occupies +X,+Z. Palm pads land against X=0 and each terminal
// phalanx lands against Z=0. The intermediate knuckles flex between pins.
export function grip(t: number, face: boolean) {
  const pulse = Math.sin(t * 2.3) * 0.018
  const root = j(-0.235, 0.135, 0.485)
  const { rig, bend, link } = skeleton(root)
  const wrist = bend(
    root,
    j(-0.131, -0.129, 0.164),
    0.321,
    j(-0.6, -1.25 + pulse * 5, 0),
    0.061,
    0.034,
  )
  const palm = link(wrist, j(-0.04, 0, 0.062), 0.034, 0.04)
  rig.palms.push(palm)
  rig.digits = []
  // The thumb opposes four staggered fingers. Only the middle joints move
  // under load, so the pads never skate down the vertical face.
  const pins = [
    [0.122, -0.196, -0.102, 0.083, 0.092],
    [0.208, -0.082, -0.042, 0.101, 0.106],
    [0.272, 0.018, 0.012, 0.116, 0.125],
    [0.247, 0.111, 0.062, 0.123, 0.118],
    [0.17, 0.199, 0.106, 0.097, 0.094],
  ]
  for (const [i, [x, dy, y, length, distal]] of pins.entries()) {
    const thumb = i === 0
    const base = link(palm, j(-0.047, y * 0.78, 0.049), 0.031, 0.023, 'finger')
    const knuckle = link(base, j(-0.035, y, -0.038 + 0.01 * Math.sin(i)), 0.024, 0.022, 'finger')
    const pad = j(x, dy, -0.012)
    const squeeze = 0.5 + 0.5 * Math.sin(t * 2.3 - i * 0.56)
    const curl = (thumb ? 0.65 : 0.37) + 0.16 * squeeze + 0.045 * Math.cos(t * 5.2 - i)
    const spread = [-1.12, -0.64, -0.025, 0.46, 0.8][i]
    const span = length * Math.cos(curl)
    const middle = link(
      knuckle,
      j(
        knuckle.x + span * Math.cos(spread),
        y + span * Math.sin(spread),
        knuckle.z - length * Math.sin(curl),
      ),
      0.021,
      0.016,
      'finger',
    )
    bend(middle, pad, distal, j(0, [-0.21, -0.9, 0.54, 0.69, 0.74][i], -1), 0.017, 0.012, 'finger')
    rig.digits.push([base, knuckle, middle, rig.bones[rig.bones.length - 1].a, pad])
    rig.tips.push(pad)
  }
  if (face) rig.face = bend(root, j(-0.146, 0.306, 0.106 + pulse), 0.28, j(-1, 1, 0), 0.077, 0.068)
  return rig
}
export function peeking(f: number, low: boolean) {
  const root = low ? j(0, 0.098, 0.28) : j(-0.23, -0.29, 0.43)
  const { rig, bend, link } = skeleton(root)
  const head = low ? j(0, 0.085, 0.202 - 0.091 * f) : j(-0.121, 0, 0.238 - 0.244 * f)
  rig.face = bend(
    root,
    head,
    low ? 0.149 : 0.309,
    low ? j(0.8, 0, 0) : j(-1, -0.3, 0),
    low ? 0.055 : 0.074,
    low ? 0.044 : 0.066,
  )
  if (low)
    for (const sign of [-1, 1]) {
      const wrist = bend(
        root,
        j(sign * 0.168, 0.031, 0.172),
        0.115,
        j(sign, -0.28, 0),
        0.044,
        0.024,
      )
      const palm = link(wrist, j(sign * 0.168, 0.022, 0.122), 0.024, 0.021)
      rig.palms.push(palm)
      for (let i = 0; i < 4; i++) {
        const x = sign * (0.139 + 0.019 * i)
        const base = link(palm, j(x, 0.025, 0.099), 0.013, 0.01, 'finger')
        const tip = bend(
          base,
          j(x, 0.008, 0.023 + 0.009 * i),
          0.042,
          j(0, 1, 0),
          0.01,
          0.008,
          'finger',
        )
        const digits = (rig.smallDigits ??= [])
        digits.push([palm, base, rig.bones[rig.bones.length - 1].a, tip])
        rig.tips.push(tip)
      }
    }
  return rig
}

// The knuckles stay on the far side of the door. Only the distal
// segments fit under its lower edge.
export function slit(f: number) {
  const { rig, bend, link } = skeleton(j(0, 0.105, 0.23))
  const wrist = bend(rig.root, j(0, 0.026, 0.097), 0.085, j(1, 0.4, 0), 0.029, 0.018)
  const palm = link(wrist, j(0, 0.018, 0.068), 0.02, 0.017)
  rig.palms.push(palm)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.022
    const base = link(palm, j(x, 0.015, 0.052), 0.012, 0.01, 'finger')
    const pad = link(base, j(x, 0.009, 0.014), 0.01, 0.009, 'finger')
    const angle = 0.11 * i + 0.2 * (1 - f)
    const tip = link(
      pad,
      j(x + 0.067 * Math.sin(angle), 0.009, pad.z - 0.067 * Math.cos(angle)),
      0.009,
      0.009,
      'finger',
    )
    const digits = (rig.smallDigits ??= [])
    digits.push([palm, base, pad, tip])
    rig.tips.push(tip)
  }
  return rig
}

// During stance, translation along local Z cancels the root's travel.
export function walker(stride: number, t: number, lean: number) {
  const phase = stride / 1.18
  const step = phase * Math.PI * 2
  const sway = 0.035 * Math.sin(step)
  const hip = j(sway, 1.243 + 0.016 * Math.cos(2 * step), 0)
  const { rig, link, bend } = skeleton(hip)
  const angle = lean + 0.021 * Math.sin(t * 1.46)
  const spine = j(Math.sin(angle), Math.cos(angle), 0)
  const up = (base: Joint, n: number) => j(base.x + n * spine.x, base.y + n * spine.y, base.z)
  const chest = (rig.chest = link(hip, up(hip, 0.703), 0.093, 0.125, 'cloth'))
  const throat = link(chest, up(chest, 0.174), 0.096, 0.057)
  rig.face = link(throat, up(throat, 0.163), 0.056, 0.069)
  for (const side of [-1, 1]) {
    const shoulder = link(
      chest,
      j(chest.x + side * 0.157 * spine.y, chest.y - side * 0.157 * spine.x, 0),
      0.083,
      0.055,
      'cloth',
    )
    const swing = 0.17 * side * Math.sin(step - 0.35) + 0.029 * Math.sin(t * 1.2)
    const hand = bend(
      shoulder,
      j(shoulder.x + 0.055 * side, shoulder.y - 1.193, swing),
      0.616,
      j(side * 0.19, 0, 1),
      0.055,
      0.031,
      'cloth',
    )
    const palm = link(hand, j(hand.x, hand.y - 0.117, hand.z), 0.033, 0.038)
    for (let i = -2; i <= 2; i++) {
      const knuckle = link(
        palm,
        j(palm.x + i * 0.013, palm.y - 0.051, palm.z),
        0.014,
        0.009,
        'finger',
      )
      const curl = 0.15 + 0.12 * Math.cos(t * 1.7 + i) + i * 0.056
      const n = 0.105 - 0.009 * Math.abs(i)
      link(
        knuckle,
        j(knuckle.x, knuckle.y - Math.cos(curl) * n, knuckle.z - Math.sin(curl) * n),
        0.009,
        0.006,
        'finger',
      )
    }
    const a = (phase + (side > 0 ? 0.5 : 0)) % 1
    const u = Math.max(0, (a - 0.58) / 0.42)
    const z = 1.18 * (a - 0.29 - u * u * (3 - 2 * u))
    const lift = 0.143 * Math.sin(Math.PI * u)
    const leg = link(hip, j(hip.x + side * 0.077, hip.y, 0), 0.085, 0.07, 'cloth')
    const ankle = bend(
      leg,
      j(side * 0.102, 0.077 + lift, z),
      0.635,
      j(0.08 * side, 0, -1),
      0.072,
      0.037,
      'cloth',
    )
    const roll = 0.36 * Math.sin(Math.PI * 2 * u)
    const heel = link(ankle, j(ankle.x, ankle.y - 0.033, ankle.z), 0.039, 0.043, 'foot')
    const toe = link(
      heel,
      j(heel.x, heel.y - 0.165 * Math.sin(roll), heel.z - 0.165 * Math.cos(roll)),
      0.044,
      0.04,
      'foot',
    )
    rig.feet.push(toe)
  }
  return rig
}
