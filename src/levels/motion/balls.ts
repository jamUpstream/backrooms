import { random } from '../../gen/types'

// Drop a second layer onto packed spheres. Reject tall stacks and keep
// every centre a radius inside the padded walls. No per-frame physics.
export const diameter = 0.266
export function fillPit(seed: number, w: number, d: number) {
  const balls: { x: number; y: number; z: number }[] = []
  const base = 0.146 + diameter / 2
  const limitX = 0.48 * w - 0.13 - diameter / 2,
    limitZ = 0.49 * d - 0.145 - diameter / 2
  const rand = random(seed ^ 0x8811)
  const halfRows = Math.floor(limitZ / (diameter * Math.sqrt(0.75)))
  for (let j = -halfRows; j <= halfRows; j++) {
    const shift = (j & 1) * 0.5
    for (let i = Math.ceil(-limitX / diameter - shift); i + shift <= limitX / diameter; i++) {
      balls.push({ x: diameter * (i + shift), y: base, z: diameter * Math.sqrt(0.75) * j })
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = (rand() * 2 - 1) * limitX,
      z = (rand() * 2 - 1) * limitZ
    let y = base
    for (const b of balls) {
      const dy2 = diameter ** 2 - (x - b.x) ** 2 - (z - b.z) ** 2
      if (dy2 > 0) y = Math.max(y, b.y + Math.sqrt(dy2))
      if (y > base + diameter * 1.15) break
    }
    if (y <= base + diameter * 1.15) balls.push({ x, y, z })
  }
  return balls
}
