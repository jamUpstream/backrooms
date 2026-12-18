import { custodial } from './custodial'
import { emergencyEquipment } from './emergency'
import { grille, housing, panelRow } from './ceiling'
import { reservedExit } from './exitSites'
import { blindDoor, doorFrame } from './joinery'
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
import { ceiling, passageAt, floorSeed, pit, STAIRS } from './routes'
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
  function wall(x: number, z: number, w: number, d: number, a = 0, high = h, originalWidth = w) {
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
    if (originalWidth > 2.3 && !a && rng() < 0.54 && w > 2.3) {
      part(x + w * 0.24, 0.33, z + d / 2, 0.082, 0.127, 0.022, 0xffedc5).profile = 'outlet'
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
    const rolledFrame = !wide && level < 4 && !curved && !pool && !garage && rng() < 0.24
    const rolledGap = wide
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
                : rolledFrame
                  ? 1.24
                  : 1.65 + rng() * 7.6
    // Keep the original random draw even when aligning an opening. This wall
    // can belong to the dry neighbour across the steps, in either load order.
    const offset =
      (rng() - 0.5) *
      (west || cx !== 0 ? Math.min(5, 10 - rolledGap) : Math.min(10 - rolledGap, rolledGap - 0.96))
    const facesBasin =
      sump ||
      (wetLevels.includes(level) &&
        well(root, level, storey, cx - Number(west), cz - Number(!west)))
    const original = facesBasin ? 6 : 6 + offset
    const originalLeft = original - rolledGap / 2,
      originalRight = original + rolledGap / 2
    // A straight flight exits north downstairs and south upstairs. The
    // neighbour owns the latter wall. Only widen the opening, keeping the
    // original route clear and any basin entrance centred on its steps.
    const north = !west && passageAt(root, cx, cz - 1, level, storey)
    const landing =
      !west &&
      ((bay?.kind === 'stairs' && bay.side === -1 && !bay.returns) ||
        (north && north.kind === 'stairs' && north.side === 1 && !north.returns))
    const left = landing ? Math.min(originalLeft, 3 - STAIRS.width / 2 - 0.03) : originalLeft
    const right = landing
      ? facesBasin
        ? SIZE - left
        : Math.max(originalRight, 3 + STAIRS.width / 2 + 0.03)
      : originalRight
    const center = landing ? (left + right) / 2 : original
    const gap = landing ? right - left : rolledGap
    const framed = rolledFrame && !landing
    const start = west ? 0.1 : 0
    if (west) {
      wall(0, (left + start) / 2, 0.2, left - start, 0, high)
      wall(0, (right + 12 - start) / 2, 0.2, 12 - start - right, 0, high)
    } else {
      wall(left / 2, 0, left, 0.2, 0, high, originalLeft)
      wall((right + 12) / 2, 0, 12 - right, 0.2, 0, high, 12 - originalRight)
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
      doorFrame(
        r,
        west ? 0 : center,
        west ? center : 0,
        west ? -Math.PI / 2 : 0,
        gap + 0.09,
        2.1525,
        0.266,
        office ? 0x777779 : 0x967949,
      )
    }
    if (
      level < 4 &&
      !garage &&
      !pool &&
      !west &&
      originalLeft > 2.1 &&
      rng() < 0.105 &&
      left > 2.1
    ) {
      blindDoor(r, left * 0.5, 0, 0, office ? 0x886b51 : 0x9d7247, true, seed)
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
    const { part, glow } = builder(r)
    const outdoor = level === 10 || skyline
    if (outdoor) part(6, 3.58, 6, 12, 0.18, 12, 0x585863, M.Concrete, false, false)
    const y = outdoor ? 3.48 : h - 0.02
    for (const x of [3, 9])
      for (const z of [3, 9]) {
        // Under an open canopy the posts occupy the centre of each bay.
        const lightZ = outdoor ? z + Math.sign(6 - z) * 0.48 : z
        housing(r, x, lightZ, y + 0.02, y - 0.16, 1.24, 0.34)
        if (level !== 9)
          glow(x, y - 0.14, lightZ, 1.24, 0.04, 0.34, 2.95, level === 1 ? 0x96dbff : 0xfff3cb)
        else part(x, y - 0.14, lightZ, 1.24, 0.04, 0.34, 0x827f73)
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
    // Keep both cable ends mounted within this cell. Adjacent garage bays
    // may have different ceiling heights, or no matching cable at all.
    for (let i = 0; i <= 4; i++) {
      const z = 0.4 + i * 2.8
      if (i === 0 || i === 4)
        part(
          4.9,
          h - 0.068,
          z,
          0.21,
          0.136,
          0.21,
          0x7d827c,
          M.Metal,
          i === 0 ? 0 : Math.PI,
        ).profile = 'pullBox'
      else part(4.9, h - 0.058, z, 0.152, 0.116, 0.057, 0x77736e, M.Metal).profile = 'cableSaddle'
      if (i < 4) part(4.9, h - 0.1, z + 1.4, 0.059, 0.2, 2.8, 0x242423).profile = 'cableSpan'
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
        const monitor = part(x, 1.063, z - 0.936, 0.64, 0.56, 0.23, 0x202022)
        monitor.profile = 'lcdScreen'
        part(x, 0.785, z - 0.73, 0.011, 0.004, 0.29, 0x1b1b1b)
        part(x, 0.808, z - 0.509, 0.451, 0.041, 0.161, 0x262629)
        const caps = keys(r, x, 0.833, z - 0.509, 0.42, 0.146, 0x555554)
        if (hash(seed ^ 933, cx * 10 + Math.floor(x), cz * 10 + Math.floor(z)) & 1) {
          opening.deskFront = -1
          desk.a = monitor.a = caps.a = Math.PI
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
      part(x, 0.452, z, 0.492, 0.904, 0.5, 0x79472a, M.Fabric).profile = 'visitorSeat'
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
        const row = panelRow(r, x, z, garage)
        if (row === undefined) continue
        housing(r, x, row, h, h - 0.046, 1.14, garage ? 0.15 : 0.54)
        const panel = box(x, h - 0.046, row, 1.141, 0, garage ? 0.15 : 0.54, M.Diffuser, 0xffffff)

        const kelvin =
          [4050, 5450, 4380, 3750][level] + (hash(seed ^ 13, cx * 3 + i, cz * 3 + j) % 241) - 120
        const lumens = Math.round((starting ? Math.max(1.55, intensity) : intensity) * 2550)
        // Roll off the hottest highlights on the acrylic only. Illumination,
        // AI light probes and the ballast still use the original values.
        const emission = lumens / 1870
        panel.power = emission / (1 + 0.23 * emission)
        panel.phase = phase
        r.lamps.push({
          x,
          y: h - 0.06,
          z: row,
          power: starting ? lumens / 2550 : intensity,
          phase,
          kelvin,
          lumens,
        })
      }
    if (!garage && !pool && section === 'classic') grille(r, true)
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
  if (
    free &&
    !area &&
    !keepSite &&
    !r.oddity &&
    section === 'classic' &&
    (cx || cz) &&
    level !== 1 &&
    level !== 4 &&
    level !== 9 &&
    level !== 10
  ) {
    emergencyEquipment(r, seed)
    custodial(r, seed)
  }
  if (pool) basin(r, root)
  for (const b of new Set([...r.boxes, ...r.solids, ...r.lamps, ...r.cuts])) {
    b.x += cx * SIZE
    b.z += cz * SIZE
  }
  return r
}
