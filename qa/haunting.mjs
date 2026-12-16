import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const dir = 'output/haunting'
await mkdir(dir, { recursive: true })
const server = process.env.GAME_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 700 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.captions', '1')
    localStorage.setItem('backrooms.steady', '0')
    localStorage.setItem('backrooms.quality', 'Medium')
  })
  const snap = (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  const visit = async (key) => {
    await p.keyboard.press('Backquote')
    if (await p.isVisible('#phrase')) {
      await p.fill('#phrase', 'i am here')
      await p.keyboard.press('Enter')
    }
    await p.click('[data-exhibit="' + key + '"]', { timeout: 8000 })
    await p.waitForSelector('#developer', { state: 'hidden' })
    await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'))
  }
  await p.goto(server?.resolvedUrls.local[0] ?? process.env.GAME_URL)
  await p.click('#begin', { timeout: 60000 })
  await p.click('#flickerNo')
  await p.waitForTimeout(1500)
  for (const id of ['depthEnabled', 'motionBlur', 'autoFocus']) assert(await p.isChecked('#' + id))
  try {
    await visit('telephone')
    await p.waitForSelector('#hint:has-text("Answer telephone")', { timeout: 6000 })
    await p.waitForTimeout(430)
    await snap('phone')
    await p.keyboard.press('Space')
    await p.waitForSelector('#subtitle:has-text("on the line")', { timeout: 2500 })
    console.log(await p.innerText('#subtitle'))
    await p.waitForTimeout(550)
    await snap('answered')
    assert(!(await p.innerText('#hint')).includes('Answer telephone'))
    await p.waitForSelector('#subtitle:has-text("line goes dead")', { timeout: 5000 })
    await snap('dropped')
    await visit('chair')
    await p.waitForTimeout(310)
    await snap('chair')
    await p.waitForSelector('#subtitle:has-text("chair tips")', { timeout: 4500 })
    await p.waitForTimeout(1400)
    await snap('fallen')
    await visit('parcels')
    await p.waitForTimeout(430)
    await snap('stack')
    await p.keyboard.down('w')
    await p.waitForTimeout(1250)
    await p.keyboard.up('w')
    await p.keyboard.down('s')
    await p.waitForTimeout(900)
    await p.keyboard.up('s')
    await p.waitForTimeout(800)
    await snap('boxes')
    await visit('telephone')
    await p.waitForSelector('#hint:has-text("Answer telephone")', { timeout: 6000 })
    await p.keyboard.press('Space')
    await p.waitForSelector('#subtitle:has-text("laughter on the line")', { timeout: 2500 })
    await snap('laughter')
    assert.deepEqual(errors, [])
    console.log('Camera defaults, phone pickup, disconnect and falling chair passed')
  } catch (e) {
    await snap('error')
    console.log(
      errors,
      await p.locator('#subtitle').textContent(),
      await p.locator('#hint').textContent(),
    )
    throw e
  }
} finally {
  await browser.close()
  await server?.close()
}
