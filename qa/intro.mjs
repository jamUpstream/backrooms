import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
const run = process.argv[2] ?? 'final',
  bench = run === 'benchmark'
const folder = 'output/intro/' + run
await mkdir(folder, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({
    viewport: bench ? { width: 1920, height: 1080 } : { width: 1152, height: 648 },
  })
  const errors = []
  function error(msg) {
    if (errors.length < 2) console.log(msg.slice(0, 800))
    errors.push(msg.slice(0, 160))
  }
  p.on('pageerror', (e) => error(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') error(m.text())
    if (m.type() === 'warning' && m.text().includes('WGSL')) console.log(m.text().slice(0, 240))
  })
  await p.addInitScript(() => {
    window.log = []
    window.stats = []
    const watch = (t) => {
      const v = document.querySelector('#progress')?.value
      if (v != null && v !== window.log.at(-1)) window.log.push(v)
      const time = document.querySelector('#opening')?.dataset.time
      if (time && time !== window.stats.at(-1)?.time) window.stats.push({ time, t })
      requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
  })
  const shots = []
  async function snap(name) {
    if (bench) return
    const data = await p.screenshot({ path: folder + '/' + name + '.jpg', quality: 93 })
    shots.push(data.toString('base64'))
  }
  await p.addInitScript(() => localStorage.setItem('backrooms.quality', 'Medium'))
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForSelector('#begin:visible,#notice:visible', { timeout: 18000 })
  console.log(
    await p.locator('#notice').textContent(),
    await p.evaluate(() => [window.log.length, window.log.at(-1)]),
  )
  const progress = await p.evaluate(() => window.log)
  assert.equal(progress.at(-1), 100)
  assert(progress.length > 5 && progress.every((v, i) => !i || v > progress[i - 1]))
  await snap('loader')
  await p.click('#begin', { timeout: 3000 })
  await p.click('#flickerNo')
  await p.waitForSelector('#opening:visible', { timeout: 3000 })
  await p.keyboard.press('f')
  await p.keyboard.down('w')
  await p.waitForTimeout(340)
  await p.keyboard.up('w')
  if (!bench)
    for (const t of [1.3, 2.52, 3.82, 5.48, 6.98, 8.45, 9.8, 11.45, 12.58]) {
      await p.waitForFunction(
        (x) => Number(document.querySelector('#opening').dataset.time) >= x,
        t,
      )
      await snap('wake-' + t)
    }
  await p.waitForSelector('#hud:visible', { timeout: 18000 })
  const stats = await p.evaluate(() => {
    const a = window.stats
    const dt = a.slice(1).map(({ t }, i) => t - a[i].t)
    return {
      frames: a.length,
      ms: a.at(-1).t - a[0].t,
      fps: (1000 * (a.length - 1)) / (a.at(-1).t - a[0].t),
      peak: Math.max(...dt),
      locked: !!document.pointerLockElement,
      quality: document.querySelector('#quality').value,
      adapter: (() => {
        const gl = document.createElement('canvas').getContext('webgl2')
        return gl?.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
        )
      })(),
    }
  })
  console.log(stats)
  await writeFile(folder + '/stats.json', JSON.stringify(stats))
  assert.equal(stats.quality, 'Medium')
  assert(stats.locked)
  await snap('standing')
  await p.keyboard.press('f')
  await p.waitForTimeout(150)
  assert(await p.isHidden('#battery'))
  await p.keyboard.down('w')
  await p.waitForSelector('#pickup:visible', { timeout: 4000 })
  await p.keyboard.up('w')
  await p.waitForTimeout(190)
  await snap('pickup')
  await p.keyboard.press('f')
  await p.waitForSelector('#battery:visible', { timeout: 3000 })
  await p.waitForSelector('#pickup', { state: 'hidden', timeout: 3000 })
  await snap('torch')
  await p.keyboard.press('f')
  await p.waitForSelector('#battery', { state: 'hidden', timeout: 3000 })
  await p.keyboard.press('Escape')
  await p.click('#worldTab', { timeout: 3000 })
  await p.click('#replay')
  await p.waitForSelector('#opening:visible')
  await p.keyboard.down('Space')
  await p.waitForSelector('#hud:visible', { timeout: 3000 })
  await p.keyboard.up('Space')
  await p.keyboard.press('f')
  await p.waitForSelector('#battery:visible', { timeout: 3000 })
  await p.keyboard.press('Escape')
  await p.waitForSelector('#panel:visible')
  await p.click('#worldTab')
  await p.uncheck('#introOn')
  await p.click('#restart')
  await p.waitForSelector('#hud:visible')
  assert(await p.isHidden('#opening'))
  await p.keyboard.press('f')
  await p.waitForSelector('#battery:visible', { timeout: 3000 })
  assert.equal(await p.evaluate(() => localStorage.getItem('backrooms.intro')), 'off')
  console.log('intro preference, skip, pickup, torch ok', errors.length, 'errors')
  if (shots.length) {
    const enc = await p.evaluate(async (shots) => {
      const cv = document.createElement('canvas')
      cv.width = 1056
      cv.height = 198 * Math.ceil(shots.length / 3)
      for (const [i, b] of shots.entries()) {
        const im = new Image()
        im.src = 'data:image/jpeg;base64,' + b
        await im.decode()
        cv.getContext('2d').drawImage(im, (i % 3) * 352, Math.floor(i / 3) * 198, 352, 198)
      }
      return cv.toDataURL('image/jpeg', 0.91).split(',')[1]
    }, shots)
    await writeFile(folder + '/sheet.jpg', Buffer.from(enc, 'base64'))
  }
  assert.equal(errors.length, 0)
} finally {
  await b.close()
  await server.close()
}
