import { exitSites } from '../exitSites'
import { hash, M, SIZE } from '../types'

// Each 18-cell district owns its complete footprint. All storeys reserve
// the same cells so a shaft can never be removed at only one end.
export function hallAt(seed: number, i: number, j: number) {
  if (i >= -6 && i <= 6) return
  const east = i > 0
  const u = Math.floor(((east ? i : -i - 1) - 6) / 18),
    v = Math.floor((j + 9) / 18)
  const id = hash(seed ^ 0x897a, east ? u : -1 - u, v)
  if (id % 8 !== 0) return
  const w = 5 + ((id >>> 4) % 13),
    d = 5 + ((id >>> 13) % 13)
  const edge = 7 + u * 18 + ((id >>> 8) % (18 - w))
  const x = east ? edge : -edge - w,
    z = v * 18 - 8 + ((id >>> 19) % (18 - d))
  if (i < x || i >= x + w || j < z || j >= z + d) return
  // Preserve the original settlement, including the first transfer districts.
  if (x < 13 && x + w > -13 && z < 13 && z + d > -13) return
  // Keep every possible rare exit and the wall on which it is mounted.
  if (x <= 28 && x + w >= -28 && z <= 28 && z + d >= -28) {
    for (const { i, j } of exitSites(seed)) {
      const dx = i - x,
        dz = j - z
      if (dx >= -2 && dx <= w + 1 && dz >= -2 && dz <= d + 1) return
    }
  }
  return {
    x,
    z,
    w,
    d,
    id,
    h: 3 + ((id >>> 7) % 301) * 0.01,
    layout: (id >>> 17) % 3,
    light: (id >>> 22) % 3,
  }
}
export type Hall = NonNullable<ReturnType<typeof hallAt>>
export function findHall(seed: number, large = false) {
  for (let n = 0; ; n++) {
    for (let v = -n; v <= n; v++)
      for (let u = -n - 1; u <= n; u++) {
        if (Math.max(Math.abs(v), u < 0 ? -u - 1 : u) !== n) continue
        const x = u >= 0 ? 7 + 18 * u : -8 + 18 * (u + 1)
        for (let k = 0; k < 17; k++)
          for (let j = -8; j <= 8; j++) {
            const a = hallAt(seed, x + (u >= 0 ? k : -k), v * 18 + j)
            if (a && (!large || (a.w === 17 && a.d === 17))) return a
            if (a) break
          }
      }
  }
}
export const entrance = (a: Hall) => ({
  x: (a.x + Math.floor(a.w / 2) + 0.5) * SIZE,
  z: (a.z + a.d) * SIZE - 1.1,
})
export function borders(a: Hall, i: number, j: number) {
  const x = i - a.x,
    z = j - a.z
  const sides = [] as { side: number; gap: number }[]
  for (const [side, edge, k, n] of [
    [0, z, x, a.w],
    [1, a.w - x - 1, z, a.d],
    [2, a.d - z - 1, x, a.w],
    [3, x, z, a.d],
  ]) {
    if (edge !== 0) continue
    const center = Math.floor(n / 2)
    const exit = (k - center) % 4 === 0 && k > 0 && k < n - 1
    sides.push({
      side,
      gap: exit ? (side === 2 && k === center ? 3.6 : hash(a.id, k, side) % 2 ? 1.34 : 4.6) : 0,
    })
  }
  return sides
}
export function fixture(a: Hall, i: number, j: number) {
  const u = i - a.x,
    v = j - a.z
  const shelter =
    (u % 3 === 1 || (u === a.w - 1 && u % 3 === 0)) &&
    (v % 3 === 1 || (v === a.d - 1 && v % 3 === 0))
  return {
    shelter,
    column: a.layout === 1,
    partition: a.layout === 2 && v % 4 === 2 && u % 3 === 0,
  }
}
// Floor, wall, trim and luminaire finish. Neutral carpet is the fallback.
export const reference = [M.Carpet, 0x435060, M.Fabric, 0xe5e0ca, 0x686745, 0xfff6da] as const
export const surfaces: readonly (readonly [M, number, M, number, number, number])[] = [
  [M.Carpet, 0xad9658, M.Paper, 0xffe17c, 0x5a4127, 0xfff8c2],
  [M.Water, 0x50bce4, M.Tile, 0xe1f5f6, 0x36859b, 0xa6edff],
  reference,
  [M.Concrete, 0x7a8085, M.Concrete, 0x919495, 0xeaa329, 0xdceaff],
  [M.Concrete, 0x939288, M.Concrete, 0x93918b, 0x6c635b, 0xc7d8ff],
  [M.Metal, 0x69584b, M.Concrete, 0x876852, 0x46342e, 0xffb464],
  [M.Concrete, 0x716964, M.Brick, 0xbb6950, 0x413831, 0xadfec4],
  [M.Carpet, 0x837970, M.Fabric, 0xd0c9b8, 0x655146, 0xffebcd],
  [M.Brocade, 0xa33836, M.Brocade, 0xbf895b, 0x4d2519, 0xffac67],
  [M.Concrete, 0x53524b, M.Concrete, 0x666456, 0x34322a, 0x777777],
  [M.Asphalt, 0x565867, M.Concrete, 0xb2b5c0, 0x565363, 0xb9d3ff],
  [M.Wood, 0xb77748, M.Fabric, 0x386578, 0x692133, 0xffcf84],
]

export const finishes: Partial<
  Record<import('../sublevels').Sublevel['key'], (typeof surfaces)[number]>
> = {
  ice: [M.Ice, 0xb4d8de, M.Paper, 0xd4d5b4, 0x837553, 0xe5fbff],
  records: [M.Carpet, 0x595747, M.Fabric, 0xb0a569, 0x58513c, 0xffedba],
  park: [M.Concrete, 0x536070, M.Concrete, 0x858e99, 0x4778bb, 0xc2eaff],
  garden: [M.Concrete, 0x7f8269, M.Concrete, 0xadb08f, 0x45533e, 0xe5f3bb],
  locked: [M.Metal, 0x616866, M.Metal, 0x697775, 0x69302b, 0xeeffe8],
  electro: [M.Asphalt, 0x4b4851, M.Brick, 0x925453, 0x343449, 0xccbcff],
  window: [M.Carpet, 0x685b50, M.Wood, 0x986c50, 0x493827, 0xffae6f],
  library: [M.Wood, 0x856248, M.Wood, 0x946442, 0x462918, 0xffda93],
  snack: [M.Tile, 0xc2b596, M.Tile, 0xf2e4bc, 0x9e3d29, 0xffe7be],
  mill: [M.Concrete, 0x7c7369, M.Brick, 0x964e3b, 0x564641, 0xffcb90],
}
export function lobbyAt(seed: number, cx: number, cz: number) {
  for (let side = 0; side < 4; side++) {
    const i = cx + (side === 1 ? -1 : side === 3 ? 1 : 0)
    const j = cz + (side === 2 ? -1 : side === 0 ? 1 : 0)
    const a = hallAt(seed, i, j)
    if (a && borders(a, i, j).some((b) => b.gap && b.side === side)) return true
  }
  return false
}
export const reserved = (seed: number, x: number, z: number) =>
  !!hallAt(seed, x, z) || lobbyAt(seed, x, z)
