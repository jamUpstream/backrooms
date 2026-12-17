import type { Aquatic, XYZ } from './tide'
export type Joint = XYZ & { parent: number; radius: number; color: number; length: number }
// Root-relative forward kinematics. The first joint of the drain colony is
// fixed to the grate. Each following joint is a rotation of its rest vector.
export function skeleton(e: Aquatic) {
  const lurk = e.kind === 'lurker',
    drift = e.kind === 'drift',
    sink = e.kind === 'undertow',
    s = e.scale,
    t = e.age * (e.state === 'chase' ? 5 : 1.36)
  const skin = lurk ? 0x061113 : sink ? 0x98aa91 : drift ? 0x8cafad : 0x304948
  const j: Joint[] = [{ x: 0, y: 0, z: 0, parent: -1, radius: 0, length: 0, color: skin }]
  function bone(parent: number, len: number, yaw: number, pitch: number, r: number, color = skin) {
    const a = j[parent],
      length = len * s,
      h = length * Math.cos(pitch)
    return (
      j.push({
        parent,
        length,
        x: a.x + h * Math.sin(yaw),
        z: a.z + h * Math.cos(yaw),
        y: a.y + length * Math.sin(pitch),
        radius: r * s,
        color,
      }) - 1
    )
  }
  const boneWhite = 0xcabe96,
    socket = 0x03090a
  // A recessed eye under a brow. The bright inner lens is nested in the socket.
  function orbit(parent: number, side: number, r: number, spread: number, lift: number) {
    const rim = bone(parent, r, side * spread, lift, r * 0.36, socket)
    bone(rim, 0.29 * r, side * 0.33, 0.04, (lurk ? 0.042 : 0.085) * r, 0xd8e2ad)
    bone(parent, r * 1.08, side * (spread + 0.12), lift + 0.27, r * 0.138, skin)
  }
  if (sink) {
    for (let i = 0; i < 11; i++) {
      let k = 0
      const grab = i < 2
      // Two articulated feelers target the submerged ankle position. Equal
      // axial projections and paired transverse bends cancel at the fingertip.
      if (grab && e.grip) {
        const { x, y, z } = e.grip,
          d = Math.hypot(x, y, z),
          h = Math.hypot(x, z) || 1
        const along = Math.min(0.25 * s, d / 16),
          bend = Math.sqrt(Math.max(0, (0.25 * s) ** 2 - along ** 2))
        for (let m = 0; m < 16; m++) {
          const side = (i ? 1 : -1) * (m % 4 === 0 || m % 4 === 3 ? 1 : -1) * bend
          const dx = (x * along) / d + (side * z) / h,
            dz = (z * along) / d - (side * x) / h
          k = bone(
            k,
            0.25,
            Math.atan2(dx, dz),
            Math.asin((y * along) / d / (0.25 * s)),
            0.06 - 0.0026 * m,
          )
        }
        continue
      }
      for (let m = 0; m < (grab ? 16 : 11); m++) {
        // Keep the throat clear. Each free arm winds away from the grate,
        // arches once and curls back at the tip as the wave passes it.
        const wave = t * 0.74 - m * 0.38 + i
        const curl = i * 2.398 + 0.33 * Math.sin(wave)
        const coil = (i % 2 ? 1 : -1) * (0.037 * m * m + 0.37 * Math.sin(wave))
        k = grab
          ? bone(k, 0.25, curl + m * 0.56, 0.28 + 0.26 * Math.sin(m * 0.9 + t), 0.06 - 0.0026 * m)
          : bone(
              k,
              0.187,
              curl + coil,
              0.39 + 0.51 * Math.sin(m * 0.51) + 0.21 * Math.sin(wave) + 0.09 * Math.cos(i),
              0.079 - 0.0061 * m,
              skin,
            )
      }
      // Branches fork only from the free feelers. Their opposing curls stay
      // local to each tip even when the two central arms are gripping.
      if (!grab)
        for (const dir of [-1, 1]) {
          let stem = k - 3
          for (let j = 0; j < 3; j++) {
            const fan = i * 2.398 + dir * (1.18 + 0.58 * j + 0.22 * Math.cos(t + i))
            stem = bone(
              stem,
              0.128 - j * 0.02,
              fan,
              0.41 + 0.42 * j + 0.17 * Math.sin(t * 0.72 - i + j),
              0.019 - 0.006 * j,
              j === 2 ? 0xb9bfa3 : 0x65766a,
            )
          }
        }
      // Paired recurved barbs on the nine free tips.
      if (!grab)
        for (const side of [-1, 1]) {
          const spur = bone(
            k,
            0.083,
            i * 2.398 + side * 0.62,
            0.91 + 0.23 * Math.cos(i + t),
            0.014,
            0x86866c,
          )
          bone(spur, 0.052, i * 2.398 + side * 0.16, -0.15, 0.008, boneWhite)
        }
    }
    const collar = bone(0, 0.31, 0, Math.PI / 2, 0.232, 0x35443a)
    bone(collar, 0.078, 0, Math.PI / 2, 0.174, socket)
    for (let i = 0; i < 17; i++) {
      const angle = (i * Math.PI * 2) / 17
      const root = bone(collar, 0.164, angle, 0.43, 0.031, 0x7f8f7a)
      bone(
        root,
        0.115 + 0.029 * Math.sin(i * 41),
        angle + Math.PI,
        0.66 + 0.29 * Math.sin(t + i * 0.37),
        0.016,
        boneWhite,
      )
    }
  } else if (drift) {
    // Uneven trailing filaments fold back from a single pale keel.
    const keel = bone(0, 0.52, 0, -0.05, 0.19),
      tip = bone(keel, 0.29, 0.15, -0.21, 0.115)
    // A blind porcelain hood with a split, comb-like veil.
    for (const side of [-1, 1]) {
      const cheek = bone(tip, 0.143, side * 0.8, -0.36, 0.065, 0xbfc7b1)
      bone(cheek, 0.083, side * 0.1, -0.51, 0.029, 0x132627)
      for (let i = 0; i < 7; i++) {
        const strand = bone(
          cheek,
          0.16 + i * 0.019,
          side * (0.33 + 0.2 * i),
          -1.18 + 0.14 * Math.sin(t + i),
          0.011,
          0xced2b6,
        )
        bone(
          strand,
          0.104,
          Math.PI + 0.23 * i,
          -0.59 + 0.29 * Math.sin(t - i * 0.47),
          0.006,
          0x779a94,
        )
      }
      for (let i = 0; i < 5; i++) {
        const fan = side * (1.24 + 0.29 * i)
        const fold = bone(keel, 0.257, fan, 0.22, 0.081, 0x759794)
        const outer = bone(
          fold,
          0.235,
          fan + 0.37 * side,
          0.34 * Math.sin(i * 0.75 + t),
          0.061,
          0x759794,
        )
        bone(outer, 0.208, fan + 0.65 * side, 0.47 * Math.sin(i * 0.75 + t - 0.7), 0.021, 0xa4bbb0)
      }
    }
    for (let i = 0; i < 7; i++) {
      let k = bone(i % 2 ? keel : tip, 0.17, i * 1.89, -0.35, 0.055)
      for (let m = 0; m < 8 + i; m++)
        k = bone(
          k,
          0.118,
          Math.PI + 0.38 * Math.sin(0.57 * m + t * 0.64 + i),
          -0.18 + 0.16 * Math.sin(i - m * 0.6 + t * 0.63),
          0.042 - 0.0023 * m,
        )
    }
  } else if (lurk) {
    const a = 1.59
    let k = bone(0, 0.42 * a, 0, 0, 0.36 * a)
    for (const side of [-1, 1]) {
      let fin = k
      for (let n = 0; n < 6; n++)
        fin = bone(
          fin,
          0.146 * a,
          side * 1.95,
          0.22 * Math.sin(t - n * 0.57),
          (0.21 - 0.032 * n) * a,
        )
      // A broken line of photophores runs along both edges of the mantle.
      for (let i = 0; i < 9; i++) {
        const edge = bone(k, 0.55 + 0.077 * i, side * (0.48 + 0.16 * i), 0.09, 0.087, 0x0a1618)
        bone(edge, 0.067, side * 1.74, 0.37, 0.02 + i * 0.001, 0x75aca0)
        let rib = edge
        for (let n = 0; n < 3; n++)
          rib = bone(
            rib,
            0.31,
            Math.PI + side * (0.21 - 0.017 * i),
            0.19 * Math.sin(t - 0.42 * n - i * 0.28),
            0.159 - 0.047 * n,
            0x0c1819,
          )
      }
      // Fringed trailing edge on the shadow of each ray-like fin.
      for (let i = 0; i < 6; i++) {
        const yaw = side * (1.81 + 0.159 * i)
        const ray = bone(k, 0.87, yaw, -0.046, 0.093, 0x0a1618)
        const fin = bone(ray, 0.57, side * 2.28, 0.23 * Math.sin(t - i * 0.57), 0.074, 0x0c1819)
        bone(fin, 0.39, side * 2.96, 0.27 * Math.sin(t - i * 0.57 - 0.77), 0.029, 0x214240)
      }
      orbit(k, side, 0.562, 0.46, 0.24)
      for (let m = 0; m < 3; m++) {
        const base = bone(k, 0.52, side * (0.21 + 0.39 * m), -0.22, 0.106, 0x101818)
        let filament = base
        for (let d = 0; d < 8; d++) {
          filament = bone(
            filament,
            0.118 + 0.013 * m,
            side * (0.69 + 0.29 * m + 0.31 * Math.sin(d * 0.53 - t)),
            -0.61 + 0.27 * Math.sin(d * 0.84 + m - t),
            0.036 - 0.0038 * d,
            0x152329,
          )
        }
      }
    }
    for (let m = 0; m < 10; m++)
      k = bone(
        k,
        0.18 * a,
        Math.PI + 0.25 * Math.sin(t - 0.44 * m),
        0.09 * Math.sin(t * 0.45 + m * 0.27),
        (0.32 - m * 0.03) * a,
      )
  } else {
    const chest = bone(0, 0.36, 0, 0.03, 0.174),
      neck = bone(chest, 0.22, 0, 0.12, 0.094),
      head = bone(neck, 0.265, 0, -0.14, 0.125, 0x46584e)
    for (let i = 0; i < 8; i++) {
      const spine = bone(
        head,
        0.138 + 0.042 * Math.sin(0.68 * i),
        Math.PI + (i - 4) * 0.12,
        0.59 + 0.17 * i,
        0.03,
        0x384a3f,
      )
      bone(
        spine,
        0.14 + 0.13 * Math.sin(0.39 * i),
        Math.PI + (i - 4) * 0.18,
        0.21 + 0.12 * Math.cos(t + i),
        0.012,
        0x687563,
      )
    }
    for (const side of [-1, 1]) {
      orbit(head, side, 0.124, 0.63, 0.14)
      const jaw = bone(head, 0.191, side * 0.34, -0.91 + 0.088 * Math.sin(t), 0.067, 0x182222)
      for (let i = 0; i < 7; i++) {
        const a = side * (0.08 + 0.121 * i)
        const lip = bone(head, 0.159, a, -0.3 + 0.11 * Math.sin(a), 0.019, 0x6b785d)
        bone(
          lip,
          0.062 + 0.035 * Math.cos(i * 4.37),
          a,
          -1.33 + 0.08 * Math.sin(t),
          0.007,
          boneWhite,
        )
        const chin = bone(
          jaw,
          0.066,
          side * (i - 3) * 0.32,
          -0.51 + 0.1 * Math.sin(t),
          0.027,
          0x798575,
        )
        bone(chin, 0.04 + 0.014 * Math.sin(i * 2), a, 1.3, 0.006, boneWhite)
      }
      for (let i = 0; i < 6; i++) {
        const rib = bone(chest, 0.21, side * (1.72 + i * 0.188), 0.15, 0.034, 0x748172)
        bone(rib, 0.135, side * 2.56, -0.89, 0.018, 0x465347)
      }
      const beat = t + (side * Math.PI) / 2
      let k = bone(chest, 0.235, side * 1.57, 0, 0.09)
      k = bone(k, 0.393, side * (1.65 + 0.94 * Math.sin(beat)), 0.45 * Math.cos(beat), 0.062)
      k = bone(
        k,
        0.461,
        side * (0.93 + 1.15 * Math.sin(beat - 0.43)),
        0.37 * Math.sin(beat),
        0.048,
        0x617566,
      )
      for (let n = 0; n < 5; n++) {
        const digit = bone(
          k,
          0.17 + 0.025 * Math.sin(n),
          side * (0.68 + 0.18 * n + Math.sin(beat - 0.79)),
          0.17,
          0.016,
          0x93a387,
        )
        const hook = bone(
          digit,
          0.081,
          side * (0.5 + 0.21 * n + Math.sin(beat - 0.92)),
          -0.36,
          0.011,
          0xa5ad8d,
        )
        bone(hook, 0.049, side * 0.53, -0.97, 0.007, boneWhite)
      }
      k = bone(0, 0.14, side * 1.81, 0, 0.105)
      k = bone(k, 0.421, Math.PI + side * 0.16, 0.34 * Math.sin(beat), 0.089)
      k = bone(k, 0.46, Math.PI + side * 0.08, 0.32 * Math.sin(beat - 0.64), 0.054)
      const heel = bone(k, 0.217, Math.PI, 0.15, 0.046)
      // Long, spreading vanes close over the kick and flare on recovery.
      for (let i = 0; i < 5; i++) {
        const rake = (i - 2) * (0.081 + 0.046 * Math.cos(beat))
        const blade = bone(
          heel,
          0.165,
          Math.PI + rake,
          0.13 + 0.28 * Math.sin(beat - 0.6),
          0.024,
          0x496458,
        )
        bone(
          blade,
          0.123 + 0.025 * Math.cos(i - 2),
          Math.PI + rake * 1.89,
          0.31 * Math.sin(beat - 1.27),
          0.014,
          0x738679,
        )
      }
    }
  }
  return j
}
