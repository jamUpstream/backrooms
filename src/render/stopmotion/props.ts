import { modelCover } from '../../gen/cover'
import type { Room } from '../../gen/types'
import { random } from '../../gen/types'
import { earth, type Piece } from '../../levels/motion/layout'
import { Kit, iron, ivory, gold, brick, sea, paints } from './kit'
export function landscape(items: Piece[], worldSeed: number) {
  const k = new Kit()
  for (const item of items) {
    const { kind, x, y, z, h, w, d, seed } = item
    if (item.bank) {
      const room: Room = { x: 0, z: 0, h: 3, boxes: [], solids: [item], lamps: [], cuts: [] }
      modelCover(room, seed)
      k.move()
      k.at = 0
      for (const b of room.boxes) {
        k.pivot = b.swing ? { x: b.x + b.swing.dx, z: b.z + b.swing.dz } : undefined
        if (b.panel === 'proxy') continue
        if (b.panel) {
          k.model(
            b.panel,
            b.color,
            b.x,
            b.y,
            b.z,
            b.d,
            1,
            0.1,
            b.a + ((b.panel === 'lockerRight' ? 1 : -1) * Math.PI) / 2,
          )
          continue
        }
        k.add(b.profile === 'bead' ? 5 : 0, b.color, b.x, b.y, b.z, b.w, b.h, b.d, 0, b.pitch, b.a)
      }
      k.pivot = undefined
      continue
    }
    const r = random(seed),
      tint = paints[seed % 6]
    k.move(x, y, z)
    k.at = 6 + r() * 3
    if (kind === 'stage') {
      k.box(0x282432, 0, h + 0.1, 0, 12, 0.2, 12)
      for (let n = -5; n <= 6; n++)
        k.box(n % 2 ? 0x8d512f : 0xa15e3c, n - 0.5, -0.046, 0, 0.996, 0.098, 12, 0, 0, 0, 3)
      for (const z of [-3, 3]) {
        k.box(iron, 0, h - 0.16, z, 12, 0.147, 0.16)
        for (const x of [-3, 3]) {
          k.model('spot', iron, x, h - 0.677, z)
          k.post(r() < 0.4 ? 0xff8651 : 0xfff2af, x, h - 0.69, z, 0.437, 0.04, 0.437, 0, 0, 0, 1)
        }
      }
    }
    if (kind === 'flat') {
      k.move(x, y, z, w < d ? Math.PI / 2 : 0)
      k.box(0x396078, 0, h / 2, 0, Math.max(w, d), h, 0.24)
      for (const s of [-1, 1]) {
        k.ball(0xf2b950, 0, h * 0.68, s * 0.12, 1.31, 1.32, 0.036)
        for (let m = -1; m <= 1; m++)
          k.ball(
            m % 2 ? 0x26424b : 0x4c805d,
            m * Math.max(w, d) * 0.27,
            0.38,
            s * (0.133 + Math.abs(m) * 0.021),
            Math.max(w, d) * 0.45,
            h * (0.32 + r() * 0.38),
            0.048,
          )
        k.box(brick, 0, 0.18, s * 0.16, Math.max(w, d), 0.36, 0.09)
      }
    }
    if (kind === 'crate') {
      k.model('crate', 0x85442e, 0, h / 2, 0, w, h, d)
    }
    if (kind === 'pine') {
      for (let i = 0; i < 7; i++) {
        const dx = x + r() * 3 - 1.5,
          dz = z + r() * 3 - 1.5
        k.move(dx, earth(worldSeed, dx, dz), dz)
        k.bead(0x638938, 0, 0.109, 0, 0.094, 0.38, 0.051, r() - 0.5)
        if (i % 4 === 0) k.bead(i % 8 ? ivory : gold, 0, 0.28, 0, 0.16, 0.113, 0.144)
      }
      k.move(x, y, z)
    }
    if (kind === 'pine') {
      k.post(0x604434, 0, h * 0.26 - 0.52, 0, 0.39, h * 0.74 + 1, 0.39)
      for (let i = 0; i < 3; i++)
        k.cone(
          [0x375e39, 0x47794a, 0x57894e][i],
          0,
          h * (0.51 + 0.155 * i),
          0,
          h * (0.54 - 0.083 * i),
          h * 0.51,
          h * (0.54 - 0.08 * i),
          r() * 0.126 - 0.063,
        )
    }
    if (kind === 'car') k.model('saloon', tint)
    if (kind === 'wall') {
      k.box(0xd9bd7b, 0, h * 0.5 - 0.38, 0, w, h + 0.76, d)
      k.box(0x65462e, 0, 0.21, 0, w + 0.12, 0.31, d + 0.12)
      if (w > d) {
        k.box(iron, 0, 2.22, 0.13, 1.63, 1.36, 0.1)
        k.box(sea, 0, 2.22, 0.21, 1.47, 1.24, 0.1)
        k.ball(gold, 0.31, 2.56, 0.29, 0.37, 0.37, 0.07)
      }
    }
    if (kind === 'sofa') {
      k.model('sofa', tint, 0, h / 2, 0, w, h, d)
      const pitch = (w * 0.683) / 2.421
      for (const i of [-1, 0, 1]) k.model('cushion', 0xffbe7d, i * pitch, h / 2, 0, pitch, h, d)
    }
    if (kind === 'water') {
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          k.post(iron, a * 1.14, 2.29, b * 1.14, 0.19, 6.5, 0.19)
          k.box(iron, 0, 2.8, b * 1.14, 0.105, 5.92, 0.114, a * 0.4)
        }
      k.model('tower', brick, 0, 5.24)
      k.model('crown', sea, 0, 7.93)
    }
  }
  return k
}
export function props(seed: number) {
  const k = new Kit(),
    r = random(seed ^ 91572)
  for (let i = 0; i < 37; i++) {
    const a = i * 2.39996
    const x = i === 0 ? 6 : Math.sin(a) * (18 + r() * 56),
      z = i === 0 ? -15 : Math.cos(a) * (18 + r() * 52) - 19
    const y = i === 0 ? 13 : 13 + r() * 16
    k.at = 6 + r() * 7
    k.move(x, y, z)
    for (const s of [-1, 1]) k.post(iron, s * 1.81, 14, 0, 0.032, 28, 0.032)
    for (let j = 0; j < 20; j++) {
      const u = (r() - 0.5) * 7.2,
        size = 2.13 + r() * 1.85 - 0.35 * Math.abs(u)
      k.ball(0xfff4db, u, r() * 0.95 - 1, -r(), size, size * 0.88, size)
    }
  }
  return k
}

export function puppet(hostile: boolean, variant: number) {
  const k = new Kit(),
    coat = hostile ? 0x362236 : paints[variant],
    face = hostile ? 0xd3bf97 : 0xf0af6e
  k.ball(face, 0, 1.42, 0.063, hostile ? 0.43 : 0.64, hostile ? 0.91 : 0.635, 0.56)
  for (const sign of [-1, 1]) {
    k.ball(iron, sign * 0.129, 1.47, 0.31, hostile ? 0.113 : 0.06, hostile ? 0.214 : 0.075, 0.063)
  }
  if (!hostile) {
    k.ball(face, 0, 1.369, 0.36, 0.115, 0.128, 0.149)
    k.post(iron, 0, 1.658, 0, 0.817, 0.087, 0.819)
    k.post(coat, 0, 1.81, 0, 0.52, 0.28, 0.52)
  } else {
    for (let i = -4; i <= 4; i++) k.box(iron, i * 0.027, 1.25, 0.318, 0.012, 0.084, 0.03, 0.21)
  }
  return k
}
