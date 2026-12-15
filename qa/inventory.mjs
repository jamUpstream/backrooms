import { build, preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const folder = 'output/playwright/inventory/'
const outDir = 'output/inventory-build'
await mkdir(folder, { recursive: true })
await build({
  build: { outDir },
  plugins: [
    {
      name: 'inventory-check',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts'))
          return code.replace(
            'await view.renderer.setAnimationLoop',
            'window.play={items,player};await view.renderer.setAnimationLoop',
          )
      },
    },
  ],
})
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    window.pad = {
      connected: true,
      id: 'Simulated controller',
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.click('#begin', { timeout: 50000 })
  await page.click('#flickerNo')
  await page.waitForFunction(() => window.play?.items.enabled)
  const key = (k) => page.keyboard.press(k)
  const slot = (n) => page.locator('[data-slot="' + n + '"]')
  const use = page.locator('#packUse')
  const snap = async (name) => {
    await page.mouse.move(4, 4)
    await page.waitForTimeout(200)
    await page.screenshot({ path: folder + name + '.jpg', quality: 95 })
    assert.equal(
      await page.evaluate(() =>
        [...document.querySelectorAll('#bag img')].every((i) => i.complete && i.naturalWidth > 0),
      ),
      true,
    )
  }
  const counts = () => page.evaluate(() => window.play.items.pack.count)
  const title = () => page.innerText('#packName')
  await key('i')
  await page.waitForSelector('#bag:visible')
  await page.waitForTimeout(600)
  await snap('empty')
  assert.equal(await page.locator('#stock button').count(), 9)
  await slot(1).click()
  assert(await use.isDisabled())
  await key('Escape')
  await page.waitForSelector('#bag', { state: 'hidden' })
  await page.waitForTimeout(350)
  await page.evaluate(() => {
    const { items, player } = window.play
    Object.assign(player, { battery: 0.15, stamina: 0.26 })
    Object.assign(items.pack, { count: [2, 1], pages: new Set([0, 2, 3, 5]) })
  })
  await key('i')
  await slot(1).click()
  await snap('battery')
  assert.deepEqual(await counts(), [2, 1])
  assert.match(await use.innerText(), /Use/)
  await use.click()
  assert.deepEqual(await counts(), [1, 1])
  assert.equal(await page.innerText('#packCharge'), '80%')
  await key('1')
  assert(await use.isDisabled())
  assert.deepEqual(await counts(), [0, 1])
  await slot(2).click()
  await snap('almond')
  await use.click()
  assert.equal(await page.innerText('#packStamina'), '100%')
  assert.deepEqual(await counts(), [0, 0])
  assert(await use.isDisabled())
  await slot(5).click()
  assert.equal(await title(), 'Acoustics')
  assert.match(await page.innerText('#packDetail'), /Sound carries/)
  assert(await use.isHidden())
  await snap('slip')
  await key('ArrowLeft')
  assert.equal(await title(), 'Maintenance')
  await slot(0).click()
  const unlit = await page.getAttribute('#packArt', 'src')
  await snap('flashlight')
  await use.click()
  assert.notEqual(await page.getAttribute('#packArt', 'src'), unlit)
  assert.equal(
    await page.getAttribute('#packArt', 'src'),
    await slot(0).locator('img').getAttribute('src'),
  )
  await snap('flashlight-on')
  assert.equal(await page.evaluate(() => window.play.player.torch), true)
  await page.setViewportSize({ width: 640, height: 760 })
  await snap('small')
  await page.setViewportSize({ width: 960, height: 540 })
  await snap('compact')
  await page.click('#packClose')
  await page.waitForSelector('#bag', { state: 'hidden' })
  await page.waitForTimeout(410)
  const pad = async (i) => {
    await page.evaluate((i) => (window.pad.buttons[i].pressed = true), i)
    await page.waitForTimeout(150)
    await page.evaluate((i) => (window.pad.buttons[i].pressed = false), i)
    await page.waitForTimeout(150)
  }
  await pad(12)
  await page.waitForSelector('#bag:visible', { timeout: 3000 })
  await pad(15)
  assert.equal(await title(), 'Battery')
  await pad(14)
  assert.equal(await title(), 'Flashlight')
  await pad(0)
  await pad(0)
  assert.equal(await page.evaluate(() => window.play.player.torch), false)
  await pad(1)
  await page.waitForSelector('#bag', { state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('Inventory smoke passed')
} finally {
  await browser.close()
  await server.close()
}
