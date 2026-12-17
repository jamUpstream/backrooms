import { builder } from './build'
import { STAIRS } from './routes'
import { M, type Room } from './types'

const brass = 0xdda856
const iron = 0x504939
const guardX = STAIRS.width / 2 + 0.1
const railX = STAIRS.width / 2 - 0.105
// Two upper brackets are above the masonry on exposed flights. Keep the first
// two balusters at these distances even when the pit has a deeper landing.
const upperPosts = [0.16, 1.22]

export function stairwork(r: Room) {
  const { part, tube, glow } = builder(r)

  function step(
    x: number,
    y: number,
    z: number,
    w: number,
    face: number,
    color = 0xbbbaab,
    seam = 0,
  ) {
    // Keep the high riser in front of the clipping plane and extend the lower
    // wearing course underneath it. Both share a single downhill orientation.
    part(
      x,
      y,
      z + (seam > 0 ? 0.004 : seam < 0 ? 0.006 : 0),
      w,
      0.206,
      STAIRS.run + (seam < 0 ? 0.012 : 0),
      color,
      M.Concrete,
      false,
      true,
      face === 1 ? 0 : Math.PI,
    ).profile = 'stairStep'
  }

  // The floor cut removes a zero-thickness sheet. Close the exposed half
  // riser and carry the edge trim onto the finished floor.
  function threshold(x: number, z: number, w: number, into: number, drop: number) {
    if (drop > 0) part(x, -drop / 2, z + into * 0.006, w, drop + 0.004, 0.014, 0x857f71, M.Concrete)
    part(x, 0.003, z - into * 0.032, w, 0.009, 0.07, brass)
    part(x, 0.008, z - into * 0.036, w - 0.022, 0.004, 0.037, iron, M.Plastic)
  }

  // Connect the actual ceiling heights at the two ends. Only the underside
  // faces the stairwell. The surrounding liner and deck close the other sides.
  function soffit(x: number, width: number, z0: number, y0: number, z1: number, y1: number) {
    const sheet = part(
      x,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      width,
      0,
      Math.abs(z1 - z0),
      0xaba99c,
      M.Concrete,
      false,
      false,
    )
    sheet.soffitSlope = (y1 - y0) / (z1 - z0)
  }

  function landing(x: number, y: number, z: number, w: number, d: number) {
    part(x, y, z, w, 0.204, d, 0xb6b4a9, M.Concrete).profile = 'stairLanding'
  }

  // The mounting plane is behind the bracket. Its short arm curves up
  // into the underside of the grip, leaving the top clear for the hand.
  function support(x: number, y: number, z: number, yaw: number, reach: number) {
    part(x, y, z, 0.09, 0.15, reach, iron, M.Metal, false, true, yaw).profile = 'railBracket'
  }

  function marker(x: number, y: number, z: number, side: number) {
    part(x, y, z, 0.31, 0.142, 0.054, iron, M.Metal, false, true, (-side * Math.PI) / 2).profile =
      'stepLamp'
    // A bright diffuser behind the shades with a small pool of light below.
    glow(x - side * 0.041, y, z, 0.019, 0.076, 0.231, 1.04, 0xffda98)
    const lamp = r.lamps[r.lamps.length - 1]
    lamp.power = 0.31
  }

  // Place both the lens and its housing from the finished wall or ceiling.
  function lamp(x: number, y: number, z: number, face: number) {
    const shell = part(
      x,
      y,
      z,
      0.72,
      0.176,
      0.098,
      iron,
      M.Metal,
      false,
      true,
      face < 0 ? Math.PI : 0,
    )
    shell.profile = 'stairLamp'
    if (!face) shell.pitch = Math.PI / 2
    const depth = 0.072
    glow(
      x,
      y - (face ? 0 : depth),
      z + face * depth,
      0.642,
      face ? 0.11 : 0.038,
      face ? 0.038 : 0.11,
      1.16,
      0xffebce,
    )
  }

  function guard(x: number, front: number, back: number, curb: number) {
    const span = front - back
    const count = Math.ceil((span - upperPosts[1] - 0.09) / 1.24)
    const posts = [...upperPosts]
    for (let i = 1; i <= count; i++)
      posts.push(upperPosts[1] + ((span - upperPosts[1] - 0.09) * i) / count)
    for (const side of [-1, 1]) {
      const px = x + side * guardX
      for (const u of posts)
        part(px, curb, front - u, 0.152, 0.9, 0.126, brass).profile = 'guardPost'
      for (const h of [0.44, 0.9]) {
        tube(px, curb + h, front - span / 2, 0.052, span - 0.1, brass).profile = 'handrail'
        // Collars close the rear T and the exposed rail ends.
        for (const u of [0.09, span - 0.09]) tube(px, curb + h, front - u, 0.062, 0.081, iron)
      }
    }
    for (const h of [0.44, 0.9])
      tube(x, curb + h, back + 0.09, 0.052, 2 * guardX, brass, 'x').profile = 'handrail'
  }

  function straight(x: number, front: number, s: number, exposed: boolean, pit = false) {
    const { count, run, rise, width } = STAIRS
    const length = count * run
    const drop = count * rise
    const pitch = -Math.atan(rise / run)
    const supports = [...upperPosts, 2.29, 3.43, 4.56]
    for (const side of [-1, 1]) {
      const a = x + side * railX
      const rail = tube(
        a,
        0.92 - (s * drop) / 2,
        front - (s * length) / 2,
        0.056,
        Math.hypot(length, drop) + (pit ? 0 : 0.075),
        brass,
      )
      rail.pitch = pitch
      rail.profile = 'handrail'
      for (const u of supports) {
        const high = exposed && u <= upperPosts[1]
        const y = 0.92 - (s * u * rise) / run
        const z = front - s * u
        support(a, y, z, (-side * Math.PI) / 2, 0.105)
        if (high) {
          const gap = guardX - railX - 0.105
          tube(a + side * (0.105 + gap / 2), y - 0.104, z, 0.049, gap + 0.026, iron, 'x')
        }
      }
      for (const j of [4, 10])
        marker(x + (side * width) / 2, 0.33 - s * j * rise, front - s * j * run, side)
    }
  }
  return { step, threshold, soffit, landing, support, marker, lamp, guard, straight }
}
