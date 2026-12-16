import { servicePhone } from './inspection'
import * as T from 'three/webgpu'
import type { Kind } from '../save/schema'
import { workshop } from './workshop'

export function equipment(kind: Kind) {
  if (kind === 'Signal') return servicePhone
  const { box, print, append, band, ring, finish } = workshop()
  const black = 0x211e18,
    ivory = 0xeee1bf,
    brass = 0xc89350,
    red = 0x9c3021
  // All local heights measured from top of the service stand.
  if (kind === 'Deep descent') {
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
