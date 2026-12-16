import { Body, Box, Cylinder, Material, Sphere, Vec3 } from 'cannon-es'
import type { Loose } from '../gen/loose'

// Centre of mass above the base, mass in kg, and tipping response.
// The ball's centre is its radius. Wide heavy objects slide on a light touch.
const weights = {
  ball: [0, 0.38, 0],
  visitor: [0.414, 5, 0.8],
  chair: [0.26, 2.2, 1],
  case: [0.217, 4, 0.86],
  boot: [0.115, 0.52, 1.4],
  cone: [0.17, 1.9, 1.15],
  bucket: [0.18, 1.5, 1.32],
  clock: [0.78, 6, 0.73],
  birdhouse: [0.93, 4, 0.74],
  carton: [0.172, 1.7, 0.85],
  crate: [0.43, 24, 0.14],
  television: [0.247, 14, 0.28],
  telephone: [0.64, 10, 0.57],
}
export function propBody(spec: Loose, carpet: boolean) {
  const { kind, x, y, z, size } = spec
  const [height, kg, tip] = weights[kind]
  const big = kind === 'carton' && size === 2
  const ball = kind === 'ball'
  const dims = spec.dimensions
  const center = dims ? dims[1] / 2 : ball ? size / 2 : big ? 0.38 : height
  // Cannon limits tangential impulse per contact. Spread the sliding
  // resistance of a broad box over four corners at the 120 Hz step.
  const friction = dims ? (kind === 'crate' ? 0.003 : 0.0016) : ball ? 0.45 : 0.67
  const body = new Body({
    mass: big ? 5 : ball ? (kg * size) / 0.292 : kg,
    position: new Vec3(x, y + center, z),
    material: new Material({ friction, restitution: ball ? 0.69 : 0.15 }),
    angularDamping: ball ? (carpet ? 0.65 : 0.41) : 0.66,
    linearDamping: ball ? (carpet ? 0.57 : 0.34) : 0.31,
    sleepSpeedLimit: 0.14,
    sleepTimeLimit: 0.5,
  })
  const box = (w: number, h: number, d: number, cy: number, dz = 0, dx = 0) =>
    body.addShape(new Box(new Vec3(w / 2, h / 2, d / 2)), new Vec3(dx, cy - center, dz))
  const drum = (top: number, base: number, h: number, cy: number) =>
    body.addShape(new Cylinder(top, base, h, 12), new Vec3(0, cy - center, 0))
  switch (kind) {
    case 'ball':
      body.addShape(new Sphere(center))
      break
    case 'boot':
      box(0.134, 0.099, 0.268, 0.0495)
      box(0.14, 0.225, 0.144, 0.211, -0.054)
      break
    case 'case':
      box(0.636, 0.424, 0.26, 0.212)
      box(0.245, 0.07, 0.045, 0.459)
      break
    case 'cone':
      box(0.376, 0.054, 0.38, 0.027)
      drum(0.04, 0.14, 0.61, 0.357)
      break
    case 'visitor':
      box(0.492, 0.122, 0.446, 0.447)
      box(0.49, 0.361, 0.086, 0.723, -0.207)
      for (const side of [-1, 1]) {
        box(0.04, 0.04, 0.49, 0.02, 0, side * 0.203)
        box(0.04, 0.376, 0.041, 0.212, 0.212, side * 0.203)
      }
      break
    case 'chair':
      box(0.3, 0.04, 0.288, 0.281)
      box(0.284, 0.29, 0.036, 0.446, -0.12)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) box(0.033, 0.26, 0.033, 0.13, 0.119 * i, 0.125 * j)
      break
    case 'clock':
      // Match the plinth, recessed waist and overhanging clock hood.
      box(0.436, 0.42, 0.31, 0.21)
      box(0.31, 0.87, 0.21, 0.855)
      box(0.446, 0.56, 0.258, 1.57)
      break
    case 'birdhouse':
      box(0.45, 0.068, 0.413, 0.034)
      box(0.068, 1.08, 0.068, 0.608)
      box(0.4, 0.59, 0.51, 1.413)
      break
    case 'bucket':
      drum(0.175, 0.127, 0.36, 0.18)
      box(0.025, 0.147, 0.19, 0.433)
      break
    case 'crate':
    case 'carton':
      if (dims) box(...dims, center)
      else if (big) box(0.682, 0.76, 0.76, 0.38)
      else box(0.518, 0.347, 0.423, 0.1735)
      break
    case 'television':
      box(0.656, 0.497, 0.509, 0.2485, 0.039)
      for (const s of [-1, 1]) box(0.022, 0.45, 0.022, 0.721, -0.101, s * 0.223)
      break
    case 'telephone':
      box(0.38, 1.14, 0.378, 0.57)
      box(0.32, 0.208, 0.218, 1.244)
  }
  // Room generation already oriented the fittings. Rotate only the colliders.
  if (spec.yaw) {
    for (const [i, orientation] of body.shapeOrientations.entries()) {
      orientation.setFromEuler(0, spec.yaw, 0)
      const offset = body.shapeOffsets[i]
      orientation.vmult(offset, offset)
    }
    body.updateMassProperties()
  }
  body.sleep()
  body.updateAABB()
  return { spec, body, tip, center, lastBump: -1, lastImpact: -1, soak: 0, wet: false, dirty: true }
}
export type Prop = ReturnType<typeof propBody>
