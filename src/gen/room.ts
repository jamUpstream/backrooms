import { reservedExit } from './exitSites'
import { ajar, graffiti, remnants } from './remnants'
import { fitCover } from './cover'
import { hallAt, lobbyAt } from './halls/layout'
import { gallery } from './halls/room'
import { overhead } from './services'
import { builder } from './build'
import { sublevel } from './sublevels'
import { sectionRoom } from './sections'
import { well, wetLevels } from '../water/layout'
import { excavate } from '../water/build'
import { basin } from './pool'
import { annex } from './annex'
import { misplaced } from './misplaced'
import { officeHall } from './office'
import { yellow } from './yellow'
import { wing, sectionPattern } from './routes'
import { dress, keys } from './dressing'
import { M, type Room, type Box, type Rect, random, hash, type Level, SIZE } from './types'
import { ceiling, passageAt, floorSeed, pit } from './routes'
import { openPit } from './routes'
import { utilityPit } from './utilityPit'
import { stairPit } from './pit'
import { passage } from './portals'
import { environment } from './levels'
export function room(root: number, cx = 0, cz = 0, level: Level = 0, storey = 0) {
  const seed = floorSeed(root, storey)
  const area = sublevel(level, storey)
  const skyline = area?.key === 'electro'
  const frozen = area?.key === 'ice'
  const pool = level === 1,
    office = level === 2,
    garage = level === 3
  const section = level === 0 ? wing(seed, cx, cz) : 'classic'
  const keepSite = !level && !storey && reservedExit(root, cx, cz)
  const entry = !level && !cx && !cz && seed === 2417
  const wallMap =
    section === 'manila'
      ? M.Plastic
      : [
          M.Paper,
          M.Tile,
          M.Fabric,
          M.Concrete,
          M.Concrete,
          M.Concrete,
          M.Brick,
          M.Plastic,
          M.Brocade,
          M.Concrete,
          M.Brick,
        ][level]
  const wallColor =
    section === 'manila'
      ? 0xe8c597
      : [
          0xffe77b, 0xf3fffa, 0xb6b5aa, 0xa8a6a2, 0xaaa595, 0x876f5e, 0xd39276, 0xddd8ba, 0xe9af75,
          0x93979a, 0xb0a296,
        ][level]
  const hall = hallAt(root, cx, cz)
  const heightAt = (x: number, z: number) => {
    const base = ceiling(seed, x, z, level)
    if (!area || passageAt(root, x, z, level, storey) || (level < 4 && pit(seed, x, z))) return base
    const extra = (hash(seed ^ 0xa23, x, z) % 5) * 0.19
    switch (area.key) {
      case 'sun':
        return 5.3 + extra
      case 'arcade':
        return 5.7 + extra
      case 'deep':
        return 3.16 + extra
      case 'red':
        return 4.11 + extra
      case 'library':
        return 3.93 + extra
      case 'snack':
        return 3.38 + extra
      default:
        return base
    }
  }
  const h = heightAt(cx, cz),
    rng = random(hash(seed, cx, cz))
  const r: Room = {
    x: cx,
    z: cz,
    h,
    level,
    storey,
    cuts: [],
    solids: [],
    boxes: [],
    lamps: [],
  }
  if (hall) {
    gallery(r, hall, [
      heightAt(cx, cz - 1),
      heightAt(cx + 1, cz),
      heightAt(cx, cz + 1),
      heightAt(cx - 1, cz),
    ])
    fitCover(r, seed)
    if (pool) basin(r, root)
    for (const b of new Set([...r.boxes, ...r.lamps, ...r.solids, ...r.cuts])) {
      b.x += cx * SIZE
      b.z += cz * SIZE
    }
    return r
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    height: number,
    d: number,
    m: M,
    color: number,
    a = 0,
    detail = false,
  ) {
    const b: Box = { x, y, z, w, h: height, d, m, color, a, detail }
    r.boxes.push(b)
    return b
  }
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    height: number,
    d: number,
    color: number,
    m = M.Plastic,
    a = 0,
  ) {
    return box(x, y, z, w, height, d, m, color, a, true)
  }
  box(
    6,
    0,
    6,
    12,
    0,
    12,
    [
      M.Carpet,
      M.Water,
      M.Carpet,
      M.Concrete,
      M.Concrete,
      M.Metal,
      M.Concrete,
      M.Carpet,
      M.Brocade,
      M.Concrete,
      M.Asphalt,
    ][level],
    [
      0xbca973, 0x46b7cd, 0x6e7479, 0x85827d, 0x9b9e98, 0xaba39a, 0x9b9183, 0x74948c, 0xba4243,
      0x818078, 0x878985,
    ][level],
  )
  if (frozen || area?.key === 'snack') {
    r.boxes[0].m = frozen ? M.Ice : M.Tile
    r.boxes[0].color = frozen ? 0xa5c1c9 : 0xe3d7c9
  }
  const bay = passageAt(root, cx, cz, level, storey)
  if (level !== 10 && (!skyline || bay))
    box(
      6,
      h,
      6,
      12,
      0,
      12,
      pool ? M.Tile : garage || [4, 5, 6, 9].includes(level) ? M.Concrete : M.Ceiling,
      [
        0xe1daba, 0xffffff, 0xf4f3ed, 0x98958e, 0x9b9896, 0x8c8172, 0x776c68, 0xded4c9, 0xd7b17d,
        0x65636e,
      ][level],
    )
  function wall(x: number, z: number, w: number, d: number, a = 0, high = h) {
    r.solids.push(box(x, high / 2, z, w, high, d, wallMap, wallColor, a))
    if (level >= 4) return
    if (pool) {
      part(x, 0.16, z, w + 0.009, 0.081, d + 0.009, 0x3e889a, M.Tile, a)
      return
    }
    if (garage) {
      part(x, 0.88, z, w + 0.009, 0.23, d + 0.009, 0xeeb331, M.Concrete, a)
      return
    }
    part(x, 0.054, z, w + 0.032, 0.108, d + 0.032, office ? 0x363739 : 0x684d31, M.Plastic, a)
    part(x, 0.112, z, w + 0.035, 0.009, d + 0.035, office ? 0x55565a : 0x886f42, M.Plastic, a)
    part(x, high - 0.021, z, w + 0.024, 0.04, d + 0.024, 0xb5ad87, M.Metal, a)
    if (w > 2.3 && !a && rng() < 0.54) {
      const ox = x + w * 0.24,
        oz = z + d / 2 + 0.007
      part(ox, 0.33, oz, 0.082, 0.127, 0.014, 0xffedc5)
      for (const shift of [-0.025, 0.025]) {
        part(ox, 0.33 + shift, oz + 0.008, 0.04, 0.033, 0.006, 0xbeb493)
        for (const side of [-0.008, 0.008])
          part(ox + side, 0.332 + shift, oz + 0.012, 0.004, 0.013, 0.003, 0x211d12)
        part(ox, 0.32 + shift, oz + 0.012, 0.006, 0.005, 0.003, 0x211d12)
      }
    }
  }
  const sump = well(root, level, storey, cx, cz)
  const lobby = lobbyAt(root, cx, cz)
  const sink = !lobby && level < 4 && pit(seed, cx, cz)
  // North and west edges belong to this cell. Keep an open ring inside all four edges.
  function boundary(west: boolean) {
    const other = heightAt(cx - Number(west), cz - Number(!west))
    const high = Math.max(other, h),
      low = Math.min(other, h)
    const nextWing = level === 0 ? wing(seed, cx - Number(west), cz - Number(!west)) : 'classic'
    const wide =
      entry ||
      section === 'atrium' ||
      nextWing === 'atrium' ||
      section === 'colonnade' ||
      nextWing === 'colonnade'
    const curved =
      !wide &&
      level < 4 &&
      !garage &&
      ((bay && !west) || hash(seed ^ (west ? 129 : 83), cx, cz) % 10 < (pool ? 6 : 2))
    const framed = !wide && level < 4 && !curved && !pool && !garage && rng() < 0.24
    const gap = wide
      ? 5.08 + rng() * 2.91
      : level === 5
        ? 1.62
        : level === 8
          ? 2.6
          : level >= 4
            ? 3.5 + rng() * 5
            : curved
              ? 2.1 + rng() * 1.8
              : garage
                ? 6 + rng() * 3
                : framed
                  ? 1.24
                  : 1.65 + rng() * 7.6
    // Keep the original random draw even when aligning an opening. This wall
    // can belong to the dry neighbour across the steps, in either load order.
    const offset =
      (rng() - 0.5) * (west || cx !== 0 ? Math.min(5, 10 - gap) : Math.min(10 - gap, gap - 0.96))
    const facesBasin =
      sump ||
      (wetLevels.includes(level) &&
        well(root, level, storey, cx - Number(west), cz - Number(!west)))
    const center = facesBasin ? 6 : 6 + offset
    const left = center - gap / 2,
      right = center + gap / 2
    const start = west ? 0.1 : 0
    if (west) {
      wall(0, (left + start) / 2, 0.2, left - start, 0, high)
      wall(0, (right + 12 - start) / 2, 0.2, 12 - start - right, 0, high)
    } else {
      wall(left / 2, 0, left, 0.2, 0, high)
      wall((right + 12) / 2, 0, 12 - right, 0.2, 0, high)
    }
    const top = curved
      ? 1.99
      : framed
        ? 2.12
        : Math.min(
            low - (wide ? 0.18 : 0.09),
            section === 'atrium' || nextWing === 'atrium' ? 2.84 : low,
          )
    const header = box(
      west ? 0 : center,
      (top + high) / 2,
      west ? center : 0,
      west ? 0.2 : gap,
      high - top,
      west ? gap : 0.2,
      wallMap,
      wallColor,
    )
    // A reveal covers the ends of the header without coincident trim faces.
    if (!curved && !framed && level === 0) {
      part(
        west ? 0 : center,
        top - 0.021,
        west ? center : 0,
        west ? 0.236 : gap - 0.004,
        0.042,
        west ? gap - 0.004 : 0.236,
        0xb29458,
        M.Wood,
      )
    }
    if (curved) header.arch = Math.min(low - 2.11, gap * 0.49)
    if (framed) {
      const code = hash(seed ^ (west ? 0x461 : 0x716), cx, cz)
      if (
        !keepSite &&
        (cx || cz) &&
        !lobby &&
        !bay &&
        !sink &&
        !area &&
        section === 'classic' &&
        (west || left < 5.43 || left > 6.38) &&
        code % 10 < 5
      )
        ajar(r, west, left, code)
      for (const edge of [left, right]) {
        part(
          west ? 0 : edge,
          1.03275,
          west ? edge : 0,
          west ? 0.255 : 0.086,
          2.0655,
          west ? 0.086 : 0.255,
          office ? 0x777779 : 0x967949,
        )
      }
      part(
        west ? 0 : center,
        2.109,
        west ? center : 0,
        west ? 0.266 : gap + 0.09,
        0.087,
        west ? gap + 0.09 : 0.266,
        office ? 0x777779 : 0x967949,
      )
    }
    if (level < 4 && !garage && !pool && !west && left > 2.1 && rng() < 0.105) {
      const x = left * 0.5
      const wood = office ? 0x886b51 : 0x9d7247
      part(x, 1.055, 0.113, 1.069, 2.11, 0.029, 0x30231a, M.Wood)
      for (const edge of [-1, 1]) {
        part(x + edge * 0.503, 1.023, 0.142, 0.074, 2.046, 0.059, 0x785235, M.Wood)
        part(x + edge * 0.484, 1.023, 0.174, 0.012, 2.046, 0.009, wood, M.Wood)
      }
      part(x, 2.085, 0.142, 1.081, 0.078, 0.059, 0x785235, M.Wood)
      part(x, 2.067, 0.174, 1.003, 0.013, 0.009, wood, M.Wood)
      const leaf = r.boxes.length
      part(x, 1.022, 0.1475, 0.913, 2.024, 0.022, wood, M.Wood)
      for (const side of [-1, 1]) {
        part(x + side * 0.401, 1.022, 0.16, 0.012, 1.906, 0.005, 0x67492b, M.Wood)
        part(x, 1.022 + side * 0.95, 0.16, 0.814, 0.012, 0.005, 0x67492b, M.Wood)
      }
      part(x, 0.109, 0.161, 0.87, 0.155, 0.005, 0x81755c, M.Metal)
      part(x + 0.352, 0.974, 0.166, 0.055, 0.19, 0.013, 0x887457, M.Metal)
      part(x + 0.352, 1.006, 0.192, 0.028, 0.031, 0.045, 0xb59861, M.Metal)
      part(x + 0.298, 1.006, 0.214, 0.136, 0.022, 0.022, 0xe2bd73, M.Metal)
      part(x + 0.352, 0.93, 0.175, 0.013, 0.023, 0.007, 0x231e18, M.Metal)
      for (const b of r.boxes.slice(leaf)) b.hinge = x - 0.46
      for (const y of [0.22, 1.03, 1.84]) {
        const pin = part(x - 0.46, y, 0.173, 0.018, 0.018, 0.11, 0xb9965e, M.Metal)
        pin.pitch = Math.PI / 2
        pin.round = true
      }
    }
  }
  if (level !== 10 && level !== 4 && !skyline) {
    for (const west of [false, true]) {
      const count = r.boxes.length,
        obstacles = r.solids.length
      // Consume the original RNG sequence even when the hall owns this wall.
      boundary(west)
      if (hallAt(root, cx - Number(west), cz - Number(!west))) {
        r.boxes.length = count
        r.solids.length = obstacles
      }
    }
  }
  if (sump) {
    excavate(r, sump)
    for (const b of new Set([...r.boxes, ...r.solids, ...r.lamps])) {
      b.x += cx * SIZE
      b.z += cz * SIZE
    }
    return r
  }
  const layout = ((cx + cz) & 1) * 3 + Math.floor(rng() * 3)
  if (bay) passage(r, bay, wallMap, wallColor)
  const alternateOffice = !bay && !sink && office && (cx !== 0 || cz !== 0) && layout % 3 === 1
  // Keep transition cells intact, and interleave parent rooms with the themed halls.
  const voidBay = level === 0 ? undefined : openPit(root, cx, cz, level, storey)
  const themed =
    !lobby &&
    !voidBay &&
    area &&
    !bay &&
    !sink &&
    section === 'classic' &&
    sectionPattern(area, seed, cx, cz)
  const vestibule = lobby
  const furnished =
    vestibule ||
    voidBay ||
    themed ||
    (!bay && !sink && section === 'classic' && !keepSite && remnants(r, seed)) ||
    (!bay && !sink && (level === 7 || alternateOffice ? officeHall(r, seed) : annex(r, seed)))
  if (vestibule) {
    const { part, glow, tube } = builder(r)
    const outdoor = level === 10 || skyline
    if (outdoor) part(6, 3.58, 6, 12, 0.18, 12, 0x585863, M.Concrete, false, false)
    const y = outdoor ? 3.48 : h - 0.02
    for (const x of [3, 9])
      for (const z of [3, 9]) {
        part(x, y - 0.062, z, 1.36, 0.129, 0.395, 0x54514a)
        if (level !== 9)
          glow(x, y - 0.14, z, 1.24, 0.04, 0.34, 2.95, level === 1 ? 0x96dbff : 0xfff3cb)
        for (const t of [-0.54, 0.54]) tube(x + t, y - 0.145, z, 0.014, 0.381, 0x6c6961)
        if (outdoor) part(x, y / 2, z, 0.29, y, 0.29, 0x39383d, M.Metal, true, false)
      }
  } else if (voidBay) utilityPit(r, voidBay)
  else if (themed) {
    const firstBox = r.boxes.length,
      firstSolid = r.solids.length
    sectionRoom(r, seed, area)
    // Turn stacks, counters and cabinets across the axis in side rooms.
    // Keep the main north-south aisle clear for every seed.
    if (
      cx !== 0 &&
      ['library', 'window', 'locked', 'snack', 'records', 'ice', 'garden'].includes(area.key) &&
      hash(seed ^ 0x362, cx, cz) % 2
    ) {
      // A stool's narrow collision post is separate from its rendered tubes.
      for (const b of new Set([...r.boxes.slice(firstBox), ...r.solids.slice(firstSolid)])) {
        const x = b.x
        b.x = b.z
        b.z = SIZE - x
        b.a += Math.PI / 2
      }
      for (const lamp of r.lamps) {
        const x = lamp.x
        lamp.x = lamp.z
        lamp.z = SIZE - x
      }
    }
  } else if (furnished) {
    // The themed layout supplies its own partitions and luminaires.
  } else if (level >= 4) {
    const west = hallAt(root, cx - 1, cz),
      east = hallAt(root, cx + 1, cz)
    environment(r, level, rng, !!bay, wall, west && east ? 2 : west ? -1 : east ? 1 : 0)
    if (skyline && bay) {
      // The electrical room wall supports a canopy with the normal portal cuts.
      for (const sign of [-1, 1]) {
        part(6, h - 0.066, 6 + sign * 5.91, 12, 0.18, 0.18, 0x373c40, M.Metal)
        part(6 + sign * 5.91, h - 0.066, 6, 0.18, 0.18, 11.82, 0x373c40, M.Metal)
        part(6, h - 0.074, 6 + sign * 3.26, 11.91, 0.15, 0.15, 0x555c61, M.Metal)
      }
    }
  } else if (bay) {
    if (!pool) wall(9, 5, 1.2, 4.38)
  } else if (sink) {
    stairPit(r, level)
    if (!level && !cx && !cz && !storey) {
      wall(8.37, 5.95, 3.1, 0.24)
      const credit = r.solids[r.solids.length - 1] as Box
      credit.print = { layer: 1, width: 2.95, y: 1.54 }
    } else wall(9, 6, 0.72, 2.7)
  } else if (section !== 'classic') {
    yellow(r, section, seed)
  } else if (!level && !cx && !cz && !storey) {
    const variation = entry ? 0 : (hash(seed, 71, 33) % 100) * 0.01
    wall(3.43 - variation, 6.03 + variation, 0.72 + variation, 0.84)
    wall(8.98, 7.4, 0.24, 3.73)
    wall(2.39 + variation, 2.46, 2.14 + variation, 0.22)
    wall(8.5, 2.63, 3.45, 0.2)
    const credit = r.solids[r.solids.length - 1] as Box
    credit.print = { layer: 1, width: 3.25, y: 1.54, shift: -0.102 }
  } else if (garage) {
    for (const x of [2.2 + rng(), 8.9 + rng()]) {
      wall(x, 6, 0.59, 0.68)
      part(x, h - 0.105, 6, 0.44, 0.21, 11.79, 0x84817e, M.Concrete)
    }
    for (const z of [1.2, 3.6, 6, 8.4, 10.8])
      for (const x of [2.2, 9.8]) {
        part(x, 0.002, z, 4.1, 0.004, 0.096, 0xf2d68a, M.Concrete)
      }
    for (const x of [0.29, 11.71]) part(x, 0.002, 6, 0.087, 0.004, 9.6, 0xedcd84, M.Concrete)
    for (const x of [4.18, 4.42, 7.2]) {
      overhead(r, x, h - 0.102, 0.084, x === 7.2 ? 0xa43223 : 0x99928a)
      for (const z of [1.5, 4.5, 7.5, 10.5]) {
        part(x, h - 0.084, z, 0.095, 0.16, 0.038, 0x444544, M.Metal)
        part(x, h - 0.102, z + 0.07, 0.117, 0.117, 0.076, 0x59534e, M.Metal).round = true
      }
    }
    for (const z of [0, 3, 6, 9]) part(4.9, h - 0.06, z, 0.037, 0.12, 0.045, 0x39342d, M.Metal)
    for (let i = 0; i < 30; i++) {
      const z = 0.2 + i * 0.4
      const sag = (pos: number) => 0.076 * Math.abs(Math.sin((pos * Math.PI) / 3))
      const drop = sag(z + 0.2) - sag(z - 0.2)
      const cable = part(
        4.9,
        h - 0.102 - (sag(z - 0.2) + sag(z + 0.2)) / 2,
        z,
        0.023,
        0.023,
        Math.hypot(0.404, drop),
        0x1e1e1d,
        M.Plastic,
      )
      cable.pitch = Math.atan2(drop, 0.4)
      cable.round = true
    }
  } else if (office && layout !== 4) {
    for (const x of [3.1, 8.9])
      for (const z of [3.2, 8.8]) {
        const first = r.boxes.length,
          firstSolid = r.solids.length
        const fabric = rng() < 0.54 ? 0x797e81 : 0x747c75
        for (const offset of [-1.22, 1.22]) {
          r.solids.push(box(x + offset, 0.758, z, 0.076, 1.516, 2.58, M.Fabric, fabric))
          part(x + offset, 1.524, z, 0.081, 0.029, 2.61, 0x444449, M.Metal)
          for (const side of [-1.26, 1.26])
            part(x + offset, 0.756, z + side, 0.081, 1.512, 0.068, 0x444449, M.Metal)
        }
        r.solids.push(box(x, 0.758, z - 1.24, 2.37, 1.516, 0.08, M.Fabric, fabric))
        part(x, 1.524, z - 1.24, 2.418, 0.029, 0.085, 0x55595a, M.Metal)
        const desk = box(x, 0.754, z - 0.76, 2.36, 0.058, 0.88, M.Plastic, 0xb8b4a9)
        const opening: Rect = {
          ...desk,
          h: 0.78,
          shelter: 'desk',
          deskFront: 1,
        }
        r.solids.push(opening)
        desk.profile = 'cubicleTop'
        desk.detail = true
        const pedestals = [-0.96, 0.96].map((dx) =>
          part(x + dx, 0.3625, z - 0.8, 0.32, 0.725, 0.73, 0x878884, M.Metal),
        )
        for (const b of pedestals) b.profile = 'pedestal'
        part(x, 0.798, z - 0.96, 0.32, 0.031, 0.23, 0x282727)
        part(x, 0.896, z - 0.99, 0.064, 0.2, 0.072, 0x1e1e21)
        part(x, 1.154, z - 0.936, 0.64, 0.38, 0.064, 0x1e2020)
        for (const side of [-1, 1]) {
          part(x + side * 0.273, 1.16, z - 0.975, 0.044, 0.31, 0.017, 0x3e3f40, M.Plastic)
        }
        part(x + 0.273, 0.973, z - 0.899, 0.024, 0.009, 0.008, 0x967862)
        part(x, 1.162, z - 0.902, 0.595, 0.331, 0.006, 0x070d12, M.Metal)
        for (let i = 0; i < 6; i++)
          part(x + 0.126 + 0.019 * i, 0.974, z - 0.902, 0.013, 0.006, 0.007, 0x606566)
        for (let i = -10; i <= 10; i++)
          part(x + i * 0.019, 1.25, z - 0.97, 0.008, 0.086, 0.005, 0x101010)
        part(x, 1.17, z - 0.976, 0.188, 0.09, 0.008, 0x464548)
        part(x, 0.785, z - 0.73, 0.011, 0.004, 0.242, 0x1b1b1b)
        part(x, 0.808, z - 0.509, 0.451, 0.041, 0.161, 0x262629)
        keys(r, x, 0.833, z - 0.509, 0.42, 0.146, 0x555554)
        if (hash(seed ^ 933, cx * 10 + Math.floor(x), cz * 10 + Math.floor(z)) & 1) {
          opening.deskFront = -1
          desk.a = Math.PI
          for (const b of pedestals) b.a = Math.PI
          for (const b of new Set([...r.boxes.slice(first), ...r.solids.slice(firstSolid)]))
            b.z = 2 * z - b.z
        }
      }
  } else if (layout === 3 && cx !== 0) {
    // A three-sided recess leaves a dead end without cutting the perimeter path.
    const span = 2 + rng() * 4.4,
      z = 3 + rng() * 1.6
    wall(6, z, span + 0.24, 0.24)
    for (const side of [-1, 1]) {
      const length = 2 + rng() * 3.65
      wall(6 + (side * span) / 2, z + 0.12 + length / 2, 0.24, length)
    }
  } else if (layout === 0 || layout === 3) {
    for (const x of [3, 9])
      for (const z of [3, 9]) {
        const w = 0.42 + rng() * 0.68
        wall(x + (rng() - 0.5) * 0.8, z, w, w)
      }
  } else if (layout === 1 || layout === 4) {
    const a = layout === 4 ? 0.21 * (rng() > 0.5 ? -1 : 1) : 0
    for (const side of [-1, 1]) {
      const x = 6 + side * ((cx === 0 && a ? 1.34 : 0.86) + rng() * 2.4)
      wall(x, 6 + (rng() - 0.5) * 1.3, 0.2, 5.6 + rng() * 2, a)
    }
  } else if (cx !== 0 && layout === 2) {
    wall(6, 4.45, 6.5 + rng() * 1.7, 0.245, (rng() - 0.5) * 0.26)
    wall(6, 7.4, 5 + rng() * 3, 0.245)
  } else {
    for (const x of [3.24, 8.76])
      for (const z of [3.1, 8.9]) {
        if (rng() > 0.22) {
          const w = 1.4 + rng() * 2.56
          if (rng() < 0.46) wall(x, z, 0.21, w)
          else wall(x, z, w, 0.21)
        }
      }
  }
  if (level < 4 && !furnished) {
    if (section === 'classic' && !entry && !bay && !sink && !garage && !pool && rng() < 0.073) {
      const x = 1,
        z = 1
      r.solids.push({ x, z, w: 0.5, d: 0.53, h: 0.9, a: 0 })
      for (const dx of [-0.204, 0.204])
        for (const dz of [-0.2, 0.2])
          part(x + dx, 0.21, z + dz, 0.024, 0.42, 0.024, 0x99958a, M.Metal)
      part(x, 0.451, z, 0.48, 0.08, 0.48, 0x79472a, M.Fabric)
      for (const dx of [-0.204, 0.204])
        part(x + dx, 0.61, z - 0.205, 0.024, 0.38, 0.024, 0x898579, M.Metal)
      part(x, 0.791, z - 0.206, 0.48, 0.225, 0.06, 0x79472a, M.Fabric)
    }
    const spaced = rng() < 0.5
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        const x = (spaced ? 1.8 : 2.4) + i * (spaced ? 4.2 : 3.6),
          z = 2.1 + j * (spaced ? 3.6 : 4.2)
        if (
          r.solids.some(
            (b) =>
              (b.h ?? 0) > 2 &&
              Math.abs(x - b.x) < 0.7 + b.w / 2 + (Math.abs(Math.sin(b.a)) * b.d) / 2 &&
              Math.abs(z - b.z) < 0.4 + b.d / 2 + (Math.abs(Math.sin(b.a)) * b.w) / 2,
          )
        )
          continue
        if (section === 'showroom' && (x < 2.9 || x > 9.1)) continue
        if (section === 'atrium' && (i !== 1 || j !== 1)) continue
        if (
          section === 'manila' &&
          r.lamps.some((l) => Math.abs(l.x - x) < 1.27 && Math.abs(l.z - z) < 0.64)
        )
          continue
        if (
          r.cuts.some(
            (c) => Math.abs(c.x - x) < c.w / 2 + 0.65 && Math.abs(c.z - z) < c.d / 2 + 0.32,
          )
        )
          continue
        const power =
          rng() < [0.105, 0.04, 0.26, 0.21][level]
            ? 0
            : (0.76 + rng() * 0.65) * [1.43, 2.1, 1.07, 1.01][level]
        const intensity =
          section === 'blackout'
            ? i === 1 && j === 1
              ? 0.31
              : 0
            : section === 'atrium'
              ? 2.24
              : section === 'shafts'
                ? 1.71
                : section === 'colonnade'
                  ? power * 1.32
                  : (bay && i === 1 ? 1.52 : power) * (!level ? (h / 3.35) ** 1.5 : 1)
        const starting = !level && !cx && !cz && i === 1 && j >= 1
        // Preserve the existing random sequence for the rest of the room.
        const ballast = intensity && rng() < (garage ? 0.34 : 0.12) ? 1 + rng() * 12 : 0
        const phase = starting ? (j === 1 ? 2.36 : 3.51) : ballast
        part(x, h - 0.024, z, 1.2, 0.041, garage ? 0.19 : 0.6, 0xd9d2b9, M.Metal)
        const panel = box(x, h - 0.046, z, 1.141, 0, garage ? 0.15 : 0.54, M.Diffuser, 0xffffff)

        const kelvin =
          [4050, 5450, 4380, 3750][level] + (hash(seed ^ 13, cx * 3 + i, cz * 3 + j) % 241) - 120
        const lumens = Math.round((starting ? Math.max(1.55, intensity) : intensity) * 2550)
        panel.power = lumens / 1870
        const half = garage ? 0.095 : 0.3
        for (const v of [-1, 1]) {
          part(x, h - 0.049, z + v * (half - 0.014), 1.2, 0.014, 0.028, 0xaaa691, M.Metal)
          part(x + v * 0.583, h - 0.05, z, 0.034, 0.019, half * 2, 0x827f73, M.Metal)
          for (const side of [-1, 1])
            part(
              x + v * 0.583,
              h - 0.061,
              z + side * (half - 0.043),
              0.012,
              0.005,
              0.012,
              0x36352d,
              M.Metal,
            )
        }

        panel.phase = phase
        r.lamps.push({
          x,
          y: h - 0.06,
          z,
          power: starting ? lumens / 2550 : intensity,
          phase,
          kelvin,
          lumens,
        })
      }
    if (!garage && !pool && section === 'classic') {
      const x = 5.7,
        z = 1.5
      part(x, h - 0.02, z, 0.57, 0.025, 0.57, 0x615d4e, M.Metal)
      for (let i = 0; i < 11; i++) {
        const w = 0.555 - i * 0.046
        for (const t of [-1, 1]) {
          part(x + (t * w) / 2, h - 0.039, z, 0.018, 0.02, w, 0xbfb79d, M.Metal)
          part(x, h - 0.039, z + (t * w) / 2, w, 0.02, 0.018, 0xbfb79d, M.Metal)
        }
      }
    }
  }
  if (frozen) {
    for (const b of r.boxes) if (b.m === M.Paper) b.color = 0xd4d5b4
  }
  if (area?.key === 'snack' && bay) builder(r).glow(7, h - 0.1, 6, 2, 0.08, 0.9, 2.4)
  if (!vestibule && !themed && !voidBay && !r.scene)
    dress(r, seed, !!bay || !!sink || section !== 'classic')
  const free = !r.scene && !vestibule && !themed && !bay && !sink && !voidBay && !r.cuts.length
  if (!r.scene && !vestibule && !themed && !bay && !sink && !r.cuts.length)
    r.oddity = misplaced(r, seed, root)
  if (!vestibule && !themed && !bay && !sink && !voidBay && section === 'classic') graffiti(r, seed)
  fitCover(r, seed, free)
  if (pool) basin(r, root)
  for (const b of new Set([...r.boxes, ...r.solids, ...r.lamps, ...r.cuts])) {
    b.x += cx * SIZE
    b.z += cz * SIZE
  }
  return r
}
