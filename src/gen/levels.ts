import { housing } from './ceiling'
import { handwheel, overhead, returnPipe } from './services'
import { parcel } from './loose'
import { keys } from './dressing'
import { M, hash, type Room, type Level } from './types'
import { builder } from './build'
type Wall = (x: number, z: number, w: number, d: number, a?: number, high?: number) => void
export function environment(
  r: Room,
  level: Level,
  rng: () => number,
  bay: boolean,
  wall: Wall,
  openingSide = 0,
) {
  const { part, tube, glow } = builder(r),
    h = r.h
  const steel = 0xa7a598,
    black = 0x252422,
    brass = 0xdb9f48
  const sides = [-1, 1]
  const rows = bay ? [1] : sides
  const lamp = (x: number, z: number, power: number, y = h - 0.09, phase = 0) => {
    for (const v of sides)
      tube(x + v * 0.49, (y + h + 0.068) / 2, z, 0.032, h - y - 0.068, black, 'y')
    housing(r, x, z, y + 0.071, y - 0.018, 1.19, 0.174, true)
    for (const v of sides) glow(x, y, z + 0.064 * v, 1.19, 0.036, 0.046, power / 2, 0xfff8d8, phase)
  }
  switch (level) {
    case 4: {
      // Multiple bays share an uninterrupted roof truss and a line of suspended sodium lamps.
      for (const z of [1, 7]) {
        for (const y of [h - 0.12, h - 0.76]) part(6, y, z, 12, 0.133, 0.15, 0x6d706c)
        for (let j = 0; j < 12; j++) {
          const brace = tube(0.5 + j, h - 0.44, z, 0.064, 1.19, steel, 'x')
          brace.pitch = (j % 2 ? 1 : -1) * 0.566

          part(j + 0.5, h - 0.45, z, 0.076, 0.66, 0.083, black)
        }
      }
      let cratePillar = false
      if (!bay && rng() < 0.8) {
        const x = rng() < 0.5 ? 2.45 : 9.55
        cratePillar = x === 9.55
        wall(x, 7, 0.67, 0.66)
        part(x, 0.24, 7, 0.84, 0.48, 0.84, 0x626767, M.Concrete)
        for (const y of [0.69, 1.06]) part(x, y, 7, 0.68, 0.19, 0.67, brass, M.Plastic)
        for (const v of sides) tube(x + v * 0.244, 3.1, 6.63, 0.035, 6.2, black, 'y')
      }
      for (const z of [1, 7]) {
        const x = 6 + (rng() - 0.5) * 3
        tube(x, (h + 5.08) / 2, z, 0.031, h - 5.08, black, 'y')
        part(x, 4.891, z, 0.774, 0.492, 0.774, 0x525455).profile = 'reflector'
        if (rng() < 0.84) glow(x, 4.626, z, 0.62, 0.047, 0.62, 5, 0xffdfa4)
      }
      // Flat markings share the floor mesher's shaft cuts, including the return landing.
      for (const x of [4.87, 7.13])
        part(x, 0.006, 6, 0.072, 0, 11.91, 0xbea156, M.Concrete, false, false)
      if (rng() < 0.37)
        for (let j = 0; j < 3; j++) {
          const x = 9.4,
            // Leave clearance for the 84 cm footing and the exposed conduit.
            z = cratePillar ? 3.24 + j * 1.31 : 3.3 + j * 1.44
          const first = r.boxes.length
          part(x, 0.43, z, 1.37, 0.86, 1.18, 0xc39b6a, M.Wood, true)
          for (const v of sides)
            for (const y of [0.13, 0.76])
              part(x + v * 0.677, y, z, 0.061, 0.1, 1.19, 0x6a5036, M.Wood)
          parcel(r, first, 'crate')
        }
      break
    }
    case 5: {
      for (const v of rows) {
        if (v === openingSide || openingSide === 2) continue
        const x = 6 + v * (2.93 + rng() * 0.4)
        wall(x, 5.9, 3.24, 8.12)
        // A sealed amber bulkhead in the maintenance lane behind the pipe bank.
        const housing = x + v * 1.7
        const zLamp = 5.84 + v * 1.09
        part(
          housing + v * 0.007,
          1.91,
          zLamp,
          0.264,
          0.402,
          0.174,
          black,
          M.Metal,
          false,
          true,
          (v * Math.PI) / 2,
        ).profile = 'bulkheadLamp'
        glow(housing + v * 0.032, 1.91, zLamp, 0.081, 0.32, 0.216, 0.59, 0xffb467)
        r.lamps[r.lamps.length - 1].x = housing + v * 0.104
        tube(housing, (2.1 + h) / 2, zLamp, 0.043, h - 2.1, black, 'y')
        const a = x - v * 1.96
        r.solids.push({ x: a, z: 5.9, w: 0.38, d: 7.84, h: 0.02, a: 0 })
        r.solids.push({ x: a - v * 0.45, z: 5.42, w: 0.18, d: 0.42, h: 0.02, a: 0, steam: v === 1 })
        for (const [i, y] of [0.42, 0.78, 1.46, 2.04].entries()) {
          const size = [0.16, 0.24, 0.31, 0.087][i],
            c = [steel, 0x7f958d, 0xbd6539, 0xdeb067][i]
          returnPipe(r, a, y, v, size, c, i === 2 ? M.Rust : M.Metal)
        }
        const b = a - v * 0.26
        const stem = tube(b, 1.46, 5.42, 0.102, 0.47, steel, 'x')
        stem.a = (-v * Math.PI) / 2
        stem.profile = 'steamStem'
        handwheel(r, b - v * 0.23, 1.46, 5.42, 0.42, stem.a, 0)
      }
      for (const x of [5.52, 5.86, 6.44]) overhead(r, x, h - 0.14, 0.122, 0x9b7860, M.Rust)
      for (let i = 0; i < 38; i++) part(6, 0.004, 0.16 + i * 0.311, 0.52, 0.01, 0.069, 0x373634)
      for (const x of [5.71, 6.29]) part(x, 0.009, 6, 0.038, 0.018, 12, steel)
      for (const z of [2.15, 8.77]) lamp(6, z, 0.95, h - 0.32, rng() * 8)
      break
    }
    case 6: {
      for (const side of rows) {
        const x = 6 + side * (2.5 + rng() * 1.2)
        wall(x, 6, 1.3, 7.92)
        for (let i = 0; i < 4; i++) {
          const z = 3.18 + i * 1.84,
            a = x - side * 0.98
          if (rng() < 0.17) continue
          const yaw = (-side * Math.PI) / 2
          // Keep a single axis-aligned body for the whole double cabinet.
          r.solids.push({ x: a, z, w: 0.67, d: 1.61, h: 2.04, a: 0 })
          part(a, 1.02, z, 1.61, 2.04, 0.67, 0x849489, M.Metal, false, true, yaw).profile =
            'switchboard'
          const front = a - side * 0.367
          for (const v of sides) {
            const b = z + 0.395 * v
            // Reuse the seeded row offset without consuming another layout draw.
            const code = hash(Math.floor(x * 1e6), i, v)
            const angle = ((code & 255) / 255 - 0.5) * 1.56
            const dx = side * 0.155 * Math.sin(angle),
              dy = 0.155 * Math.cos(angle) - 0.055
            const needle = part(
              front - side * 0.076,
              1.35 + dy / 2,
              b + dx / 2,
              0.003,
              0.004,
              Math.hypot(dx, dy),
              0xa31f11,
              M.Plastic,
            )
            needle.pitch = Math.atan2(-dy, dx)
            part(front, 1.35, b, 0.438, 0.365, 0.09, black, M.Metal, false, true, yaw).profile =
              'ammeter'
            part(front, 0.924, b, 0.487, 0.326, 0.099, black, M.Metal, false, true, yaw).profile =
              code & 256 ? 'breakerTrip' : 'breakers'
            if (v === 1 && i % 2 === 0)
              glow(a - side * 0.46, 1.256, b, 0.006, 0.024, 0.024, 0.19, 0xff5323, 4 + i)
            // Align the glands with the nearest overhead trunk.
            const top = h - 0.23
            tube(x - side, (2.07 + top) / 2, b, 0.082, top - 2.07, black, 'y')
          }
        }
        for (let i = 0; i < 4; i++)
          overhead(
            r,
            x - side * (1 + i * 0.124),
            h - 0.23,
            0.082,
            [black, black, 0xad4021, steel][i],
          )
      }
      lamp(6, 3, 1.21, h - 0.142, 1 + rng() * 7)
      if (rng() > 0.53) lamp(6, 9, 0.58, h - 0.142, 4)
      break
    }
    case 7: {
      // Strips of frosted windows behind blinds, old CRTs and scattered sheets.
      for (const v of rows) {
        const x = 6 + v * (3.8 + rng() * 0.33)
        wall(x, 6, 0.21, 8.94)
        for (const z of [3.1, 6, 8.9]) {
          part(x - v * 0.142, 1.9, z, 0.06, 1.98, 2.67, black)
          const lit = rng() > 0.18
          for (const s of sides)
            glow(x - v * 0.183, 1.89, z + s * 0.643, 0.038, 1.81, 1.22, lit ? 0.99 : 0, 0xc4eee9)
          const yaw = (-v * Math.PI) / 2
          part(
            x - v * 0.228,
            1.9,
            z,
            2.656,
            1.972,
            0.11,
            0xe3dfd1,
            M.Metal,
            false,
            true,
            yaw,
          ).profile = 'blindFrame'
          if (rng() < 0.36) continue
          const a = x - v * 1.24
          part(a, 0.40625, z, 2.18, 0.8125, 0.92, 0xb28b61, M.Wood, false, true, yaw).profile =
            'archiveDesk'
          r.solids.push({ x: a, z, w: 0.92, d: 2.18, a: 0, h: 0.81 })
          part(
            a + v * 0.079,
            1.097,
            z,
            0.448,
            0.569,
            0.453,
            0xcdc8a8,
            M.Plastic,
            false,
            true,
            yaw,
          ).profile = 'desktopCRT'
          part(
            a - v * 0.318,
            0.828,
            z,
            0.467,
            0.031,
            0.177,
            0xc8bfad,
            M.Plastic,
            false,
            true,
            yaw,
          ).profile = 'padded'
          keys(r, a - v * 0.318, 0.849, z, 0.448, 0.159, 0x999382).a = yaw
          part(
            a - v * 0.069,
            0.8735,
            z - 0.7,
            0.16,
            0.122,
            0.09,
            0xe4d8b7,
            M.Plastic,
            false,
            true,
            yaw,
          ).profile = 'chinaMug'
          for (let j = 0; j < 7; j++)
            part(
              a - v * (0.53 + rng() * 1.07),
              0.003 + j * 0.001,
              z + rng() - 0.5,
              0.21,
              0.003,
              0.296,
              0xe8deca,
              M.Plastic,
              false,
              true,
              rng() * 3,
            )
        }
      }
      for (const z of [2.5, 8.5]) if (rng() > 0.44) lamp(6, z, 0.72)
      break
    }
    case 8: {
      for (const v of rows) {
        const x = 6 + v * (2.8 + rng() * 0.44)
        wall(x, 6, 2.54, 9.1)
        const a = x - v * 1.31
        for (const y of [0.1, 0.85, h - 0.18]) part(a, y, 6, 0.114, 0.18, 9.12, 0x60341f, M.Wood)
        for (const y of [0.22, 0.966, h - 0.3]) part(a - v * 0.04, y, 6, 0.062, 0.037, 9.1, brass)
        const yaw = (-v * Math.PI) / 2
        for (const z of [2.87, 5.98, 9.13]) {
          part(
            a - v * 0.061,
            1.116,
            z,
            1.214,
            2.232,
            0.18,
            0x84492c,
            M.Wood,
            false,
            true,
            yaw,
          ).profile = 'suiteDoor'
        }
        for (const z of [4.41, 7.57]) {
          part(a, 1.98, z, 0.303, 0.436, 0.48, brass, M.Metal, false, true, yaw).profile =
            'decoSconce'
          glow(a - v * 0.359, 1.98, z, 0.2, 0.379, 0.266, 1.39, 0xffc077)
        }
      }
      for (const v of sides)
        for (const dx of [0.83, 0.92])
          part(6 + v * dx, 0.008, 6, 0.034, 0, 12, brass, M.Carpet, false, false)
      break
    }
    case 9: {
      for (const v of rows) {
        const a = 6 + v * (1.4 + rng() * 1.35)
        wall(a, 6, 0.55, 4.8 + rng() * 1.38, 0.125 * v)
        for (const z of [1.4, 10.6]) wall(a + v, z, 0.74, 0.73)
      }
      break
    }
    case 10: {
      for (const v of rows) {
        if (v === openingSide || openingSide === 2) continue
        const x = 6 + v * 3.83,
          height = 11 + Math.floor(rng() * 10) * 3
        const w = 3.85 + rng() * 0.34,
          d = 8.8 + rng() * 0.84
        part(
          x,
          height / 2,
          6,
          w,
          height,
          d,
          [0x988b80, 0xb3b6ad, 0x908980][Math.floor(rng() * 3)],
          M.Concrete,
          true,
          false,
        )
        for (let y = 4; y < height - 0.5; y += 3) {
          for (const s of sides) {
            part(
              x + s * (w / 2 + 0.025),
              y,
              6,
              0.045,
              1.69,
              d - 0.31,
              0xa6b8bf,
              M.Glazing,
              false,
              false,
            )
            part(
              x,
              y,
              6 + s * (d / 2 + 0.025),
              w - 0.39,
              1.69,
              0.045,
              0x8a999e,
              M.Glazing,
              false,
              false,
            )
          }
        }
        const a = x - (v * w) / 2

        part(a - v * 0.24, 2.81, 6, 0.64, 0.138, d, black)
        for (let j = 0; j <= 5; j++)
          part(a - v * 0.083, 1.39, 1.67 + j * 1.72, 0.134, 2.75, 0.092, 0x313736)
        for (const y of [0.27, 2.21]) part(a - v * 0.07, y, 6, 0.124, 0.094, d, 0x37393a)
        for (const b of [4.62, 5.43]) {
          part(
            a,
            1.085,
            b,
            0.8,
            2.17,
            0.28,
            0x3e4142,
            M.Metal,
            false,
            true,
            (-v * Math.PI) / 2,
          ).profile = 'shopEntry'
        }
        part(a - v * 0.14, 2.503, 5.07, 0.148, 0.369, 3.42, 0x364140)
        for (let j = 0; j < 8; j++)
          part(a - v * 0.224, 2.5, 4.24 + j * 0.23, 0.022, 0.042 + 0.021 * (j % 4), 0.173, 0xd1c8a7)
        for (let j = 0; j < 5; j++) part(a - v * 0.052, 3.4 + j * 3, 6, 0.128, 0.092, d, 0x474c4d)
        for (const dz of [-2, 2])
          part(a - v * 0.092, height / 2, 6 + dz, 0.12, height, 0.13, 0x646463)

        for (let j = 0; j < 5; j++)
          part(a - v * 0.027, 1.36, 2.53 + j * 1.72, 0.048, 2.52, 1.6, 0x536367, M.Glazing)
        part(x, 0.056, 6, w + 1.62, 0.112, d + 1.25, 0xb9b8ae, M.Concrete)
        for (let j = 0; j < 7; j++)
          part(a - v * 0.85, 0.064, 2 + j * 1.34, 0.14, 0.135, 1.321, 0xc5c3b8, M.Concrete)
        if (rng() < 0.58) {
          const b = a - v * 0.61
          part(
            b,
            2.54,
            2,
            0.312,
            5.08,
            1.6,
            black,
            M.Metal,
            false,
            true,
            (-v * Math.PI) / 2,
          ).profile = 'streetlight'
          glow(b - v * 1.27, 4.915, 2, 0.48, 0.026, 0.224, 1.94, 0xffdda3)
        }
      }
      for (let j = -2; j <= 2; j++)
        part(6 + j * 0.679, 0.005, 0.322, 0.372, 0.01, 0.59, 0xf7f0d3, M.Asphalt)
      for (let j = 0; j < 3; j++) part(6, 0.006, 1 + j * 4, 0.08, 0.012, 1.76, 0xe8d495, M.Concrete)
      break
    }
  }
}
