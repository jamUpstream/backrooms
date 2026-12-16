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
        const curl = i * 2.398 + 0.33 * Math.sin(t * 0.74 - m * 0.38 + i)
        k = grab
          ? bone(k, 0.25, curl + m * 0.84, 0.47 + 0.24 * Math.sin(m * 0.9 + t), 0.06 - 0.0026 * m)
          : bone(
              k,
              0.187,
              curl,
              1.09 - 0.73 * Math.cos(0.44 * m + i + t * 0.4),
              0.086 - 0.0065 * m,
              m % 4 === 3 ? 0x798875 : skin,
            )
      }
    }
  } else if (drift) {
    // Uneven trailing filaments fold back from a single pale keel.
    const keel = bone(0, 0.52, 0, -0.05, 0.19),
      tip = bone(keel, 0.29, 0.15, -0.21, 0.115)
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
      bone(k, 0.42 * a, side * 0.54, 0.14, 0.024 * a, 0x65967d)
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
      head = bone(neck, 0.23, 0, -0.14, 0.136, 0x697965)
    for (const side of [-1, 1]) {
      bone(head, 0.136, side * 0.53, 0.18, 0.031, 0xd8e2ad)
      const beat = t + (side * Math.PI) / 2
      let k = bone(chest, 0.235, side * 1.57, 0, 0.09)
      k = bone(k, 0.32, side * (1.65 + 0.94 * Math.sin(beat)), 0.45 * Math.cos(beat), 0.062)
      k = bone(
        k,
        0.387,
        side * (0.93 + 1.15 * Math.sin(beat - 0.43)),
        0.37 * Math.sin(beat),
        0.048,
        0x617566,
      )
      for (let n = 0; n < 4; n++)
        bone(
          k,
          0.17 + 0.025 * Math.sin(n),
          side * (0.68 + 0.18 * n + Math.sin(beat - 0.79)),
          0.17,
          0.016,
          0x93a387,
        )
      k = bone(0, 0.14, side * 1.81, 0, 0.105)
      k = bone(k, 0.421, Math.PI + side * 0.16, 0.34 * Math.sin(beat), 0.089)
      k = bone(k, 0.46, Math.PI + side * 0.08, 0.32 * Math.sin(beat - 0.64), 0.054)
      bone(k, 0.217, Math.PI, 0.15, 0.046)
    }
  }
  return j
}
