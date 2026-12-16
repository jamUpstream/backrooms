import { servicePhone, ceramicFuse } from './inspection'
import * as T from 'three/webgpu'
import type { Kind } from '../save/schema'
import { workshop } from './workshop'

export function equipment(kind: Kind) {
  if (kind === 'Signal') return servicePhone
  if (kind === 'Fuse chain') return ceramicFuse
  const { box, print, append, finish } = workshop()
  const black = 0x211e18,
    ivory = 0xeee1bf,
    brass = 0xc89350,
    red = 0x9c3021
  // All local heights measured from top of the service stand.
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
  return finish()
}
