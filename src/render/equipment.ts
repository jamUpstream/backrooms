import * as T from 'three/webgpu'
import type { Kind } from '../save/schema'
import { workshop } from './workshop'

export function equipment(kind: Kind) {
  const { box, print, append, band, ring, wire, finish } = workshop()
  const black = 0x211e18,
    ivory = 0xeee1bf,
    brass = 0xc89350,
    red = 0x9c3021
  // All local heights measured from top of the service stand.
  if (kind === 'Signal') {
    box(0.35, 0.038, 0.246, black, 0, 0.019, 0)
    box(0.344, 0.094, 0.24, red, 0, 0.077, 0)
    for (const x of [-0.127, 0.127]) {
      box(0.077, 0.046, 0.117, 0x6a241a, x, 0.137, -0.042)
      for (const z of [-0.096, 0.012]) box(0.057, 0.057, 0.021, red, x, 0.161, z)
      append(new T.CylinderGeometry(0.04, 0.05, 0.049, 48), 0.177, black, x, -0.042)
      ring(0.046, 0.003, 0.16, 0x4b423a, x, -0.042)
    }
    wire(
      [
        [-0.147, 0.191, -0.042],
        [-0.104, 0.208, -0.042],
        [-0.072, 0.22, -0.045],
        [0.072, 0.22, -0.045],
        [0.104, 0.208, -0.042],
        [0.147, 0.191, -0.042],
      ],
      0.023,
      black,
    )
    box(0.148, 0.009, 0.118, 0x492620, 0, 0.127, 0.052)
    for (let i = 0; i < 12; i++) {
      const x = ((i % 3) - 1) * 0.046,
        z = 0.009 + Math.floor(i / 3) * 0.029
      box(0.037, 0.013, 0.023, i === 11 ? brass : ivory, x, 0.137, z)
      for (let m = 0; m < 7; m++)
        if ([6, 91, 79, 102, 109, 125, 7, 127, 111, 99, 63, 118][i] & (1 << m)) {
          const h = m === 0 || m === 3 || m === 6
          print(
            h ? 0.007 : 0.0014,
            0.001,
            h ? 0.0014 : 0.006,
            black,
            x + (h ? 0 : m < 3 ? 0.003 : -0.003),
            0.144,
            z +
              (m === 6
                ? 0
                : m === 0
                  ? -0.006
                  : m === 3
                    ? 0.006
                    : m === 1 || m === 5
                      ? -0.003
                      : 0.003),
          )
        }
    }
    box(0.051, 0.002, 0.058, ivory, 0.123, 0.125, 0.063)
    for (let n = 0; n < 5; n++) print(0.035, 0.001, 0.002, black, 0.123, 0.127, 0.048 + 0.008 * n)
    const coils = Array.from({ length: 201 }, (_, i) => {
      const t = i / 200
      return [
        -0.171 - 0.035 * Math.sin(Math.PI * t) + 0.009 * Math.cos(i * 0.61),
        0.19 - 0.13 * t - 0.03 * Math.sin(Math.PI * t) + 0.009 * Math.sin(i * 0.61),
        -0.04 + 0.122 * t,
      ]
    })
    wire(coils, 0.0036, black, 280)
  } else if (kind === 'Deep descent') {
    box(0.171, 0.019, 0.082, black, 0, 0.0095, 0)
    box(0.197, 0.131, 0.009, ivory, 0, 0.083, 0)
    for (const sign of [-1, 1]) {
      print(0.196, 0.022, 0.001, 0x303636, 0, 0.122, 0.005 * sign)
      print(0.195, 0.006, 0.001, red, 0, 0.105, 0.005 * sign)
      print(0.049, 0.054, 0.001, 0x948974, -0.059, 0.068, 0.005 * sign)
      append(
        new T.SphereGeometry(0.013, 24, 14).scale(1, 1.34, 0.15),
        0.073,
        black,
        -0.059,
        0.006 * sign,
      )
      append(
        new T.SphereGeometry(0.022, 24, 14).scale(1, 0.55, 0.1),
        0.048,
        black,
        -0.059,
        0.006 * sign,
      )
      for (let n = 0; n < 27; n++)
        print(n % 4 ? 0.0017 : 0.003, 0.018, 0.001, black, -0.015 + n * 0.0037, 0.045, sign * 0.005)
      for (let n = 0; n < 3; n++)
        print(
          0.094 - 0.015 * n,
          0.004,
          0.001,
          black,
          0.032 - 0.0075 * n,
          0.091 - 0.009 * n,
          sign * 0.005,
        )
    }
    box(0.037, 0.032, 0.013, 0x64594a, 0, 0.143, 0)
    append(new T.TorusGeometry(0.014, 0.002, 12, 32), 0.167, brass)
  } else {
    band(0.055, 0.217, 0.147, ivory)
    for (const y of [0.027, 0.267]) {
      band(0.063, 0.054, y, brass)
      for (const dy of [-0.021, 0.019]) ring(0.062, 0.0025, y + dy, 0xf4c576)
      for (let n = 0; n < 36; n++) {
        const a = (n * Math.PI) / 18
        append(
          new T.BoxGeometry(0.002, 0.029, 0.002).rotateY(a),
          y,
          0x865634,
          0.063 * Math.sin(a),
          0.063 * Math.cos(a),
        )
      }
    }
    band(0.031, 0.012, 0.297, 0x625348)
    band(0.016, 0.016, 0.307, red)
    for (let n = 0; n < 10; n++) ring(0.055, 0.003, 0.065 + 0.018 * n, 0xcdbc97)
    for (const sign of [-1, 1]) {
      box(0.068, 0.081, 0.006, red, 0, 0.149, 0.057 * sign)
      print(0.056, 0.033, 0.002, ivory, 0, 0.159, 0.061 * sign)
      for (let n = 0; n < 6; n++)
        print(0.004, 0.019, 0.001, black, -0.019 + n * 0.007, 0.159, 0.063 * sign)
      for (let n = 0; n < 2; n++)
        print(0.043, 0.003, 0.001, ivory, 0, 0.124 + n * 0.007, 0.061 * sign)
    }
  }
  return finish()
}
