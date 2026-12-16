import { hash, random } from '../../gen/types'
import { waterEye } from './optics'
export class Lens {
  private film = 0
  private under = false
  private surface = 0
  private node = document.createElement('canvas')
  private pen = this.node.getContext('2d')!
  private points: number[][] = []
  private seed = -1
  constructor() {
    const n = this.node
    n.width = 800
    n.height = 450
    n.id = 'immersion'
    n.setAttribute('aria-hidden', 'true')
    n.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none'
    document.querySelector('canvas')!.after(n)
  }
  update(
    dt: number,
    clock: number,
    seed: number,
    under: boolean,
    depth: number,
    oxygen: number,
    tier: number,
    dark: boolean,
    steady: boolean,
  ) {
    waterEye.value.set(+under, Math.max(0, depth), dark ? 0.29 : 1, tier >= 4 ? 0 : 1)
    if (this.under !== under) {
      this.surface = 0.29
      this.film = under ? 0 : 4
      this.under = under
    }
    const c = this.pen
    this.node.style.display = under || this.film > 0 || this.surface > 0 ? 'block' : 'none'
    if (this.node.style.display === 'none') return
    if (this.seed !== seed) {
      this.seed = seed
      const rng = random(hash(seed, 34, 54))
      this.points = Array.from({ length: 146 }, () => [
        rng() * 800,
        rng() * 550,
        0.12 + rng() ** 4,
        rng() * 6,
      ])
    }
    this.surface = Math.max(0, this.surface - dt)
    this.film = Math.max(0, this.film - dt)
    c.clearRect(0, 0, 800, 450)
    const a = this.film / 4
    if (a > 0) {
      c.fillStyle = 'rgba(155,202,198,' + a ** 6 * 0.22 + ')'
      c.fillRect(0, 0, 800, 450)
    }
    for (let i = 0; i < (under ? (tier >= 4 ? 38 : 146) : 39); i++) {
      const [u, v, s, h] = this.points[i],
        bubble = i % 11 === 0
      const x = under ? u + Math.sin(clock * 0.67 + h) * 13 : u
      const y = under
        ? ((((v - clock * (bubble ? 63 : 11) * s) % 550) + 550) % 550) - 50
        : v + (1 - a) ** 2 * s * 114
      const r = under ? s * (bubble ? 3.7 : 1.25) : s * a * 10
      c.beginPath()
      c.ellipse(x, y, r, r * (under ? 1 : 1.22), h, 0, Math.PI * 2)
      if (under && !bubble) c.fillStyle = 'rgba(194,240,219,' + (dark ? 0.12 : 0.28) + ')'
      else {
        const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0.01, r))
        g.addColorStop(0, 'rgba(10,20,17,0)')
        g.addColorStop(0.76, 'rgba(6,30,31,.14)')
        g.addColorStop(1, 'rgba(209,253,242,.3)')
        c.fillStyle = g
      }
      c.fill()
    }
    if (this.surface > 0) {
      const y = 450 * (under ? this.surface / 0.29 : 1 - this.surface / 0.29)
      c.beginPath()
      for (let x = 0; x <= 800; x += 4)
        c.lineTo(
          x,
          y +
            19 * Math.sin(x * 0.009 + clock * 3) +
            3 * Math.sin(x * 0.058 + clock) +
            1.1 * Math.sin(x * 0.158 + clock),
        )
      for (const width of [58, 32, 19, 12, 6]) {
        c.strokeStyle = 'rgba(16,61,63,.048)'
        c.lineWidth = width
        c.stroke()
      }
      c.strokeStyle = 'rgba(217,244,227,.18)'
      c.lineWidth = 1
      c.stroke()
    }
    if (under) {
      const danger = Math.max(0, 1 - oxygen / 0.36),
        g = c.createRadialGradient(400, 225, 40, 400, 225, 416)
      g.addColorStop(0, 'rgba(0,4,8,' + Math.max(0, 1 - oxygen * 17) + ')')
      g.addColorStop(
        1,
        'rgba(0,6,11,' +
          Math.min(1, 0.38 + danger * (steady ? 0.7 : 0.71 + 0.09 * Math.sin(clock * 8))) +
          ')',
      )
      c.fillStyle = g
      c.fillRect(0, 0, 800, 450)
    }
  }
}
