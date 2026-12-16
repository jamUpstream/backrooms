import { housing } from './ceiling'
import { loose } from './loose'
import { M, hash, random, type Room } from './types'
import { files, terminal, visitorChair } from './furniture'
import { builder } from './build'

export const plans = [
  'clerical',
  'records',
  'boardroom',
  'waiting',
  'typing',
  'stripped',
  'receiving',
  'training',
] as const
export function officePlan(seed: number, x: number, z: number) {
  // Alternate two families of plans across each edge. Vary their orientation independently.
  const n = hash(seed ^ 0x96bd, x, z)
  return plans[2 * (n % 4) + ((x + z + (seed & 1)) & 1)]
}
export function officeHall(r: Room, seed: number) {
  const { part, tube, glow } = builder(r),
    { h } = r
  const firstBox = r.boxes.length,
    firstSolid = r.solids.length,
    firstLamp = r.lamps.length
  const plan = officePlan(seed, r.x, r.z)
  if (plan === 'clerical') return false
  const rng = random(hash(seed ^ 0x5bad, r.x, r.z)),
    side = rng() < 0.5 ? -1 : 1
  const a = 6 + side * 2.8,
    b = 12 - a,
    wood = 0x99704c,
    ink = 0x33362f,
    white = 0xdedcca,
    almond = 0xbbb9a5
  function panel(x: number, z: number, w: number, d: number, H = h, c = 0xdcd9c0, angle = 0) {
    part(x, H / 2, z, w, H, d, c, M.Plastic, true, false, angle)
    part(x, 0.065, z, w + 0.032, 0.13, d + 0.032, ink, M.Plastic, false, true, angle)
    if (H < h) part(x, H + 0.022, z, w + 0.057, 0.044, d + 0.057, wood, M.Wood, false, true, angle)
  }
  function table(x: number, z: number, w: number, d: number, top = wood) {
    const framedDesk = plan !== 'boardroom'
    r.solids.push({ x, z, w, d, h: 0.78, a: 0, shelter: 'desk', framedDesk })
    const surface = part(x, 0.743, z, w, 0.063, d, top, M.Wood, false, framedDesk)
    if (framedDesk) {
      surface.profile = 'typingDesk'
      return
    }
    part(x, 0.697, z, w - 0.045, 0.035, d - 0.045, ink)
    for (const dx of [-1, 1])
      for (const dz of [-1, 1])
        part(x + dx * (w / 2 - 0.097), 0.35, z + dz * (d / 2 - 0.097), 0.062, 0.7, 0.062, ink)
  }
  function paper(x: number, z: number, y = 0.779) {
    const angle = rng() * 0.55 - 0.275
    part(x, y, z, 0.214, 0.004, 0.3, 0xe7e4d6, M.Plastic, false, true, angle)
    for (let i = 0; i < 6; i++) {
      const k = i * 0.019 - 0.11
      part(
        x + Math.sin(angle) * k,
        y + 0.0026,
        z + Math.cos(angle) * k,
        0.146 * rng() + 0.026,
        0.001,
        0.005,
        0x84857a,
        M.Plastic,
        false,
        true,
        angle,
      )
    }
  }
  function seat(x: number, z: number, s: number, c = 0x57635e) {
    const first = r.boxes.length
    visitorChair(r, x, z, s, c)
    const chair = loose(r, first, 'visitor', x, 0, z)
    chair.yaw = (-s * Math.PI) / 2
  }
  function cabinet(x: number, z: number, face: number) {
    files(r, x, z, face, plan === 'records' && Math.abs(z - 5.47) < 0.01)
  }
  function notice(x: number, z: number, dir: number) {
    part(x, 1.56, z, 2.64, 1.37, 0.079, wood, M.Wood)
    part(x, 1.56, z + 0.048 * dir, 2.57, 1.3, 0.032, 0xccd4cb, M.Plastic)
    part(x, 0.94, z + 0.089 * dir, 2.58, 0.038, 0.092, ink)
    // A faint erased diagram and a few dots of dry marker.
    for (let j = 0; j < 7; j++) {
      const u = x - 0.83 + 0.212 * j
      part(u, 1.69 + 0.071 * Math.sin(j * 2), z + dir * 0.066, 0.134, 0.012, 0.002, 0x747e76)
      part(u, 1.59, z + dir * 0.066, 0.06, 0.007, 0.002, 0x868e87)
    }
    for (let j = 0; j < 3; j++)
      tube(
        x - 0.67 + j * 0.19,
        0.976,
        z + 0.103 * dir,
        0.026,
        0.13,
        [ink, 0x804433, 0x374e62][j],
        'x',
      )
  }
  function light(x: number, z: number, power: number) {
    housing(r, x, z, h, h - 0.1145, 1.19, 0.323, true)
    for (const d of [-1, 1])
      glow(
        x,
        h - 0.103,
        z + d * 0.092,
        1.19,
        0.023,
        0.139,
        power / 2,
        0xe4f6ed,
        rng() < 0.19 ? 2.3 : 0,
      )
  }
  if (plan === 'records') {
    for (const x of [a, b]) {
      const face = x > 6 ? -1 : 1
      for (let n = 0; n < 3; n++) {
        const k = 3.02 + n * 2.85
        for (const dz of [-0.4, 0.4]) cabinet(x, k + dz, face)
        if (n === 1 || (n === 2 && rng() < 0.5)) {
          for (let i = 0; i < 7; i++)
            part(x, 1.7, zOffset(k, i), 0.41, 0.032, 0.125, i % 3 ? 0xbe995c : 0x977449, M.Wood)
        }
      }
    }
    function zOffset(k: number, i: number) {
      return k - 0.48 + i * 0.14
    }
    panel(a + side * 0.485, 5.98, 0.18, 8.66, h, 0xb8b9ac)
  } else if (plan === 'boardroom') {
    table(a, 6, 1.43, 5.06)
    panel(a, 1.61, 3.67, 0.21)
    notice(a, 1.75, 1)
    for (const v of [-1, 1])
      for (let i = -2; i < 3; i++) {
        const z = 6 + i * 0.97
        if (rng() < 0.87) seat(a + v * (0.947 + rng() * 0.108), z, v)
        if (rng() < 0.46) paper(a + v * 0.44, z)
      }
    r.solids.push({ x: a, z: 6, mobile: 0, w: 2.65, d: 5.06, h: 0.89, a: 0 })
    panel(b, 6, 0.2, 6.8, h, 0xb3af9e, 0.14 * side)
    for (const z of [4.2, 6, 7.8]) light(a, z, 1.19)
  } else if (plan === 'waiting') {
    for (const [x, z] of [
      [a, 4.31],
      [b, 7.85],
    ]) {
      panel(x, z, 3.46, 0.22, 1.41, 0x75857c)
      const dir = x === a ? 1 : -1
      for (let n = 0; n < 4; n++) {
        seat(x + dir * 0.72, z + dir * (1.28 + n * 0.603), dir, 0x805446)
      }
      r.solids.push({
        x: x + dir * 0.72,
        z: z + dir * 2.185,
        mobile: 0,
        w: 0.56,
        d: 2.36,
        a: 0,
        h: 0.95,
      })
    }
    panel(a, 2.36, 0.29, 2.34)
    panel(b, 9.59, 0.29, 2.06)
  } else if (plan === 'typing') {
    for (let n = 0; n < 3; n++) {
      const x = n === 1 ? b : a,
        z = 2.7 + n * 3.15
      table(x, z, 2.65, 1.13, almond)
      panel(x, z - 0.65, 2.76, 0.112, 1.49, 0x818b84)
      for (const v of [-1, 1]) {
        const u = x + 0.702 * v
        terminal(r, u, z, white)
      }
      light(x, z + 0.43, 0.81)
    }
  } else if (plan === 'stripped') {
    for (const v of [-1, 1]) {
      const z = v === 1 ? 7.88 : 3.56
      panel(a, z, 0.45, 0.45)
      panel(b, 12 - z, 2.68, 0.193, h, 0xd1c7ad, v * 0.37)
      part(6, h - 0.155, z, 11.79, 0.31, 0.398, 0xb5b49f, M.Ceiling, false, false)
    }
    for (let i = 0; i < 8; i++) {
      const z = 2.5 + i * 0.94
      part(a, 0.006, z, 2.31, 0.008, 0.032, 0x696253, M.Carpet)
    }
  } else if (plan === 'receiving') {
    panel(a, 6, 1.34, 6.35, 1.054, 0x688077)
    panel(b, 3.16, 3.43, 0.28)
    notice(b, 3.33, 1)
    for (let i = 0; i < 4; i++) paper(a, 4.58 + i * 0.36, 1.103)
    for (let i = 0; i < 4; i++) cabinet(b + side * 0.71, 5.24 + i * 0.8, side)
    for (let j = -2; j <= 2; j++)
      part(a - side * 0.682, 0.54, 6 + j * 1.21, 0.032, 0.91, 0.037, 0x43463d)
  } else {
    panel(a, 1.52, 3.52, 0.18)
    notice(a, 1.66, 1)
    for (const x of [a, b])
      for (const z of [3.54, 5.93, 8.32]) {
        if (x === b && rng() < 0.48) continue
        table(x, z, 2.62, 0.75, 0xa48a66)
        paper(x + 0.34, z)
        part(x - 0.72, 0.841, z, 0.26, 0.128, 0.314, ink, M.Fabric)
      }
  }
  const lamps = plan === 'stripped' ? [2.08, 6.23, 9.77] : [2.93, 8.9]
  for (const z of lamps) light(6 + rng() * 0.6 - 0.3, z, 1.04 + rng() * 0.59)
  if (plan !== 'typing' && plan !== 'boardroom') light(a, 6, 0.77)
  if (rng() < 0.61) {
    const u = 2 + rng() * 8,
      v = 2 + rng() * 8
    for (let j = 0; j < 2 + rng() * 5; j++)
      paper(u + 1.47 * (rng() - 0.5), v + 2.1 * (rng() - 0.5), 0.005 + j * 0.002)
  }
  // Turn whole suites together, including their lamps and collision shapes.
  // The central column stays unobstructed for long walks from the lobby.
  if (r.x !== 0 && rng() < 0.53) {
    for (const spec of r.loose ?? []) {
      const x = spec.x - 12 * r.x
      spec.x = spec.z - 12 * r.z + 12 * r.x
      spec.z = 12 - x + 12 * r.z
      spec.yaw = (spec.yaw ?? 0) + Math.PI / 2
    }
    const items = new Set([
      ...r.boxes.slice(firstBox),
      ...r.solids.slice(firstSolid),
      ...r.lamps.slice(firstLamp),
    ])
    for (const p of items) {
      const x = p.x
      p.x = p.z
      p.z = 12 - x
      if ('a' in p) p.a += Math.PI / 2
    }
  }
  return true
}
