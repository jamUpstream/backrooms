import { hash, random } from '../gen/types'

export const lensWidth = 768,
  lensHeight = 432

type Drop = {
  x: number
  y: number
  radius: number
  age: number
  life: number
  speed: number
  phase: number
  slant: number
  travel: number
}

// Coordinates are fractions of the viewport. Radii and speeds use view height.
export class LensSpray {
  readonly drops: Drop[] = []
  private readonly roll: () => number

  constructor(seed: number) {
    this.roll = random(hash(seed, 319, 458))
  }

  clear() {
    this.drops.length = 0
  }

  splash(aspect: number, strength: number) {
    for (let i = 0; i < Math.ceil(40 * Math.min(1, strength)); i++) this.land(aspect, strength)
  }
  private land(aspect: number, strength: number) {
    const r = this.roll
    const x = r(),
      y = r() * (0.86 + 0.14 * strength) + 0.14 * (1 - strength),
      size = 0.0039 + (0.012 + 0.016 * strength) * r() ** 2.1
    // Small satellites break away from the splash at impact.
    const count = size > 0.012 ? 1 + Math.floor(4 * r()) : 1
    for (let i = 0; i < count && this.drops.length < 160; i++) {
      const angle = r() * 2 * Math.PI
      const offset = i === 0 ? 0 : size * (1.4 + r() * 2.2)
      this.drops.push({
        x: x + (Math.cos(angle) * offset) / aspect,
        y: y + Math.sin(angle) * offset,
        radius: i === 0 ? size : 0.0028 + 0.004 * r(),
        age: 0,
        life: 3.2 + r() * 4.5,
        speed: 0,
        travel: 0,
        phase: r() * 6.28,
        slant: r() * 0.38 - 0.19,
      })
    }
  }

  step(dt: number, pitch: number, aspect: number) {
    if (dt <= 0) return
    const gravity = Math.max(0, Math.cos(pitch))
    const drops = this.drops
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]
      d.age += dt * 1.52
      // Surface tension pins small beads. Larger beads accelerate, wobble
      // and collect smaller drops along their path.
      const slide = Math.max(0, d.radius - 0.0085)
      const target = slide * 13 * gravity * (0.72 + 0.28 * Math.sin(d.phase + 9 * d.age))
      d.speed += (target - d.speed) * (1 - Math.exp(-dt * 6))
      d.y += d.speed * dt
      d.travel += d.speed * dt
      // A moving bead leaves a little water behind as its neck breaks.
      if (d.travel > 0.09 && d.life - d.age > 0.35 && drops.length < 160) {
        drops.push({
          ...d,
          y: d.y - 2.2 * d.radius,
          age: 0,
          life: Math.min(d.life - d.age, 1 + this.roll()),
          radius: 0.003 + 0.003 * this.roll(),
          travel: 0,
          speed: 0,
        })
        d.travel = 0
        d.radius *= 0.975
      }
      d.x += (d.speed * dt * (d.slant + 0.13 * Math.sin(d.phase + d.y * 42))) / aspect
      if (d.age >= d.life || d.y > 1.14) {
        drops.splice(i, 1)
        continue
      }
      if (!slide) continue
      for (let j = drops.length - 1; j > i; j--) {
        const b = drops[j],
          dx = (b.x - d.x) * aspect,
          dy = b.y - d.y
        if (dx * dx + dy * dy > 0.64 * (d.radius + b.radius) ** 2) continue
        const mass = d.radius ** 3 + b.radius ** 3
        d.x += ((b.x - d.x) * b.radius ** 3) / mass
        d.y += (dy * b.radius ** 3) / mass
        d.radius = Math.min(0.038, Math.cbrt(mass))
        d.life = Math.max(d.life, d.age + b.life - b.age)
        drops.splice(j, 1)
      }
    }
  }

  // Stamp shallow domes into a single-channel relief map. A moving bead
  // stretches a narrowing tail behind it. The shader derives slopes from it.
  draw(data: Uint8Array, aspect: number) {
    data.fill(0)
    for (const d of this.drops) {
      const fade = Math.min(1, d.age * 22, (d.life - d.age) * 1.15)
      const wobble = 1 + 0.21 * Math.sin(d.age * 44) * Math.exp(-d.age * 8)
      const radius = d.radius * wobble * (0.65 + 0.35 * fade)
      const x = d.x * lensWidth,
        y = d.y * lensHeight
      const rx = (radius * lensWidth) / aspect,
        ry = radius * lensHeight
      const run = Math.min(5, d.speed * d.speed * 95)
      const amplitude = Math.min(250, ry * 18 + 32) * fade
      const left = Math.max(0, Math.floor(x - 1.6 * rx))
      const right = Math.min(lensWidth, Math.ceil(x + 1.6 * rx))
      const bottom = Math.min(lensHeight, Math.ceil(y + ry))
      for (let j = Math.max(0, Math.floor(y - (1.1 + run) * ry)); j < bottom; j++) {
        const v = (j + 0.5 - y) / ry
        const t = Math.max(0, -v)
        const shift = d.slant * v + 0.066 * Math.sin(3 * v + d.phase)
        const width = (1 + 0.061 * Math.sin(4 * v - d.phase)) / (1 + 0.08 * t + run * t * t * 0.27)
        const h = 1 - (v < 0 ? v / (1 + run) : v) ** 2
        for (let i = left; i < right; i++) {
          const u = ((i + 0.5 - x) / rx + shift) / width
          const a = h - u * u
          if (a <= 0) continue
          const k = j * lensWidth + i
          const level = amplitude * width * a
          if (level > data[k]) data[k] = level
        }
      }
    }
  }
}
