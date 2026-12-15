import * as T from 'three/webgpu'
import { random } from '../gen/types'

// The paper outside a brush stroke stays white for multiplicative printing.
// Keep a clean margin on every slice for clamp-to-edge on long walls.
let atlas: T.DataArrayTexture | undefined
export function wallInk() {
  if (atlas) return atlas
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const bytes = new Uint8Array(512 * 256 * 4 * 10).fill(255)
  const rnd = random(0x5ab781)
  const jitter = (n: number) => (rnd() - 0.5) * n
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  function line(x: number, y: number, dx: number, dy: number, width: number) {
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
  }
  function letters(text: string, y: number, w: number, size: number, rough = 1) {
    ctx.font = 'bold ' + size + 'px "Segoe Print", "Comic Sans MS", cursive'
    ctx.save()
    ctx.translate(256 - w / 2, y)
    ctx.scale(w / ctx.measureText(text).width, 1)
    for (const ch of text) {
      ctx.save()
      ctx.translate(0, jitter(9) * rough)
      ctx.rotate(jitter(0.15) * rough)
      ctx.transform(1, 0, -0.12 + jitter(0.13) * rough, 1 + jitter(0.17) * rough, 0, 0)
      ctx.fillText(ch, 0, 0)
      ctx.restore()
      ctx.translate(ctx.measureText(ch).width, 0)
    }
    ctx.restore()
  }
  for (let layer = 1; layer <= 9; layer++) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 512, 256)
    ctx.save()
    ctx.beginPath()
    ctx.rect(9, 9, 494, 238)
    ctx.clip()
    ctx.fillStyle = ctx.strokeStyle = layer >= 6 ? '#740f0a' : '#241d19'
    ctx.translate(256, 128)
    ctx.rotate(layer === 1 ? -0.056 : jitter(0.154))
    ctx.translate(-256, -128)
    if (layer === 9) {
      ctx.textAlign = 'center'
      ctx.fillStyle = '#1b1917'
      ctx.font = 'bold 50px sans-serif'
      ctx.fillText('LAST DAY', 256, 92)
      ctx.font = '900 118px sans-serif'
      ctx.fillStyle = '#9a0906'
      ctx.fillText('SALE', 256, 198)
    } else if (layer === 1) {
      letters('created by', 83, 159, 28, 0.45)
      letters('jamUpstream', 158, 452, 72, 0.52)
      for (let i = 0; i < 5; i++)
        line(94 + jitter(24), 185 + jitter(6), 351 + jitter(70), -9 + jitter(9), 0.8 + rnd() * 2)
    } else if (layer === 2) {
      letters('IT HEARD', 111, 327, 66)
      letters('ME', 191, 146, 91)
      line(321, 91, 55, 13, 3)
    } else if (layer === 3) {
      letters('NOT AN EXIT', 137, 439, 69)
      for (let i = 0; i < 4; i++) {
        line(362, 175 + jitter(7), -219, 13, 2)
        line(140, 189, 44, -32 + jitter(12), 2)
        line(140, 189, 56, 18 + jitter(12), 2)
      }
    } else if (layer === 4) {
      for (let i = 0; i < 13; i++) {
        const x = 47 + (i % 5) * 91,
          y = 28 + Math.floor(i / 5) * 72
        for (let j = 0; j < 4; j++)
          line(x + j * 15, y + jitter(11), -10 + jitter(10), 49 + jitter(13), 3 + rnd() * 4)
        line(x - 18, y + 40, 82, -29 + jitter(14), 3)
      }
    } else if (layer === 5) {
      letters('same room', 143, 397, 78)
      for (let i = 0; i < 3; i++) line(55 + jitter(21), 178 + jitter(11), 393, -9 + jitter(11), 2)
    } else {
      // Dried fingertip tracks split into fine streaks as the pigment runs out.
      const palm = layer === 6
      if (palm) {
        // Discontinuous pressure along the palm, finger pads and joints.
        const dab = (x: number, y: number, w: number, h: number, a: number) => {
          for (let k = 0; k < 75; k++) {
            ctx.globalAlpha = 0.18 + rnd() * 0.31
            ctx.beginPath()
            ctx.ellipse(
              x + jitter(w),
              y + jitter(h),
              w * (0.11 + rnd() * 0.45),
              h * (0.16 + rnd() * 0.49),
              a,
              0,
              Math.PI * 2,
            )
            ctx.fill()
          }
        }
        dab(231, 96, 34, 14, -0.14)
        dab(222, 117, 18, 27, -0.56)
        dab(253, 113, 12, 26, 0.29)
        dab(244, 136, 15, 8, 0.32)
        for (const [x, y, dx, dy] of [
          [212, 111, -33, -26],
          [209, 85, -19, -47],
          [225, 80, -7, -56],
          [242, 80, 5, -51],
          [258, 84, 16, -38],
        ]) {
          for (const v of [0.24, 0.6, 0.97])
            dab(x + dx * v, y + dy * v, 6, Math.abs(dy) * 0.19, -Math.atan2(dx, -dy))
        }
        for (let j = 0; j < 80; j++) {
          const x = 211 + rnd() * 48
          ctx.globalAlpha = rnd() * 0.29
          line(x, 98 + jitter(28), 8 + rnd() * 25, 27 + rnd() * 54, rnd() * 3)
        }
      } else if (layer === 7) letters('RUN', 132, 283, 115)
      else
        for (let j = 0; j < 5; j++)
          for (let k = 0; k < 43; k++) {
            ctx.globalAlpha = 0.18 + rnd() * 0.54
            const start = 44 + rnd() * 72
            line(start, 38 + 23 * j + jitter(11), 110 + rnd() * 232, 62 + jitter(12), rnd() * 3)
          }
      for (let i = 0; i < (palm ? 12 : 37); i++) {
        ctx.globalAlpha = 0.22 + rnd() * 0.64
        const x = palm ? 238 + jitter(52) : 125 + rnd() * 250
        const y = palm ? 117 : 92 + rnd() * 50
        const h = (232 - y) * rnd() ** 2
        const dx = palm ? h * 0.24 : jitter(4)
        line(x, y, dx, h, 0.6 + rnd() * 3)
        line(x + dx, y + h, 0, 1, 1 + rnd() * 4)
      }
      for (let i = 0; i < 385; i++) {
        const x = 246 + jitter(434) * rnd()
        line(x, 125 + jitter(222), 0, 1, rnd() ** 4 * 5 + 0.4)
      }
    }
    ctx.restore()
    const image = ctx.getImageData(0, 0, 512, 256).data
    for (let j = 0; j < image.length; j += 4) {
      if (image[j] === 255) continue
      const fade = rnd() < 0.06 ? rnd() : 0.03 + rnd() * 0.18
      for (let k = 0; k < 3; k++) image[j + k] += (255 - image[j + k]) * fade
    }
    bytes.set(image, layer * image.length)
  }
  atlas = new T.DataArrayTexture(bytes, 512, 256, 10)
  atlas.magFilter = T.LinearFilter
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.generateMipmaps = true
  atlas.needsUpdate = true
  return atlas
}
