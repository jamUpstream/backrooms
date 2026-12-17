import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const dir = 'output/playwright/' + (process.argv[2] || 'furniture')
await mkdir(dir, { recursive: true })
const server = process.env.LIVE ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1072, height: 670 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 195))
      errors.push(m.text())
    }
  })
  await p.addInitScript(() => localStorage.setItem('backrooms.intro', 'off'))
  const url = process.env.LIVE || server.resolvedUrls.local[0]
  await p.goto(url)
  await p.click('#begin', { timeout: 60000 })
  await p.waitForFunction(() => document.fullscreenElement === document.documentElement)
  console.log('Fullscreen OK')
  await p.click('#flickerYes')
  await p.waitForTimeout(1200)
  assert.equal(await p.isVisible('#exhibits'), false)
  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#exhibits button')
  const snap = (label) => p.screenshot({ path: dir + '/' + label + '.jpg', quality: 94 })
  await snap('dev')
  const all = await p
    .locator('[data-exhibit]')
    .evaluateAll((els) => els.map((e) => e.dataset.exhibit))
  const keys =
    process.argv.length > 3
      ? process.argv.slice(3)
      : [...all, 'Slide', 'Swings', 'Ball pit', 'play']
  for (const [i, key] of keys.entries()) {
    if (i) await p.keyboard.press('Backquote')
    const castle = !all.includes(key)
    const button = castle
      ? p.locator('#motionProps button', { hasText: key })
      : p.locator('[data-exhibit="' + key + '"]')
    await button.click()
    await p.waitForSelector('#developer', { state: 'hidden', timeout: 6000 })
    await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'), undefined, {
      timeout: 60000,
    })
    await p.waitForSelector('#runNotice', { state: 'hidden' })
    await p.waitForTimeout(castle ? 1670 : 940)
    console.log(key, await p.locator('canvas').first().getAttribute('aria-label'))
    await snap(key)
  }
  await p.evaluate(() => document.exitFullscreen())
  await p.addInitScript(() =>
    Object.defineProperty(Element.prototype, 'requestFullscreen', {
      value: () => Promise.reject(new Error('blocked')),
    }),
  )
  await p.reload()
  await p.click('#begin', { timeout: 60000 })
  await p.click('#flickerNo')
  await p.waitForSelector('#loader', { state: 'hidden' })
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), false)
  assert.deepEqual(errors, [])
  console.log('Denied fullscreen fallback OK')
} finally {
  await browser.close()
  await server?.close()
}
