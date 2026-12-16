import { builder } from './build'
import { M, type Room } from './types'

// A casing surrounds empty space. Only walls and the original leaf slab
// belong to collision, so all dimensions here describe visible geometry.
export function doorFrame(
  r: Room,
  x: number,
  z: number,
  yaw: number,
  w: number,
  h: number,
  d: number,
  tone: number,
) {
  builder(r).part(x, h / 2, z, w, h, d, tone, M.Wood, false, true, yaw).profile = 'doorFrame'
}

// Hardware stays full size regardless of the width of the leaf. Reference
// the centre of the knob, 79 mm out from the finished face on each side.
export function lockset(
  r: Room,
  x: number,
  y: number,
  z: number,
  yaw: number,
  depth: number,
  both = true,
  pivot?: number,
) {
  const { part } = builder(r)
  for (const side of both ? [-1, 1] : [1]) {
    const offset = side * (depth / 2 + 0.079)
    const knob = part(
      x + Math.sin(yaw) * offset,
      y,
      z + Math.cos(yaw) * offset,
      0.067,
      0.067,
      0.067,
      0xbd9243,
      M.Metal,
      false,
      true,
      yaw + (side < 0 ? Math.PI : 0),
    )
    knob.profile = 'mortise'
    knob.sphere = true
    if (pivot !== undefined) knob.hinge = pivot
  }
}

export function hinges(r: Room, x: number, z: number, yaw: number, heights: number[]) {
  const { part } = builder(r)
  for (const h of heights) {
    const pin = part(x, h, z, 0.026, 0.126, 0.026, 0xb3985d, M.Metal, false, true, yaw)
    pin.profile = 'doorHinge'
    pin.round = true
  }
}

// Blind doors are wall dressings. Keep a dark backing in the gap as the
// occasional north-wall leaf swings out. Hall doors are fixed on all four walls.
export function blindDoor(
  r: Room,
  x: number,
  z: number,
  yaw: number,
  tone: number,
  moving: boolean,
) {
  const { part } = builder(r)
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const w = moving ? 0.913 : 0.96,
    h = moving ? 2.024 : 2.16
  const depth = 0.149
  const casingDepth = moving ? 0.072 : 0.086
  const u = x + s * depth,
    v = z + c * depth
  const pivot = w / 2 + 0.0035
  part(
    x + s * 0.11,
    h / 2 + 0.012,
    z + c * 0.11,
    w + 0.06,
    h + 0.024,
    0.024,
    0x30231a,
    M.Wood,
    false,
    true,
    yaw,
  )
  doorFrame(
    r,
    x + s * (depth + 0.024 - casingDepth / 2),
    z + c * (depth + 0.024 - casingDepth / 2),
    yaw,
    w * 1.183,
    ((h + 0.022) * 2.1525) / 2.0655,
    casingDepth,
    tone,
  )
  const leaf = part(u, h / 2 + 0.01, v, w, h, 0.048, tone, M.Wood, false, true, yaw)
  leaf.profile = 'woodLeaf'
  if (moving) leaf.hinge = x - pivot
  else {
    // Preserve the brass room plate on the hall doors.
    part(
      u + s * 0.031,
      1.77,
      v + c * 0.031,
      0.21,
      0.102,
      0.018,
      0xb79a60,
      M.Metal,
      false,
      true,
      yaw,
    )
  }
  lockset(r, u + c * (w / 2 - 0.09), 1.006, v - s * (w / 2 - 0.09), yaw, 0.048, false, leaf.hinge)
  hinges(r, u - c * pivot + s * 0.024, v + s * pivot + c * 0.024, yaw, [0.22, 1.03, h - 0.184])
}
