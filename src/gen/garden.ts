import { builder } from './build'
import { M, random, type Room } from './types'

export function plantBed(
  r: Room,
  x: number,
  z: number,
  depth: number,
  side: number,
  layout: () => number,
  seed: number,
) {
  const { part } = builder(r)
  const rng = random(seed)
  const leaves = [0x29482b, 0x3c5826, 0x546f35, 0x728634, 0x465f26, 0x668344, 0x94a347]
  const green = () => leaves[Math.floor(rng() * leaves.length)]
  function leaf(
    px: number,
    y: number,
    pz: number,
    angle: number,
    len: number,
    tilt: number,
    color: number,
    width = 0.62,
  ) {
    const b = part(px, y, pz, len * width, len * 0.55, len, color, M.Fabric, false, true, angle)
    b.profile = 'leaf'
    b.pitch = tilt
  }
  // Preserve the existing per-bed placement stream. Additional shoots, stems
  // and leaf shapes have their own stream and cannot shift the second bed.
  for (let i = 0; i < 87; i++) {
    const px = x + (layout() - 0.5) * 1.7,
      pz = z + (layout() - 0.5) * (depth - 0.18)
    const high = layout(),
      angle = layout() * 6,
      lean = layout() - 0.5
    if (Math.abs(px - x) < 0.73 && Math.abs(pz - z) < 0.72) continue
    for (let j = 0; j < 3; j++) {
      const h = 0.14 + (j === 0 ? high ** 2 * 0.79 : rng() * 0.24),
        w = 0.24 + rng() * 0.43
      const blade = part(
        px + lean * j * 0.13,
        0.205 + h / 2,
        pz + (rng() - 0.5) * 0.27,
        w,
        h,
        w,
        j === 1 ? 0x374527 : rng() < 0.1 ? 0xa08e49 : green(),
        M.Fabric,
        false,
        true,
        angle + j * 1.91,
      )
      blade.profile = 'grass'
    }
    if (i % 5 === 0) {
      for (let k = 0; k < 9; k++)
        leaf(
          px,
          0.229,
          pz,
          angle + k * 2.4,
          0.26 + rng() * 0.41,
          -0.24 - rng() * 0.95,
          green(),
          0.16 + rng() * 0.22,
        )
    }
    if (i % 8 === 0) {
      const y = 0.56 + high * 0.59
      part(px, (y + 0.2) / 2, pz, 0.009, y - 0.2, 0.009, 0x647439, M.Fabric)
      for (let k = 0; k < 4; k++)
        leaf(
          px,
          0.27 + ((y - 0.32) * k) / 4,
          pz,
          k * 2.41,
          0.14 + rng() * 0.07,
          -0.44,
          green(),
          0.3,
        )
      for (let k = 0; k < 7; k++)
        leaf(px, y, pz, k * 0.897, 0.054, -0.37 + rng() * 0.58, i % 16 ? 0xdab452 : 0xeae2bd, 0.53)
      part(px, y + 0.009, pz, 0.037, 0.027, 0.037, 0xc68429, M.Fabric).sphere = true
    }
  }
  // A low, continuous fringe hides the soil between the taller tussocks.
  for (let j = 0; j < depth * 6; j++) {
    const pz = z - depth * 0.5 + 0.09 + j * 0.164
    for (const dir of [-1, 1]) {
      const px = x + dir * (0.789 + rng() * 0.105),
        height = 0.14 + rng() * 0.29
      part(
        px,
        0.21 + height * 0.5,
        pz,
        0.49,
        height,
        0.37,
        green(),
        M.Fabric,
        false,
        true,
        rng() * 6.28,
      ).profile = 'grass'
      if (j % 5 === 0)
        for (let k = 0; k < 6; k++)
          leaf(
            px,
            0.24,
            pz,
            dir * 1.57 + (rng() - 0.5) * 2.87,
            0.19 + rng() * 0.32,
            -0.21 - rng() * 0.81,
            green(),
            0.26,
          )
    }
  }
  for (let j = 0; j < 12; j++) {
    const off = 0.029 + 0.067 * layout(),
      length = (0.23 + 0.77 * layout()) * r.h
    // Three faces of each column, with the heaviest growth facing the light.
    const face = j < 7 ? (-side * Math.PI) / 2 : j % 2 ? 0 : Math.PI
    const dx = Math.sin(face),
      dz = Math.cos(face)
    const u = j < 7 ? (j - 3) * 0.173 : (Math.floor((j - 7) / 2) - 1) * 0.38
    const phase = rng() * 6.28
    let px = x + dx * 0.71 + dz * u,
      pz = z + dz * 0.71 - dx * u,
      py = r.h - 0.02
    const count = Math.ceil(Math.min(length, r.h - 0.3) / 0.163)
    for (let k = 1; k <= count; k++) {
      const y = r.h - 0.02 - ((r.h - 0.3 < length ? r.h - 0.3 : length) * k) / count
      const along = u + 0.053 * Math.sin(k * 0.81 + phase) + 0.081 * Math.sin(k * 0.29 + phase)
      // Trail over the face of the lamp housing without crossing the diffuser.
      const detour = j < 7 ? 0.155 * Math.exp(-(((y - 1.15) / 0.29) ** 2)) : 0
      const radius = 0.742 + off + Math.sin(k * 0.43) * 0.021 + detour
      const nx = x + dx * radius + dz * along,
        nz = z + dz * radius - dx * along
      const thick = 0.011 + 0.011 * (1 - k / count)
      const b = part(
        (nx + px) / 2,
        (py + y) / 2,
        (nz + pz) / 2,
        thick,
        thick,
        Math.hypot(nx - px, nz - pz, y - py) + 0.008,
        0x495129,
        M.Fabric,
        false,
        true,
        Math.atan2(nx - px, nz - pz),
      )
      b.pitch = Math.atan2(py - y, Math.hypot(nx - px, nz - pz))
      px = nx
      py = y
      pz = nz
      const a = face + (k % 2 ? 1 : -1) * (0.73 + rng() * 0.77)
      const len = (0.14 + rng() * 0.22) * (1 - (0.44 * k) / count) * (detour > 0.035 ? 0.59 : 1)
      leaf(px, py, pz, a, len, 0.22 + rng() * 0.63, green(), 0.58 + rng() * 0.37)
      // Short side shoots break up the vertical stems.
      if (k % 6 === 2 && rng() < 0.58) {
        const run = (along > 0 ? -1 : 1) * (0.17 + rng() * 0.16)
        const reach = 0.19 + rng() * 0.23
        const branch = part(
          px + (dz * run) / 2 + dx * 0.047,
          py - reach / 2,
          pz - (dx * run) / 2 + dz * 0.047,
          0.012,
          0.012,
          Math.hypot(run, 0.094, reach) + 0.01,
          0x445026,
          M.Fabric,
          false,
          true,
          face + Math.atan2(run, 0.094),
        )
        branch.pitch = Math.atan2(reach, Math.hypot(run, 0.094))
        for (let q = 1; q <= 4; q++) {
          const frac = q / 4
          leaf(
            px + (dz * run + dx * 0.094) * frac,
            py - reach * frac,
            pz + (-dx * run + dz * 0.094) * frac,
            face + (q % 2 ? 1 : -1) * 0.96,
            0.125 + rng() * 0.12,
            0.19 + rng() * 0.93,
            green(),
            0.77,
          )
        }
      }
      if (rng() < 0.55)
        leaf(px, py, pz, 2 * face - a, len * 0.8, 0.14 + rng() * 0.94, green(), 0.82)
    }
  }
}
