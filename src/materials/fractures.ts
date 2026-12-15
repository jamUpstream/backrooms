import { random } from '../gen/types'

// Toroidal fracture field. Branches follow a shared stress direction, taper,
// and leave short trails of trapped air. No wrapping seams at the tile edges.
export function fractures(seed: number, n: number) {
  const rng = random(seed ^ 0x2ce5),
    pixels = new Float32Array(n * n)
  function fleck(x: number, y: number, size: number, value: number) {
    for (let j = Math.floor(y - size); j <= y + size; j++)
      for (let i = Math.floor(x - size); i <= x + size; i++) {
        const id = (((j % n) + n) % n) * n + (((i % n) + n) % n)
        pixels[id] = Math.max(pixels[id], value * (1 - Math.hypot(i - x, j - y) / size))
      }
  }
  function crack(
    x: number,
    y: number,
    heading: number,
    span: number,
    strength: number,
    branches: number,
  ) {
    let dir = heading
    for (let i = 0; i < span; i++) {
      if (i % 9 === 0) dir = heading + (rng() - 0.5) * 0.95
      const t = 1 - i / span
      x += Math.cos(dir) + (rng() - 0.5) * 0.59
      y += Math.sin(dir) + (rng() - 0.5) * 0.59
      fleck(x, y, 1.06 + t * strength, strength * Math.sqrt(t))
      if (branches && rng() < 0.031)
        crack(
          x,
          y,
          dir + (rng() < 0.5 ? -1 : 1) * (0.46 + rng()),
          (span - i) * (0.13 + 0.44 * rng()),
          strength * 0.69,
          branches - 1,
        )
      if (rng() < 0.067) fleck(x + rng() * 11, y + rng() * 11, 0.85 + rng() * 1.72, 0.51)
    }
  }
  for (let i = 0; i < 26; i++)
    crack(
      rng() * n,
      rng() * n,
      rng() * Math.PI * 2,
      n * (0.08 + rng() * 0.49),
      0.58 + rng() * 0.42,
      2,
    )
  return pixels
}
