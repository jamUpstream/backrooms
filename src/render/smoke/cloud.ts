import * as T from 'three/webgpu'
import { apparition, vigil } from '../glitch/faces'
import { random } from '../../gen/types'
import { envelope, type JumpscareManager } from '../../jumpscares/manager'
import type { Appearance } from '../../entities/peekers/family'

// One seeded density field, rotated through several depths. Keep gradients
// out of the frame loop and render the luminous gaps separately.
export function veil(seed: number, low = false) {
  const tile = document.createElement('canvas')
  const n = (tile.width = tile.height = low ? 96 : 256)
  const ctx = tile.getContext('2d')!,
    r = random(seed)
  const pixels = ctx.createImageData(n, n)
  const noise = Float32Array.from({ length: 128 ** 2 }, () => r() - 0.5)
  const at = (x: number, y: number) => noise[(x & 127) + ((y & 127) << 7)]
  const field = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j
    const u = a * a * (3 - 2 * a),
      v = b * b * (3 - 2 * b)
    return (
      (1 - u) * ((1 - v) * at(i, j) + v * at(i, j + 1)) +
      u * ((1 - v) * at(i + 1, j) + v * at(i + 1, j + 1))
    )
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n - 0.5,
        y = j / n - 0.5
      let s = 0
      for (let k = 1; k <= 32; k *= 2) s += field(23 + x * k * 7, 37 + y * k * 7) / k ** 0.78
      const a = Math.min(1, Math.max(0, (0.383 - Math.hypot(x, y) + s * 0.175) * 5.6))
      const l = 2 + 8 * s
      const id = (i + j * n) * 4
      pixels.data[id] = pixels.data[id + 1] = l
      pixels.data[id + 2] = l + 1
      pixels.data[id + 3] = 255 * (low ? Math.round(4 * a + r() - 0.5) / 4 : a * a * (3 - 2 * a))
    }
  ctx.putImageData(pixels, 0, 0)
  return tile
}
function grin(g: CanvasRenderingContext2D, seed: number, t: number, glow: number) {
  const r = random(seed),
    skew = r() * 0.11 - 0.055
  g.save()
  g.rotate(skew + 0.039 * Math.sin(t * 0.65))
  g.scale(0.97 + 0.05 * Math.sin(t), 1)
  g.shadowColor = 'rgba(255,231,150,.88)'
  g.shadowBlur = 8 + glow * 14
  const enamel = g.createLinearGradient(0, -14, 0, 61)
  enamel.addColorStop(0, '#987f57')
  enamel.addColorStop(0.48, '#fff6d5')
  enamel.addColorStop(0.88, '#dacfb2')
  enamel.addColorStop(1, '#544632')
  g.fillStyle = enamel
  const depth = 34 + Math.sin(t * 1.64) * 4 + glow * 11
  const arch = (x: number) =>
    depth -
    (depth + 6) * x * x +
    skew * 69 * x +
    1.44 * Math.sin(x * 5.1) +
    2.2 * Math.sin(x * 2.9 + t * 0.9)
  g.save()
  g.beginPath()
  for (let i = -48; i <= 48; i++) g.lineTo(i * 1.32, arch(i / 48) - 9 * (1 - (i / 48) ** 2))
  for (let i = 48; i >= -48; i--) g.lineTo(i * 1.32, arch(i / 48) + 12 * (1 - (i / 48) ** 2))
  g.fill()
  g.shadowBlur = 0
  g.clip()
  const cuts = 17 + Math.floor(r() * 7)
  for (let i = 0; i < cuts; i++) {
    const u = ((i + 0.52 + r() * 0.35) * 2) / cuts - 1
    const x = u * 63,
      y = arch(u)
    const angle = u * 0.82 + 0.13 * (r() - 0.5)
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    const shade = g.createLinearGradient(-3, 0, 3, 0)
    shade.addColorStop(0, 'rgba(84,56,23,0)')
    shade.addColorStop(0.5, 'rgba(35,24,13,.79)')
    shade.addColorStop(1, 'rgba(91,71,39,0)')
    g.fillStyle = shade
    g.fillRect(-3, -19, 6, 38)
    g.fillStyle = 'rgba(26,19,13,.78)'
    g.beginPath()
    g.moveTo(-1.3, 17)
    g.lineTo(0.4, 3 - r() * 12)
    g.lineTo(1.37, 16)
    g.fill()
    g.restore()
  }
  // Offset the bites in the two rows, exposing a widening black crescent.
  const gap = 1.8 + glow * 4 + 1.1 * Math.sin(2.3 * t)
  g.fillStyle = '#080605'
  g.beginPath()
  for (const side of [-1, 1])
    for (let i = -42; i <= 42; i++) {
      const x = (side * i) / 42
      g.lineTo(x * 62, arch(x) + side * (gap + (i % 2 ? -2 : 2 + r() * 3)) * (1 - x * x))
    }
  g.fill()
  g.lineWidth = 1.3
  g.strokeStyle = 'rgba(59,43,32,.73)'
  g.beginPath()
  for (let i = -50; i <= 50; i++)
    g.lineTo(i * 1.25, arch(i / 50) + 1.6 * r() + 0.4 * Math.cos(i * 0.6))
  g.stroke()
  g.restore()
  for (const side of [-1, 1]) {
    g.save()
    g.translate(side * (32 + r() * 4), -20 + r() * 6)
    g.rotate(-side * 0.18)
    g.scale(1, 0.47 - 0.09 * side + 0.055 * Math.sin(t * 0.97))
    const iris = g.createRadialGradient(0, 0, 0, 0, 0, 13)
    iris.addColorStop(0, '#fffad8')
    iris.addColorStop(0.59, '#fdf5d9')
    iris.addColorStop(0.84, '#aba180')
    iris.addColorStop(1, '#463d28')
    g.shadowBlur = 16 + glow * 9
    g.fillStyle = iris
    g.beginPath()
    for (let i = 0; i <= 40; i++) {
      const a = (i * Math.PI) / 20
      const x = Math.cos(a)
      g.lineTo((10 + r() * 0.7) * x, (10 + r() * 1.1) * Math.sin(a) * (1 - 0.55 * x * x))
    }
    g.fill()
    g.shadowBlur = 0
    g.fillStyle = '#16150f'
    g.beginPath()
    g.ellipse(-side, 1, 2.95, 6.1, side * 0.18, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#fffef2'
    g.beginPath()
    g.arc(-2, -1, 1.1, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
  g.restore()
}
export class Cloud {
  readonly group = new T.Group()
  private mist: T.Sprite[] = []
  private teeth?: ReturnType<typeof apparition>
  private face: T.Sprite
  private frame = -1
  private image = document.createElement('canvas')
  constructor(
    private e: Appearance,
    readonly low: boolean,
  ) {
    const tex = new T.CanvasTexture(veil(e.seed, low))
    if (low) tex.magFilter = T.NearestFilter
    for (let i = 0; i < (low ? 1 : 6); i++) {
      const p = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false, opacity: 0.8 }))
      this.mist.push(p)
      this.group.add(p)
    }
    this.image.width = this.image.height = 192
    const map = new T.CanvasTexture(this.image)
    map.colorSpace = T.SRGBColorSpace
    this.face = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }))
    this.face.renderOrder = 4
    this.group.add(this.face)
    if (!low) {
      this.teeth = apparition(vigil.smiler)
      this.teeth.renderOrder = 5
      this.group.add(this.teeth)
    }
  }
  draw(camera: T.Camera, motion: boolean) {
    const e = this.e,
      s = e.scale,
      t = motion ? Math.floor(e.age * 12) / 12 : e.age
    const a = t + (e.seed % 89)
    this.group.position.set(e.x, e.site.y + 1.4 + 0.056 * Math.sin(a * 1.8), e.z)
    this.group.quaternion.copy(camera.quaternion)
    this.group.scale.setScalar(s)
    const hunter = e.species === 'hunter',
      follower = e.species === 'follower'
    this.mist.forEach((p, i) => {
      const f = a * (0.24 + i * 0.046) + i * 4.3
      p.position.set(0.092 * Math.sin(f), 0.067 * Math.cos(f * 1.28), i * 0.044 - 0.17)
      p.material.rotation = f * (i % 2 ? -1 : 1)
      const size = 1.72 + 0.226 * Math.sin(f)
      const reach = hunter ? 1.25 : follower ? 0.77 : 1
      p.scale.set(size * reach, size * (follower ? 1.23 : 1), 1)
      if (!this.low && i < 3) {
        p.position.y -= (follower ? 0.39 : hunter ? 0.18 : 0.12) * (1.1 + Math.sin(f) * 0.3)
        p.position.x += 0.2 * Math.sin(1.7 * f)
        p.scale.x *= 0.49
      }
      p.material.opacity = e.reveal * (this.low ? 1 : 0.69)
    })
    const width = hunter ? 1.17 : follower ? 0.89 : 1
    const tilt = (follower ? -0.26 : hunter ? 0.09 : 0) + 0.076 * Math.sin(a * 0.71)
    const frame = this.teeth ? 0 : Math.floor(t * 12)
    if (this.frame !== frame) {
      const g = this.image.getContext('2d')!
      g.setTransform(1, 0, 0, 1, 96, 96)
      g.clearRect(-96, -96, 192, 192)
      if (this.teeth) g.filter = 'blur(10px)'
      grin(g, e.seed, a, e.glow)
      g.filter = 'none'
      this.face.material.map!.needsUpdate = true
      this.frame = frame
    }
    this.face.scale.set(0.754 * width, 0.754, 1)
    this.face.material.rotation = tilt
    this.face.position.set(0.034 * Math.sin(a), 0, 0.116)
    this.face.material.opacity = e.reveal * (0.79 + 0.21 * e.glow)
    if (this.teeth) {
      const m = this.teeth
      m.position.set(this.face.position.x, 0, -0.096)
      m.rotation.set(0.033 * Math.cos(a), 0.086 * Math.sin(a * 1.37), tilt)
      m.scale.set((3.05 + 0.14 * Math.sin(a)) * width, follower ? 3.6 : 3.15, -2.38)
      m.material.opacity = this.face.material.opacity
      m.material.color.setScalar(1.35 + 0.66 * e.glow)
      this.face.material.opacity *= 0.21
      const pos = m.geometry.getAttribute('position'),
        bind = vigil.smiler.p
      const open = 0.12 * Math.sin(a * 1.68) + (hunter ? 0.43 * e.glow : 0)
      for (let i = 0; i < bind.count; i++) {
        const y = bind.getY(i),
          x = bind.getX(i)
        const lid = T.MathUtils.smoothstep(y, 0.009, 0.015)
        const narrow = 0.19 * Math.sin(a * 0.71) + (hunter ? 0.28 * e.glow : 0)
        pos.setY(
          i,
          y +
            open * Math.min(0, y + 0.019) +
            x * 0.08 * Math.sin(a) -
            lid * narrow * (y - 0.025 - 0.003 * Math.sign(x)),
        )
      }
      pos.needsUpdate = true
    }
  }
  dispose() {
    this.group.removeFromParent()
    this.teeth?.geometry.dispose()
    this.teeth?.material.dispose()
    this.mist[0].material.map!.dispose()
    this.face.material.map!.dispose()
    for (const p of [...this.mist, this.face]) p.material.dispose()
  }
}

export class Engulf {
  private screen = document.createElement('canvas')
  private smoke?: HTMLCanvasElement
  private seed = -1
  constructor() {
    const c = this.screen
    c.width = 1280
    c.height = 720
    c.style.cssText =
      'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:3'
    c.setAttribute('aria-hidden', 'true')
  }
  draw(a: JumpscareManager['active']) {
    const c = this.screen
    if (!a || (a.kind !== 'smile' && a.mode !== 'off')) {
      if (c.isConnected) c.remove()
      return
    }
    if (!c.isConnected) document.body.append(c)
    const u = a.time / a.length
    const { size, alpha, dim, shake } = envelope(u, a.mode)
    const g = c.getContext('2d')!
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, c.width, c.height)
    g.globalAlpha = a.kind === 'face' ? 0.46 * Math.sin(Math.PI * u) ** 2 : dim
    g.fillStyle = 'black'
    g.fillRect(0, 0, c.width, c.height)
    if (!alpha) return
    if (this.seed !== a.seed) {
      this.seed = a.seed
      this.smoke = veil(a.seed)
    }
    g.translate(640 + shake * Math.sin(u * 113) * 22, 360 + shake * Math.sin(u * 164) * 19)
    for (let i = 0; i < 5; i++) {
      g.save()
      g.rotate(i * 4 + u * (i - 2))
      const w = size * (554 + i * 96)
      g.globalAlpha = alpha * 0.74
      g.drawImage(this.smoke!, -w / 2, -w / 2, w, w)
      g.restore()
    }
    g.globalAlpha = alpha
    g.filter = 'blur(1.35px)'
    g.scale(size * 1.71, size * 1.71)
    grin(g, a.seed, a.time, 1)
    g.filter = 'none'
  }
}
