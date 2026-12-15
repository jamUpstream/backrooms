import { random } from '../gen/types'
import type { Disturbance } from '../entities/disturbance'

// Screen-space effects share the existing safe encounter window. The lens
// clears immediately on pause, transitions or a change of comfort settings.
export class Scare {
  private canvas = document.createElement('canvas')
  private ctx = this.canvas.getContext('2d')!
  private cloud = document.createElement('canvas')
  constructor() {
    const c = this.canvas
    c.width = 960
    c.height = 540
    c.hidden = true
    c.style.cssText =
      'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2'
    c.setAttribute('aria-hidden', 'true')
    const tile = this.cloud
    tile.width = tile.height = 256
    const g = tile.getContext('2d')!
    const rng = random(726)
    for (let j = 0; j < 180; j++) {
      const a = rng() * 6.28,
        d = rng() * 97,
        x = 128 + Math.cos(a) * d,
        y = 128 + Math.sin(a) * d
      const puff = g.createRadialGradient(x, y, 0, x, y, 14 + rng() * 32)
      puff.addColorStop(0, 'rgba(223,219,195,.29)')
      puff.addColorStop(1, 'rgba(163,167,161,0)')
      g.fillStyle = puff
      g.fillRect(0, 0, 256, 256)
    }
  }
  event(l: number, n: number) {
    return l === 5 || n % 4 === 1 ? 'steam' : n % 4 === 2 ? 'wings' : ''
  }
  show(l: number, e: Disturbance, allow: boolean) {
    const type = this.event(l, e.variation),
      t = e.elapsed - 0.34
    this.canvas.hidden = !allow || !type || t < 0 || t > 0.81
    if (this.canvas.hidden) {
      if (this.canvas.isConnected) this.canvas.remove()
      return
    }
    if (!this.canvas.isConnected) document.body.append(this.canvas)
    const g = this.ctx,
      r = random(e.variation),
      s = e.side
    g.clearRect(0, 0, 960, 540)
    for (let i = 0; i < 34; i++) {
      const a = r() * 6.28,
        f = r(),
        life = (t - 0.23 * r()) * (1.25 + f)
      if (life <= 0 || life > 1) continue
      g.save()
      g.globalAlpha = Math.min(1, life * 8) * (1 - life)
      if (type === 'steam') {
        const size = 60 + life * (760 + f * 400)
        g.translate(
          480 + s * (499 - 930 * life) + Math.sin(a) * size * 0.42,
          287 + Math.cos(a) * size * 0.42 - 140 * life,
        )
        g.rotate(a + life)
        g.drawImage(this.cloud, -size / 2, -size / 2, size, size)
      } else {
        const size = 5 + life * life * (90 + 260 * f)
        g.translate(
          480 + s * (224 - 680 * life) + Math.sin(a) * (148 + 460 * life),
          262 + Math.cos(a) * (150 + 480 * life),
        )
        g.rotate(a * 0.65 + s * life * 3)
        g.fillStyle = '#130f0c'
        for (const k of [-1, 1]) {
          g.save()
          g.scale(k * size * (0.24 + 0.76 * Math.abs(Math.cos(t * 29 + a))), size)
          g.beginPath()
          g.moveTo(0, 0.22)
          g.bezierCurveTo(0.36, 0.6, 0.6, 0.19, 0.45, -0.03)
          g.bezierCurveTo(0.82, 0.01, 1, -0.24, 0.89, -0.72)
          g.quadraticCurveTo(0.4, -0.61, 0, 0)
          g.fill()
          g.restore()
        }
      }
      g.restore()
    }
  }
}
