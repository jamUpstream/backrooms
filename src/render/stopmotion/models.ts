import { fillPit, diameter } from '../../levels/motion/balls'
import { random } from '../../gen/types'
import type { Piece, Plan } from '../../levels/motion/layout'
import { Kit, iron, ivory, gold, brick, sea, paints } from './kit'

function pane(k: Kit, x: number, y: number, z: number, w: number, h: number) {
  k.soft(iron, x, y, z, w + 0.13, h + 0.13, 0.13)
  k.box(0xffb858, x, y, z + 0.073, w, h, 0.036, 0, 0, 0, 1)
  k.box(ivory, x, y, z + 0.098, 0.058, h, 0.035)
  k.box(ivory, x, y, z + 0.1, w, 0.056, 0.038)
  k.soft(ivory, x, y - h * 0.5 - 0.07, z + 0.073, w + 0.32, 0.11, 0.26)
}
function house(k: Kit, o: Piece) {
  const { x, z, h, d, w, seed } = o,
    r = random(seed),
    face = w * 0.5
  const tint = paints[seed % paints.length]
  const roof = [0x733a3c, 0x314b60, 0x377575, 0xa4402d][(seed >> 4) & 3]
  k.move(x, 0, z, (-Math.sign(x) * Math.PI) / 2)
  k.soft(tint, 0, h * 0.5, 0, d, h, w)
  k.box(iron, 0, 0.19, 0, d + 0.09, 0.38, w + 0.11)
  for (let i = 1; i < 14; i++) k.box(tint, (i / 14 - 0.5) * d, h / 2, face, 0.024, h - 0.47, 0.036)
  for (const s of [-1, 1]) {
    k.soft(ivory, s * (d / 2 - 0.17), h / 2, face, 0.17, h, 0.17)
    k.box(roof, s * d * 0.265, h + 0.49, 0, d * 0.64, 0.24, w + 0.54, -s * 0.44)
    for (let j = 0; j < 7; j++)
      k.box(
        roof,
        s * (j + 0.5) * d * 0.076,
        h + 1.234 - j * d * 0.036,
        0,
        d * 0.093,
        0.11,
        w + 0.56,
        -s * 0.42,
      )
    for (const f of [-1, 1])
      k.box(ivory, s * d * 0.265, h + 0.47, f * (face + 0.295), d * 0.64, 0.16, 0.14, -s * 0.44)
  }
  for (let i = 0; i < 11; i++) k.box(tint, 0, h + i * 0.101, 0, d * (1 - i / 11), 0.106, w)
  k.soft(brick, d * 0.29, h + 0.97, -0.99, 0.64, 1.64, 0.61)
  k.soft(iron, d * 0.29, h + 1.8, -0.99, 0.78, 0.18, 0.76)
  if (o.kind === 'clock') {
    for (let i = 0; i < 4; i++) {
      k.move(x, 0, z, (i * Math.PI) / 2)
      k.post(iron, 0, h - 1.93, 2.54, 2.87, 0.27, 2.87, 0, 1.571)
      k.post(ivory, 0, h - 1.93, 2.7, 2.55, 0.07, 2.55, 0, 1.571)
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        k.box(
          iron,
          1.05 * Math.sin(a),
          h - 1.93 + 1.05 * Math.cos(a),
          2.759,
          0.085,
          0.225,
          0.05,
          -a,
        )
      }
      for (const a of [0.83, -1.35])
        k.box(iron, Math.sin(a) * 0.43, h - 1.93 + Math.cos(a) * 0.43, 2.793, 0.088, 0.93, 0.05, -a)
      for (let j = 0; j < 3; j++) pane(k, 0, 1.25 + j * 1.88, 2.52, 1.12, 1.39)
    }
    k.cone(roof, 0, h + 2.7, 0, 3.5, 3.3, 3.5)
    k.ball(gold, 0, h + 4.44, 0, 0.48, 0.57, 0.48)
    return
  }
  const side = r() < 0.5 ? 1 : -1
  k.soft(ivory, 1.25 * side, 1.22, face + 0.05, 1.38, 2.45, 0.23)
  k.soft(roof, 1.25 * side, 1.16, face + 0.17, 1.16, 2.32, 0.08)
  pane(k, 1.25 * side, 1.65, face + 0.24, 0.77, 0.73)
  k.ball(gold, 1.62 * side, 0.97, face + 0.26, 0.137, 0.146, 0.14)
  pane(k, -0.71 * side, 1.46, face + 0.05, 2.07, 1.41)
  for (const a of [-1, 1]) pane(k, 1.13 * a, h - 0.69, face + 0.05, 1, 1.03)
  k.box(ivory, 0, 2.83, face, d + 0.14, 0.19, 0.28)
  const stripe = seed % 2 === 0 ? roof : brick
  for (let i = 0; i < 13; i++) {
    const dx = ((i - 6) * d) / 13,
      c = i % 2 === 0 ? ivory : stripe
    k.box(c, dx, 2.69, face + 0.62, d / 13, 0.13, 1.21, 0, 0.3)
    k.post(c, dx, 2.49, face + 1.17, d / 13, 0.13, d / 13, 0, 1.571)
  }
  // Painted shop signs, flower boxes and tiny scalloped cornices
  k.soft(roof, 0, h + 0.37, face + 0.087, 2, 0.62, 0.19)
  for (let i = 0; i < 9; i++)
    k.box(
      ivory,
      (i - 4) * 0.17,
      h + 0.37,
      face + 0.196,
      0.058,
      0.14 + 0.24 * r(),
      0.046,
      (r() - 0.5) * 0.54,
    )
  for (const a of [-1, 1]) {
    k.soft(roof, a * 1.1, h - 1.36, face + 0.23, 1.35, 0.24, 0.38)
    for (let i = 0; i < 9; i++)
      k.bead(
        i % 2 ? 0x467034 : paints[seed % 3],
        a * 1.1 + r() - 0.5,
        h - 1.16 + r() * 0.19,
        face + 0.27,
        0.2,
        0.23,
        0.24,
      )
  }
}

export function village(plan: Pick<Plan, 'core'>, castle = false) {
  const k = new Kit()
  for (const o of plan.core.items) {
    if (o.z < -40 !== castle) continue
    const { x, z, w, h, d, kind, seed } = o,
      r = random(seed)
    k.at = 4.1 + (4 - z) * 0.116 + r() * 1.88
    if (kind === 'shop' || kind === 'clock') {
      house(k, o)
      continue
    }
    k.move(x, o.y, z)
    if (kind === 'lamp') {
      k.post(iron, 0, 0.21, 0, 0.47, 0.43, 0.47)
      k.post(iron, 0, 1.52, 0, 0.123, 2.68, 0.123)
      for (const y of [0.48, 2.55, 2.72, 3.26])
        k.post(iron, 0, y, 0, y < 2 ? 0.26 : 0.528, 0.095, y < 2 ? 0.26 : 0.528)
      k.ball(0xffc35a, 0, 3, 0, 0.43, 0.64, 0.43, 0, 0, 0, 1)
      for (let a = 0; a < 4; a++)
        k.post(iron, 0.19 * Math.sin(a * 1.571), 3, 0.19 * Math.cos(a * 1.571), 0.029, 0.6, 0.029)
      k.cone(iron, 0, 3.45, 0, 0.73, 0.36, 0.73)
      k.ball(gold, 0, 3.65, 0, 0.11, 0.16, 0.11)
    }
    if (kind === 'fountain') {
      for (const [y, a, c] of [
        [0.27, 3.13, 0x967f6a],
        [0.54, 3.25, ivory],
        [0.63, 2.97, sea],
        [0.96, 0.44, ivory],
        [1.29, 1.51, ivory],
        [1.39, 1.3, sea],
        [1.55, 0.23, gold],
      ])
        k.post(c, 0, y, 0, a, y === 0.27 || y === 0.96 ? 0.56 : 0.17, a)
      k.ball(gold, 0, 1.84, 0, 0.47, 0.51, 0.47)
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 9; j++) {
          const radius = 0.6 + j * 0.073
          k.bead(
            0x80cee1,
            Math.sin(i * 0.524) * radius,
            1.5 + 0.25 * Math.sin(j * 0.51) - j * j * 0.009,
            Math.cos(i * 0.524) * radius,
            0.083,
            0.126,
            0.083,
          )
        }
    }
    if (z > -40) continue
    k.at = 9.3 + r() * 2.7
    if (kind === 'castle') {
      const along = w > d,
        length = along ? w : d
      k.move(x, 10, z, along ? 0 : Math.PI / 2)
      k.box(0xe8a780, 0, h / 2, 0, length, h, 0.38)
      for (let i = 0; i < length; i++)
        k.soft(ivory, i - length / 2 + 0.4, h + 0.22, 0, 0.63, 0.84, 0.56)
      for (const y of [0.22, 4.94]) k.box(0xa55052, 0, y, 0, length, 0.35, 0.5)
      for (let i = 0; i < length - 1; i += 2)
        for (let j = 0; j < 3; j++)
          k.box(
            0xda9072,
            i - length / 2 + 0.62 + r(),
            0.7 + 3.8 * r(),
            0.196,
            0.52,
            0.228,
            0.044,
            r() * 0.086,
          )
      if (along && z === -54) for (let i = -3; i <= 3; i += 3) pane(k, i, 3.6, 0.22, 1, 1.61)
    }
    if (kind === 'tower') {
      k.post(0xffda91, 0, h / 2, 0, w, h, d)
      for (const y of [1, h - 2, h - 0.4]) k.post(brick, 0, y, 0, 2.67, 0.36, 2.67)
      k.cone(sea, 0, h + 2, 0, 3.8, 4.4, 3.8)
      k.post(iron, 0, h + 4.91, 0, 0.145, 1.88, 0.145)
      k.ball(gold, 0, h + 5.87, 0, 0.215, 0.215, 0.215)
      k.soft(brick, 0.89, h + 5.33, 0, 1.78, 0.79, 0.063, -0.13)
      pane(k, 0, h - 1.21, d * 0.48, 0.56, 0.97)
    }
    if (kind === 'pit') {
      for (const s of [-1, 1]) {
        k.soft(sea, 0, 0.26, s * d * 0.49, w, 0.52, 0.29)
        k.soft(brick, s * w * 0.48, 0.26, 0, 0.26, 0.52, d)
      }
      k.soft(iron, 0, 0.073, 0, w - 0.32, 0.146, d - 0.29)
      for (const ball of fillPit(seed, w, d)) {
        k.ball(
          paints[Math.floor(r() * paints.length)],
          ball.x,
          ball.y,
          ball.z,
          diameter,
          diameter,
          diameter,
        )
      }
    }
    if (kind === 'swing') {
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          k.post(brick, a * 1.84, 1.36, b * 0.419, 0.145, 2.84, 0.145, 0, -b * 0.298)
          k.soft(iron, a * 1.84, 0.048, b * 0.823, 0.287, 0.096, 0.234)
          k.post(iron, a * 1.84, 2.655, b * 0.088, 0.215, 0.086, 0.215, 0, Math.PI / 2)
        }
      k.post(sea, 0, 2.68, 0, 0.16, 4.26, 0.16, 1.571)
      for (const s of [-1, 1]) {
        k.soft(gold, s, 0.67, 0, 1.12, 0.16, 0.61)
        k.post(sea, s * 1.84, 0.79, 0, 0.077, 1.24, 0.077, 0, Math.PI / 2)
        for (const a of [-1, 1]) {
          const x = s + a * 0.45
          k.post(iron, x, 2.68, 0, 0.198, 0.092, 0.198, Math.PI / 2)
          k.post(iron, x, 0.751, 0, 0.099, 0.058, 0.099)
          for (let j = 0; j < 27; j++)
            k.link(
              iron,
              x,
              0.803 + 0.068 * j,
              0,
              0.062,
              0.094,
              0.014,
              0,
              0,
              ((j % 2) * Math.PI) / 2,
            )
        }
      }
    }
    if (kind === 'slide') {
      const deck = 1.58
      k.chute(gold, 0, deck / 2, 0.226, 1.456, deck, 3.02)
      k.soft(brick, 0, deck - 0.073, -1.48, 1.48, 0.148, 0.49)
      k.soft(brick, 0, 0.032, 1.465, 1.54, 0.066, 0.56)
      for (const s of [-1, 1]) {
        k.post(sea, s * 0.66, 1.037, -1.55, 0.15, 2.074, 0.15)
        k.ball(iron, s * 0.66, 2.074, -1.55, 0.18, 0.18, 0.18)
        k.post(sea, s * 0.57, 0.626, -0.501, 0.113, 1.252, 0.113)
        k.post(sea, s * 0.655, 1.884, -1.352, 0.076, 0.49, 0.076, 0, 2.23)
        k.post(iron, s * 0.655, 1.73, -1.152, 0.106, 0.082, 0.106, Math.PI / 2)
        k.post(iron, s * 0.66, 0.045, -1.55, 0.227, 0.09, 0.227)
        k.post(iron, s * 0.57, 0.045, -0.501, 0.192, 0.09, 0.192)
      }
      for (let i = 1; i <= 5; i++) {
        k.post(sea, 0, 0.264 * i, -1.55, 0.099, 1.39, 0.099, Math.PI / 2)
        for (const s of [-1, 1])
          k.post(iron, s * 0.737, 0.264 * i, -1.55, 0.071, 0.03, 0.071, Math.PI / 2)
      }
    }
    if (kind === 'model') {
      for (const s of [-1, 1])
        for (const a of [-1, 1]) k.box(iron, 2 * s, 0.54, a, 0.17, 1.08, 0.17)
      k.soft(0xc38543, 0, 1.04, 0, w, 0.18, d)
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const dx = (i - 2.5) * 0.693,
            hh = 0.35 + r() * 0.51
          k.soft(paints[i], dx, 1.13 + hh * 0.5, s * 0.73, 0.57, hh, 0.66)
          k.box(iron, dx, 1.28, s * 0.73 + 0.337, 0.161, 0.3, 0.031)
          for (const a of [-1, 1])
            k.box(ivory, dx + a * 0.16, 1.13 + hh * 0.71, s * 0.73 + 0.34, 0.124, 0.13, 0.026)
          k.box(iron, dx, 1.42, s * 0.155, 0.171, 0.046, 0.172)
          k.cone(iron, dx, 1.36 + hh, s * 0.73, 0.88, 0.47, 0.89)
          k.bead(ivory, dx, 1.45, s * 0.155, 0.132, 0.156, 0.134)
          k.post(sea, dx, 1.25, s * 0.155, 0.15, 0.23, 0.15)
          if (s === 1) {
            k.ball(ivory, dx, 1.389, 1.146, 0.147, 0.162, 0.155)
            k.post(iron, dx, 1.324, 1.146, 0.177, 0.021, 0.177)
            k.post(sea, dx, 1.223, 1.146, 0.106, 0.19, 0.125)
          }
        }
    }
    if (kind === 'camera') {
      for (let i = 0; i < 3; i++)
        k.post(
          iron,
          0.346 * Math.sin(i * 2.094),
          0.65,
          0.346 * Math.cos(i * 2.094),
          0.11,
          1.5,
          0.11,
          0.48 * Math.sin(i * 2.094),
          -0.48 * Math.cos(i * 2.094),
        )
      k.soft(iron, 0, 1.58, 0, 0.52, 0.77, 1.05)
      // Painted pressed-metal flanges sandwich the dark coils of film.
      const black = 0x17141a,
        brass = 0xb98648
      k.post(brass, 0, 1.208, 0, 0.48, 0.09, 0.48)
      for (const a of [-1, 1]) {
        const z = a * 0.445
        k.post(black, 0, 2.31, z, 0.772, 0.328, 0.772, Math.PI / 2)
        for (const s of [-1, 1]) {
          k.post(0x4e5252, s * 0.18, 2.31, z, 0.862, 0.04, 0.862, Math.PI / 2)
          k.post(0x82796b, s * 0.204, 2.31, z, 0.797, 0.014, 0.797, Math.PI / 2)
          for (let j = 0; j < 6; j++) {
            const t = (j * Math.PI) / 3 + a * 0.22
            k.post(
              black,
              s * 0.214,
              2.31 + 0.265 * Math.sin(t),
              z + 0.265 * Math.cos(t),
              0.181,
              0.014,
              0.181,
              Math.PI / 2,
            )
          }
          k.post(iron, s * 0.224, 2.31, z, 0.224, 0.062, 0.224, Math.PI / 2)
          k.post(gold, s * 0.268, 2.31, z, 0.117, 0.048, 0.117, Math.PI / 2)
        }
        k.soft(black, a * 0.265, 1.585, 0, 0.042, 0.566, 0.88)
        k.soft(0x514941, a * 0.285, 1.585, 0, 0.026, 0.512, 0.814)
        for (let j = 0; j < 5; j++)
          k.box(black, a * 0.302, 1.694 - j * 0.058, -0.218, 0.012, 0.024, 0.221)
        k.post(brass, a * 0.304, 1.592, 0.164, 0.194, 0.062, 0.194, Math.PI / 2)
        k.post(black, a * 0.35, 1.592, 0.164, 0.125, 0.079, 0.125, Math.PI / 2)
      }
      k.soft(iron, 0.397, 1.47, 0.164, 0.036, 0.32, 0.052)
      k.post(brass, 0.472, 1.334, 0.164, 0.078, 0.19, 0.078, Math.PI / 2)
      for (const [z, dia, len, c] of [
        [-0.67, 0.41, 0.43, iron],
        [-0.56, 0.462, 0.049, brass],
        [-0.72, 0.435, 0.055, black],
        [-0.878, 0.5, 0.09, brass],
        [-0.928, 0.444, 0.041, black],
        [0.589, 0.194, 0.212, black],
      ]) {
        k.post(c, 0, 1.64, z, dia, len, dia, 0, Math.PI / 2)
      }
      k.ball(0x325464, 0, 1.64, -0.94, 0.373, 0.373, 0.078)
      k.ball(ivory, 0.062, 1.709, -0.978, 0.069, 0.041, 0.011)
    }
  }
  // Cards pinned to the walls, bunting and practical footlights.
  if (!castle) return k
  k.at = 11.6
  k.move(0, 10, -60)
  for (let bay = -1; bay <= 1; bay++) {
    const x = bay * 8.68
    k.box(0x305564, x, 1.27, -5.73, 8.5, 0.155, 0.152)
    for (let j = 0; j < 10; j++) {
      const dx = x + (j - 4.5) * 0.776
      const dy = 4.93 - 0.81 * Math.sin(0.35 * j)
      k.box(iron, dx, dy, -5.58, 0.874, 0.034, 0.035, -0.33 * Math.cos(0.35 * j))
      k.cone(paints[(j + 3 + bay) % 7], dx, dy - 0.293, -5.6, 0.639, 0.694, 0.053, Math.PI)
    }
    for (let j = 0; j < 4; j++) {
      const dx = x + (j - 1.5) * 1.796
      k.soft(0x683527, dx, 2.81, -5.695, 1.49, 1.39, 0.11)
      k.box(j % 2 ? 0x397982 : 0x914139, dx, 2.81, -5.609, 1.33, 1.21, 0.062)
      if (bay === 1) {
        k.box(ivory, dx, 2.81, -5.538, 1.123, 1.04, 0.083)
        k.ball(iron, dx - 0.25 + j * 0.149, 3.061, -5.469, 0.284, 0.302, 0.043)
        k.box(iron, dx - 0.21 + j * 0.137, 2.721, -5.475, 0.216, 0.415, 0.058, j * 0.157)
        for (const a of [-1, 1])
          k.box(
            iron,
            dx - 0.21 + j * 0.137 + a * 0.152,
            2.541,
            -5.463,
            0.097,
            0.268,
            0.06,
            0.65 * a,
          )
      } else {
        k.ball(ivory, dx, 2.85, -5.416, 0.86, 0.86, 0.138)
        k.ball(paints[(j + 2 + bay) % 7], dx, 2.85, -5.324, 0.64, 0.64, 0.093)
        k.ball(gold, dx, 2.85, -5.251, 0.28, 0.28, 0.073)
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = 8.7 + (i - 3.5) * 0.53
    k.ball(gold, x, 1.191, -62.055, 0.092, 0.092, 0.095)
  }
  for (const s of [-1, 1]) {
    k.box(0x52434a, 8.7 + s * 2.29, 1.48, -63.33, 0.09, 0.77, 0.092)
    k.box(iron, 8.7 + s * 2.29, 1.76, -63.31, 0.25, 0.26, 0.34)
  }
  for (let j = 0; j < 3; j++) {
    k.post(iron, 6.3, 2.266, -57.2 + (j - 1) * 0.42, 0.45, 0.54, 0.45, 1.571)
  }

  k.at = 9.17
  k.box(0xcd8d49, 0, -0.21, 0, 27, 0.41, 13)
  for (let i = 0; i < 47; i++)
    k.box(i % 3 ? 0xc48148 : 0xcb9154, (i - 23) * 0.574, 0.002, 0, 0.564, 0.01, 12.41)
  k.box(0x903638, 0, 0.013, 0, 2.9, 0.017, 11.8)
  k.box(0x354950, 0, 5.85, 0, 26, 0.42, 12)
  for (let i = -3; i <= 3; i++) k.box(0x63433b, 0, 5.59, i * 1.78, 26, 0.18, 0.21)
  k.box(0xecac82, 0, 4.69, 6, 4, 2.08, 0.48)
  k.post(0x305564, 0, 4.89, 6.362, 1.59, 0.37, 1.59, 0, 1.571)
  k.ball(gold, 0, 4.89, 6.61, 0.71, 0.71, 0.29)
  for (const a of [-1, 1]) k.post(ivory, a * 1.94, 1.9, 6.13, 0.36, 3.88, 0.36)
  for (const dx of [-9, 0, 9]) {
    k.post(iron, dx, 5, 0, 0.06, 1.68, 0.06)
    k.ball(0xffce76, dx, 4.16, 0, 1.05, 0.83, 1.05, 0, 0, 0, 1)
  }
  k.move(plan.core.door.x, 10, plan.core.door.z, Math.PI)
  k.box(iron, 0, 1.24, 0.06, 1.61, 2.48, 0.23)
  k.soft(0x895d38, 0, 1.17, 0.195, 1.37, 2.34, 0.066)
  for (let i = 0; i < 7; i++) k.box(0x956338, (i - 3) * 0.188, 1.17, 0.23, 0.176, 2.28, 0.029)
  for (const s of [-1, 1]) {
    k.soft(0x64402b, s * 0.728, 1.18, 0.224, 0.1, 2.36, 0.101)
    k.box(0x714328, 0, 1.18 + s * 0.873, 0.256, 1.308, 0.139, 0.048)
    for (const x of [-0.55, 0.55])
      k.post(iron, x, 1.18 + s * 0.873, 0.287, 0.031, 0.02, 0.031, 0, Math.PI / 2)
  }
  k.soft(0x65402a, 0, 2.377, 0.222, 1.59, 0.129, 0.124)
  for (const y of [0.28, 1.19, 2.08]) {
    k.soft(iron, -0.605, y, 0.256, 0.175, 0.1, 0.027)
    k.post(brick, -0.67, y, 0.285, 0.042, 0.162, 0.042)
  }
  k.soft(iron, 0.49, 1.004, 0.26, 0.123, 0.334, 0.035)
  k.post(gold, 0.49, 1.06, 0.29, 0.152, 0.048, 0.152, 0, Math.PI / 2)
  k.ball(gold, 0.49, 1.06, 0.365, 0.126, 0.13, 0.135)
  k.ball(0x141115, 0.49, 0.928, 0.28, 0.035, 0.058, 0.014)
  return k
}
