import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const outDir = 'output/focus-app'
const dir = 'output/focus'
await mkdir(dir, { recursive: true })
await build({ logLevel: 'error', build: { outDir, rollupOptions: { input: 'qa/review.html' } } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mode of ['default', 'gl']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 300))
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    if (mode === 'gl')
      await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
    await page.goto(server.resolvedUrls.local[0] + 'qa/review.html')
    await page.waitForFunction(() => !!window.focusStudy)
    const shots = await page.evaluate(() => window.focusStudy())
    for (const [i, name] of ['far-off', 'far-auto', 'near-off', 'near-auto'].entries()) {
      await writeFile(
        dir + '/' + mode + '-' + name + '.jpg',
        Buffer.from(shots[i].image.split(',')[1], 'base64'),
      )
    }
    const [far, farAuto, near, nearAuto] = shots
    const room = farAuto.center / far.center
    const pillar = nearAuto.center / near.center
    const background = nearAuto.right / near.right
    console.log(mode, { room, pillar, background })
    assert.deepEqual(errors, [])
    // Ratios compare squared edge contrast against the same pose with DOF off.
    assert(room > 0.65, 'Focusing down the hall softened too much of the room')
    assert(pillar > 0.8, 'Close foreground lost focus')
    assert(background < 0.55, 'Background failed to soften at close focus')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
