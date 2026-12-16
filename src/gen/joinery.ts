import { builder } from './build'
import { hash, M, type Room, type Box } from './types'

// Store offsets before the generator adds the room origin. Only the moving
// pieces belong to this group. The barrels stay bolted to the frame.
export function attachLeaf(
  r: Room,
  leaf: Box,
  x: number,
  z: number,
  kind: NonNullable<Box['timber']>['kind'],
  sweep: number,
) {
  for (let i = r.boxes.indexOf(leaf); i < r.boxes.length; i++) {
    const part = r.boxes[i]
    part.timber = { dx: x - part.x, dz: z - part.z, kind, sweep }
  }
}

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

// The wall behind a false door remains solid when the leaf swings out.
export function blindDoor(
  r: Room,
  x: number,
  z: number,
  yaw: number,
  tone: number,
  moving: boolean,
  seed = 0,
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
  const back = hash(seed ^ 0x2ad7, r.x * 100 + Math.round(x * 4), r.z * 100 + Math.round(z * 4)) % 6
  if (back < 3) {
    // Shallow blind recess. The remaining variants expose the actual wall finish.
    const panel = (
      offset: number,
      y: number,
      inset: number,
      width: number,
      height: number,
      thick: number,
      tint: number,
      m: M,
    ) =>
      part(
        x + offset * c + inset * s,
        y,
        z - offset * s + inset * c,
        width,
        height,
        thick,
        tint,
        m,
        false,
        true,
        yaw,
      )
    panel(
      0,
      h / 2 + 0.012,
      0.103,
      w + 0.04,
      h + 0.024,
      0.012,
      back === 0 ? 0x100f0d : 0x322b22,
      M.Wood,
    )
    if (back === 0) {
      for (const side of [-1, 1])
        panel(side * (w / 2 - 0.026), h / 2 + 0.01, 0.116, 0.051, h, 0.026, tone, M.Wood)
      for (const y of [0.061, h - 0.042]) panel(0, y, 0.116, w - 0.104, 0.102, 0.026, tone, M.Wood)
    } else if (back === 1) {
      for (let i = -2; i <= 2; i++)
        panel((i * w) / 5, h / 2 + 0.01, 0.114, w / 5 - 0.006, h, 0.012, 0x64513b, M.Wood)
    }
  }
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
  attachLeaf(r, leaf, u - c * pivot + s * 0.024, v + s * pivot + c * 0.024, 'false', -Math.PI / 2)
  hinges(r, u - c * pivot + s * 0.024, v + s * pivot + c * 0.024, yaw, [0.22, 1.03, h - 0.184])
}
