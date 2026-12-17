import { basinRadius } from '../water/layout'
import { layerTag } from '../gen/routes'
import { contactMask } from './contact'
import { probes } from './probes'
import { M, type Room, type Box, propNames, type PropName } from '../gen/types'
import { bake, blocks } from './light'
// Subtract the shaft rectangles from the continuous floor / ceiling slabs.
function slabs(room: Room) {
  const result: Box[] = []
  for (const box of room.boxes) {
    // Preserve the full room coordinate datum, but stop the water mesh at the
    // inside of the curb. Pool Rooms also have shallow water across the deck.
    if (box.m === M.Water && room.level !== 1) {
      result.push({ ...box, w: 2 * basinRadius, d: 2 * basinRadius })
      continue
    }
    if (box.h || box.soffitSlope !== undefined || box.m === M.Diffuser || !room.cuts.length) {
      result.push(box)
      continue
    }
    let pieces = [box]
    for (const hole of room.cuts) {
      if (hole.ceiling !== box.y > 1) continue
      const next: Box[] = []
      for (const piece of pieces) {
        const l = piece.x - piece.w / 2,
          r = l + piece.w,
          t = piece.z - piece.d / 2,
          b = t + piece.d
        const x0 = Math.max(l, hole.x - hole.w / 2),
          x1 = Math.min(r, hole.x + hole.w / 2)
        const z0 = Math.max(t, hole.z - hole.d / 2),
          z1 = Math.min(b, hole.z + hole.d / 2)
        if (x1 <= x0 || z1 <= z0) {
          next.push(piece)
          continue
        }
        function add(left: number, right: number, top: number, bottom: number) {
          if (right - left > 0.0001 && bottom - top > 0.0001)
            next.push({
              ...piece,
              x: (left + right) / 2,
              z: (top + bottom) / 2,
              w: right - left,
              d: bottom - top,
            })
        }
        add(l, x0, t, b)
        add(x1, r, t, b)
        add(x0, x1, t, z0)
        add(x0, x1, z1, b)
      }
      pieces = next
    }
    result.push(...pieces)
  }
  return result
}
export interface Batch {
  loose?: Room['loose']
  bodies?: Record<number, number>
  doors?: Record<number, { x: number; z: number; timber?: boolean }>
  mooring?: Room['mooring']
  inkUV?: Float32Array
  contacts: Uint8Array
  vertices: Float32Array
  indices: Uint32Array
  waterIndices?: number
  keys: Uint16Array
  details: Float32Array
}
// The last instance component carries either a pitch in radians or a local
// hinge coordinate. Hinged leaves are always vertical.
export const hingeTag = 100
export const shapeTag = 4096
export const propOffset = 16
const codes = Object.fromEntries(propNames.map((key, i) => [key, i + propOffset])) as Record<
  PropName,
  number
>
const custom = {
  grass: 1,
  leaf: 2,
  bend: 3,
  crt: 4,
  handset: 5,
  padded: 7,
  rubberBall: 8,
  cap: 11,
  dial: 12,
  icicle: 13,
  bank: 14,
  shroud: 15,
  ...codes,
  rim: 0,
  vessel: 0,
}
export const stride = 21
// position, normal, texture coordinates and layer, tint + emission, indirect/direct/flicker, light vector + AO
// Keep the authored primitives for layout, navigation and shelter tests. Emit
// one render instance per rigid body or leaf, plus the seeded door accessories.
function furniturePart(b: Box, room: Room, emitted: Set<number>): Box | undefined {
  if (room.scene === 'play') {
    if (b.profile === 'padded') return { ...b, profile: 'playMat' }
    if (b.profile === 'net' && b.w < 0.6) return { ...b, profile: 'sideNet' }
  }
  // Through-level doors have world-axis collision slabs extending along Z.
  // Turn only the render instance so the hinge end faces the frame.
  if (b.profile === 'woodLeaf' && b.d > b.w) return { ...b, w: b.d, d: b.w, a: -Math.PI / 2 }
  // The generator retains the worktop slab for desk and item placement.
  if (b.profile === 'typingDesk') {
    const h = b.y + b.h / 2
    return { ...b, y: h / 2, h }
  }
  if (b.panel === 'proxy') return
  if (b.panel) {
    return {
      ...b,
      w: b.d,
      h: 1,
      d: 0.1,
      a: b.a + ((b.panel === 'lockerRight' ? 1 : -1) * Math.PI) / 2,
      m: M.Paper,
      profile: b.panel,
    }
  }
  const id = b.mobile
  if (id === undefined) return b
  const spec = room.loose![id]
  const { kind } = spec
  if (kind !== 'visitor' && kind !== 'chair' && kind !== 'carton' && kind !== 'crate') return b
  if (emitted.has(id) || (kind === 'visitor' && b.profile !== 'upholstery')) return
  emitted.add(id)
  const profile =
    kind === 'visitor'
      ? 'visitorSeat'
      : kind === 'chair'
        ? 'nurseryChair'
        : kind === 'carton'
          ? 'packingBox'
          : 'shippingCrate'
  const [w, h, d] =
    kind === 'visitor'
      ? [0.492, 0.904, 0.5]
      : kind === 'chair'
        ? [0.3, 0.591, 0.288]
        : (spec.dimensions ?? (spec.size === 2 ? [0.682, 0.76, 0.76] : [0.518, 0.347, 0.423]))
  return {
    x: spec.x,
    y: spec.y + h / 2,
    z: spec.z,
    w,
    h,
    d,
    a: spec.yaw ?? 0,
    m: M.Paper,
    color: b.color,
    detail: true,
    profile,
    mobile: id,
  }
}
export function meshRoom(room: Room, near: Room[]): Batch {
  const lamps = near.flatMap((r) => r.lamps),
    walls = blocks(near)
  const sample = probes(room, near, walls),
    bounce = [0, 0, 0]
  const verts: number[] = [],
    idx: number[] = [],
    water: number[] = [],
    details: number[] = [],
    keys: number[] = []
  const prints = room.boxes.some((b) => b.print) ? ([] as number[]) : undefined
  const bodies: Record<number, number> = {}
  const doors: Batch['doors'] = {}
  const emitted = new Set<number>()
  for (const part of slabs(room)) {
    const selected = furniturePart(part, room, emitted)
    if (!selected) continue
    const b = selected
    const triangles = b.m === M.Water ? water : idx
    const { x, y, z, w, h, d, a, color, m } = b,
      c = Math.cos(a),
      s = Math.sin(a)
    // The high bits distinguish the lower and upper stair meshes from
    // ordinary room walls, even while the other floor is still streaming.
    const stair = b.stairSide === 1 ? 1024 : b.stairSide === -1 ? 2048 : 0
    const rgb = [(color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255]
    const localLights = lamps.filter(
      (l) => Math.abs(l.x - x) < 7 + (w + d) / 2 && Math.abs(l.z - z) < 7 + (w + d) / 2,
    )

    if (m === M.Diffuser) {
      const k = localLights.find(
        (l) => Math.abs(l.x - x) < 0.01 && Math.abs(l.z - z) < 0.01,
      )?.kelvin
      if (k) {
        rgb[0] *= 1 - (k - 4100) * 0.00009
        rgb[1] *= 1.038
        rgb[2] *= 0.94 + (k - 4100) * 0.00014
      }
    }
    const localWalls = walls.filter(
      (o) =>
        Math.abs(o.x - x) < 7 + (w + d + o.w + o.d) / 2 &&
        Math.abs(o.z - z) < 7 + (w + d + o.w + o.d) / 2,
    )
    // Door slabs remain solid geometry for navigation and light probes.
    if (b.detail || b.profile === 'woodLeaf') {
      // Desk and cabinet centres are inside their own shadow volumes.
      // Sample the light just above the casing or worktop.
      const enclosed =
        b.profile === 'woodLeaf' ||
        b.profile === 'gateMotor' ||
        b.profile === 'gateArm' ||
        b.profile === 'bollard' ||
        b.profile === 'switchboard' ||
        b.profile === 'tvCabinet' ||
        b.profile === 'endTable' ||
        b.profile === 'archiveDesk' ||
        b.profile === 'conferenceTable' ||
        b.profile === 'foldingTable' ||
        b.profile === 'linenCart' ||
        b.profile === 'wringer' ||
        b.profile === 'wetSign' ||
        b.profile === 'pedalBin' ||
        b.profile === 'hotelDesk' ||
        b.profile === 'typingDesk' ||
        b.profile === 'cubicleTop' ||
        b.profile === 'fileCase' ||
        b.profile === 'tubeTV'
      const sampleHeight = y + h / 2
      const lightY =
        b.profile === 'pedestal' ? sampleHeight + 0.1 : enclosed ? sampleHeight + 0.04 : y
      const light = bake(
        x,
        lightY,
        b.profile === 'wallSwitch' || b.profile === 'outlet' ? z + 0.025 : z,
        0,
        1,
        0,
        room.h,
        localLights,
        room.oddity || room.scene
          ? localWalls.filter(
              (o) =>
                !o.prop ||
                Math.abs(x - o.x) > o.w * 0.5 + 0.055 ||
                Math.abs(z - o.z) > o.d * 0.5 + 0.055,
            )
          : localWalls,
      )
      // Pack the horizontal components of the room's incident light.
      const inv = 127 / Math.max(0.00001, Math.hypot(light[4], light[5], light[6]))
      keys.push(Math.round(127 + light[4] * inv) + 256 * Math.round(127 + light[6] * inv))
      if (b.mobile !== undefined) bodies[details.length] = b.mobile
      if (b.timber) doors[details.length] = { x: x + b.timber.dx, z: z + b.timber.dz, timber: true }
      else if (b.swing) doors[details.length] = { x: x + b.swing.dx, z: z + b.swing.dz }
      details.push(
        x,
        y,
        z,
        // Encode extra instancing families in the size signs, without
        // inflating the transferable per-instance data or changing bounds.
        !b.profile && b.round ? -w : w,
        (b.sphere && b.profile !== 'mortise') || b.profile === 'vessel' ? -h : h,
        b.profile ? -d : d,
        a,
        m +
          32 * layerTag(room.level ?? 0, room.storey ?? 0) +
          stair +
          (b.profile ? custom[b.profile] * shapeTag : 0),
        ...rgb,
        (0.019 +
          localLights.reduce(
            (sum, l) => sum + (0.58 * l.power) / (4 + (l.x - x) ** 2 + (l.z - z) ** 2),
            0,
          )) *
          0.69 +
          light[0] +
          light[1] * 0.64,
        b.hinge === undefined ? b.pitch || 0 : hingeTag + b.hinge,
      )
      continue
    }
    // local basis U x V points outwards
    function face(
      ux: number,
      uy: number,
      uz: number,
      vx: number,
      vy: number,
      vz: number,
      U: number,
      V: number,
      T: number,
    ) {
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx
      const X = c * nx + s * nz,
        Z = c * nz - s * nx
      // Positive broad face only. The pigment is part of the actual wall,
      // so all light, weathering and portal tests apply to the writing.
      const ink = (w > d ? nz : nx) === 1 ? b.print : undefined
      const step = room.hall
        ? 0.46
        : room.level === 10
          ? 0.64
          : room.level === 4
            ? 0.31
            : b.arch
              ? 0.056
              : m === M.Diffuser
                ? 1.5
                : 0.195
      // The roadway vault needs dense sampling around its curved section,
      // but only the usual wall resolution along its length.
      const nu = Math.ceil(U / (b.arch && b.arch > 2 && ux ? 0.072 : step)),
        nv = Math.ceil(V / (b.arch && b.arch > 2 && vx ? 0.072 : step))
      // Equal angular increments on the arch give both faces and the soffit
      // matching vertices, even where the curve turns vertical at the jamb.
      const warpU = b.arch && (w > d ? ux : uz)
      const warpV = b.arch && (w > d ? vx : vz)
      const first = verts.length / stride
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const u = U * (warpU ? 0.5 * Math.sin(Math.PI * (i / nu - 0.5)) : i / nu - 0.5),
            v = V * (warpV ? 0.5 * Math.sin(Math.PI * (j / nv - 0.5)) : j / nv - 0.5)
          const rx = ux * u + vx * v + (nx * T) / 2,
            ry = uy * u + vy * v + (ny * T) / 2,
            rz = uz * u + vz * v + (nz * T) / 2
          let px = x + c * rx + s * rz,
            py = y + ry,
            pz = z + c * rz - s * rx
          let normalX = X,
            normalZ = Z,
            normalY = ny
          // Fold both faces of a frozen partition without separating the end caps.
          if (m === M.Ice && h > 1 && w > 0 && d > 0) {
            const along = rz + z,
              fold = 4.4 * along + 0.88 * py,
              groove = 15 * along + 0.68 * Math.sin(3 * py + along)
            const dx = 0.056 * Math.sin(fold) + 0.019 * Math.sin(groove)
            px += c * dx
            pz -= s * dx
            if (nx) {
              const slope =
                0.2464 * Math.cos(fold) +
                0.019 * (15 + 0.68 * Math.cos(3 * py + along)) * Math.cos(groove)
              const up =
                0.04928 * Math.cos(fold) + 0.03876 * Math.cos(3 * py + along) * Math.cos(groove)
              const l = nx / Math.hypot(1, slope, up)
              normalX = l * (c - s * slope)
              normalY = -l * up
              normalZ = l * (-s - c * slope)
            }
          }
          if (b.arch) {
            const horizontal = w > d
            const width = horizontal ? w : d
            const u = (2 * (horizontal ? rx : rz)) / width
            const arc = Math.sqrt(Math.max(0, 1 - u * u))
            py += b.arch * arc * (0.5 - ry / h)
            if (ny < 0) {
              const slope = (-2 * b.arch * u) / (width * Math.max(0.025, arc)),
                len = Math.hypot(1, slope)
              normalX = horizontal ? slope / len : 0
              normalZ = horizontal ? 0 : slope / len
              normalY = -1 / len
            }
          }
          let tu = m === M.Diffuser ? i / nu : ny ? px : px * Z - pz * X
          let tv = m === M.Diffuser ? j / nv : ny ? pz : py + (b.stairSide === 1 ? 4.76 : 0)
          if (b.soffitSlope) {
            const slope = b.soffitSlope
            const length = Math.hypot(1, slope)
            py += rz * slope
            normalY = -1 / length
            normalZ = slope / length
            tv = z + rz * length
          }
          if (b.arch && ny < 0) {
            // Unwrap along the vault instead of flattening its ends onto XZ.
            if (w > d) tu = x + w * 0.5 * Math.asin(Math.max(-1, Math.min(1, (2 * rx) / w)))
            else tv = z + d * 0.5 * Math.asin(Math.max(-1, Math.min(1, (2 * rz) / d)))
          }
          if (m === M.Ceiling && ny < 0)
            py -= 0.009 * Math.sin((px * Math.PI) / 0.6) ** 2 * Math.sin((pz * Math.PI) / 0.6) ** 2
          const l = bake(px, py, pz, normalX, normalY, normalZ, room.h, localLights, localWalls)

          sample(px, pz, bounce)
          const gain = l[7] * (ny < 0 ? 0.89 : ny > 0 ? 0.44 : 0.64)
          const ambient = (bounce[0] + bounce[1] + bounce[2]) / 3
          l[0] = l[0] * 0.78 + gain * ambient
          const wallBlend = stair ? Math.min(1, Math.abs(pz - (room.z * 12 + 6)) / 3.6) : 1
          const bleed = (4.1 * gain * wallBlend) / (1 + l[1])
          // Avoid turning the undersides of the recessed stairs into pure black.
          if (room.level === 10) l[0] += l[7] * (0.44 + 0.27 * ny + 0.08 * X + 0.16 * Z)
          if (room.level === 4) l[0] += 0.068 * l[7]
          if (py < 0.1) l[0] += Math.min(0.07, Math.max(0, -py * 0.08))
          if (m === M.Diffuser) l[3] = b.phase || 0
          verts.push(
            px,
            py,
            pz,
            normalX,
            normalY,
            normalZ,
            tu,
            tv,
            m + 32 * layerTag(room.level ?? 0, room.storey ?? 0) + stair,
            rgb[0] * (1 + bleed * (bounce[0] - ambient)),
            rgb[1] * (1 + bleed * (bounce[1] - ambient)),
            rgb[2] * (1 + bleed * (bounce[2] - ambient)),
            m === M.Water ? (b.waterDepth ?? 0.5) : b.power || 0,
            ...l,
          )
          prints?.push(
            ink ? 0.5 + (u - (ink.shift ?? 0)) / ink.width : 0,
            ink ? 0.5 - ((py - ink.y) * 2) / ink.width : 0,
            ink?.layer ?? 0,
          )
          if (i < nu && j < nv) {
            const p = first + j * (nu + 1) + i
            triangles.push(p, p + 1, p + nu + 1, p + 1, p + nu + 2, p + nu + 1)
          }
        }
    }
    if (h === 0) {
      if (y < 1) face(1, 0, 0, 0, 0, -1, w, d, 0)
      else face(1, 0, 0, 0, 0, 1, w, d, 0)
      continue
    }
    for (const t of [-1, 1]) {
      face(t, 0, 0, 0, 1, 0, w, h, d)
      face(0, 0, -t, 0, 1, 0, d, h, w)
      // A diver can see the underside of a lamp below the room's floor datum.
      if (
        (t === -1 && (y - h / 2 > 0.02 || (m === M.Diffuser && y < 0))) ||
        (t === 1 && y + h / 2 < room.h - 0.02)
      )
        face(1, 0, 0, 0, 0, -t, w, d, h)
    }
  }
  const indices = new Uint32Array(idx.length + water.length)
  indices.set(idx)
  indices.set(water, idx.length)
  return {
    bodies,
    loose: room.loose,
    doors,
    inkUV: prints && new Float32Array(prints),
    mooring: room.mooring,
    contacts: contactMask(room, near),
    vertices: new Float32Array(verts),
    indices,
    waterIndices: water.length,
    keys: new Uint16Array(keys),
    details: new Float32Array(details),
  }
}
