import * as T from 'three/webgpu'
import { random, M } from '../gen/types'
import { fractures } from './fractures'
const layers = M.Ice + 1
const N = 768,
  P = N * N
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const fract = (x: number) => x - Math.floor(x)
function noise(rand: () => number, scale: number) {
  const field = Float32Array.from({ length: scale ** 2 }, () => rand() - 0.5)
  const out = new Float32Array(P)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i * scale) / N,
        y = (j * scale) / N
      const u = x | 0,
        v = y | 0,
        A = fract(x),
        B = fract(y),
        a = A * A * (3 - 2 * A),
        b = B * B * (3 - 2 * B)
      const l = v * scale,
        k = ((v + 1) % scale) * scale,
        r = (u + 1) % scale
      out[j * N + i] =
        (field[l + u] * (1 - a) + field[l + r] * a) * (1 - b) +
        (field[k + u] * (1 - a) + field[k + r] * a) * b
    }
  return out
}
// RGB + roughness, tangent normal XY + cavity + wetness. M.Weather holds macro weathering.
export function maps(seed: number) {
  const rng = random(seed),
    base = new Uint8ClampedArray(P * 4 * layers),
    surface = new Uint8ClampedArray(base.length)
  const fields = [4, 8, 16, 32, 64, 128, 256].map((n) => noise(rng, n))
  const lines = fractures(seed, N)
  for (let m = 0; m < layers; m++) {
    const height = new Float32Array(P)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const p = j * N + i,
          o = (p + m * P) * 4,
          x = i / N,
          y = j / N
        const [a, b, c, e, f, g, k] = fields
        const n =
          a[p] + b[p] * 0.6 + c[p] * 0.4 + e[p] * 0.3 + f[p] * 0.19 + g[p] * 0.13 + k[p] * 0.09
        const grain = rng() - 0.5,
          fine = g[p] + k[p] * 0.7 + grain
        let val = 1,
          r = 1,
          green = 1,
          blue = 1,
          h = 0,
          rough = 0.8,
          ao = 1,
          wet = 0
        switch (m) {
          case M.Paper: {
            // Worn, two-colour herringbone print on embossed paper
            const u = fract(x * 12 + 0.018 * f[p]),
              v = fract(y * 5 + 0.014 * f[p])
            const t = fract(v * 3 - Math.abs(u - 0.5) * 1.65)
            const ink = (t < 0.32 && u > 0.06 && u < 0.94 ? 1 : 0) * (0.78 + fine * 0.28)
            const seam = fract(x * 2 + 0.002 * e[p])
            const edge = seam < 0.006 ? 1 : seam > 0.995 ? -0.6 : 0
            const peel =
              seam < 0.09 &&
              y > 0.55 &&
              y < 0.8 &&
              seam + Math.abs(y - 0.68) * 0.57 < 0.047 + 0.018 * n
            val = 0.924 - 0.13 * ink + grain * 0.084 + k[p] * 0.04 + n * 0.06 - edge * 0.19
            blue = 1 - 0.18 * ink
            green = 1 - 0.045 * ink
            h = ink * 0.22 + fine * 0.085 - edge * 0.4
            val += 0.034 * g[(j >> 2) * N + i] + 0.027 * k[(j >> 1) * N + i]
            h += 0.037 * fine
            if (peel) {
              wet = 1
            }
            if (c[p] > 0.24 && Math.abs(y - 0.24 + b[p] * 0.037 + fine * 0.003) < 0.0025) {
              val -= 0.135
              h -= 0.18
            }
            rough = 0.74 + n * 0.08
            break
          }
          case M.Carpet: {
            const fiber = (grain + (0.5 - rng()) * 0.4) * 0.38
            val = 0.84 + n * 0.038 + g[(j >> 2) * N + i] * 0.116 + fiber + fine * 0.05 + f[p] * 0.09
            h = grain * 0.39 + k[p] * 0.24 + f[p] * 0.17
            rough = 0.98
            ao = 0.94 + grain * 0.09
            break
          }
          case M.Ceiling: {
            const u = fract(x * 2),
              v = fract(y * 2),
              border = Math.min(u, 1 - u, v, 1 - v)
            const crack = fine > 0.79 || grain < -0.48
            val = 0.84 + grain * 0.088 + (crack ? -0.24 : 0) + n * 0.04
            h = crack ? -0.35 : grain * 0.12
            if (border < 0.022) {
              val = 0.96
              rough = 0.35
              h = 0.4
            } else if (border < 0.03) {
              val = 0.44
              h = -0.45
            }
            break
          }
          case M.Concrete: {
            const pit = fine > 0.86 || k[p] > 0.406
            val = 0.86 + n * 0.064 + fine * 0.09 + grain * 0.12 - (pit ? 0.21 : 0)
            h = fine * 0.18 + n * 0.5 - (pit ? 0.45 : 0)
            rough = 0.75 + grain * 0.17
            break
          }
          case M.Tile: {
            const u = fract(x * 8),
              v = fract(y * 8),
              edge = Math.min(u, 1 - u, v, 1 - v)
            val =
              edge < 0.019
                ? 0.57 + grain * 0.12 + 0.32 * n
                : 0.955 + 0.04 * a[Math.floor(y * 8) * 8 + Math.floor(x * 8)] + fine * 0.01
            h = clamp(edge * 20) * 0.72 + n * 0.16
            rough = edge < 0.02 ? 0.74 : 0.17 + fine * 0.025
            ao = edge < 0.019 ? 0.75 : 1
            break
          }
          case M.Metal:
            val = 0.89 + grain * 0.076 + g[j * N] * 0.079
            h = grain * 0.046
            rough = 0.34 + fine * 0.08
            break
          case M.Plastic:
            val = 0.93 + fine * 0.027
            h = grain * 0.05
            rough = 0.42 + grain * 0.05
            break
          case M.Diffuser: {
            const grid = Math.sin(x * Math.PI * 128) * Math.cos(y * Math.PI * 64)
            val =
              0.78 +
              0.11 * Math.cos(y * 4 * Math.PI + Math.PI) +
              grid * 0.08 +
              grain * 0.057 +
              n * 0.04
            val *= 0.64 + 0.36 * clamp(Math.min(x, 1 - x, y, 1 - y) * 18)
            h = grid * 0.3
            rough = 0.4
            break
          }
          case M.Water:
            val = 0.98
            rough = 0.09
            h = n * 2
            break
          case M.Fabric:
            val = 0.88 + fine * 0.09 + grain * 0.12
            rough = 0.94
            h = grain * 0.21
            break

          case M.Brick: {
            const v = fract(y * 12),
              row = Math.floor(y * 12),
              u = fract(x * 5 + (row % 2) * 0.5 + n * 0.011)
            const edge = Math.min(u, 1 - u, v * 0.42, (1 - v) * 0.42)
            const tint = a[row * 5 + Math.floor(x * 5)]
            val = edge < 0.021 ? 0.58 + grain * 0.22 : 0.78 + 0.14 * n + 0.21 * tint + 0.09 * fine
            green = edge < 0.021 ? 1.37 : 0.78 + tint * 0.29
            blue = edge < 0.021 ? 1.55 : 0.68 + tint * 0.19
            h = clamp(edge * 28) * 1.25 + fine * 0.19 + n * 0.4
            ao = 0.74 + clamp(edge * 32) * 0.26
            break
          }
          case M.Brocade: {
            const u = Math.cos(x * Math.PI * 8),
              v = Math.cos(y * Math.PI * 8)
            const motif = Math.abs(Math.abs(u + v) - 0.65) < 0.155 || Math.abs(u * v) > 0.88
            val = (motif ? 0.91 : 0.67) + n * 0.06 + fine * 0.11
            green = motif ? 1.21 : 0.72
            blue = motif ? 0.82 : 0.84
            h = 0.16 * fine + (motif ? 0.21 : 0)
            break
          }
          case M.Wood: {
            const vein = Math.sin(136 * x + n * 10 + 2 * Math.sin(78 * x + y * 5))
            val = 0.8 + 0.093 * vein + grain * 0.08 + n * 0.17
            h = vein * 0.12
            rough = 0.46
            break
          }
          case M.Asphalt: {
            val = 0.61 + grain * 0.32 + fine * 0.11 + n * 0.084
            rough = 0.83
            h = fine * 0.35
            break
          }
          case M.Rust: {
            const wear = clamp(n * 2 + 0.46 + fine * 0.22)
            val = 0.93 - 0.4 * wear + 0.12 * grain
            green = 1 - 0.43 * wear
            blue = 1 - 0.6 * wear
            h = wear * 0.3 + fine * 0.12
            rough = 0.35 + 0.56 * wear
            break
          }
          case M.Ice: {
            // Channels encode fracture, trapped frost and grain separately.
            const cloudy = clamp(0.34 + n * 0.72 + k[p] * 0.24 + fine * 0.07)
            r = lines[p]
            green = cloudy
            blue = clamp(0.5 + fine * 0.41)
            h = 0.48 * n + 0.044 * fine + 0.056 * cloudy * grain - 0.31 * lines[p]
            rough = 0.105 + cloudy * 0.46
            break
          }
          case M.Glazing: {
            const edge = fract(x) < 0.053
            val = edge ? 0.46 : 0.85 + n * 0.09 + f[p] * 0.062
            h = edge ? 0.4 : 0.06
            rough = edge ? 0.5 : 0.18
            break
          }
          default: {
            const tide = clamp((n - 0.3) * 4),
              rim = Math.max(0, 1 - Math.abs(n - 0.35) * 24)
            val = 0.86 - tide * 0.115 - rim * 0.055 + n * 0.08 + fine * 0.047
            green = 0.99 - 0.05 * tide
            blue = 0.98 - 0.17 * tide
            wet = tide
            rough = n + 0.5
          }
        }
        if (m === M.Carpet || m === M.Brick || m === M.Tile || m === M.Ceiling)
          wet = clamp(0.3 + h * 0.59)
        base[o] = 255 * val * r
        base[o + 1] = 255 * val * green
        base[o + 2] = 255 * val * blue
        base[o + 3] = rough * 255
        height[p] = h
        surface[o + 2] = 255 * ao
        surface[o + 3] = 255 * wet
      }
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const p = j * N + i,
          o = (p + m * P) * 4
        surface[o] = 128 + 100 * (height[p] - height[j * N + ((i + 1) % N)])
        surface[o + 1] = 128 + 100 * (height[p] - height[(p + N) % P])
      }
  }
  return [base, surface].map((data) => {
    const tex = new T.DataArrayTexture(new Uint8Array(data.buffer), N, N, layers)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.generateMipmaps = true
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.magFilter = T.LinearFilter
    tex.anisotropy = 4
    tex.needsUpdate = true
    return tex
  })
}
