import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/chromatic'
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mode of ['default', 'webgl']) {
    const p = await browser.newPage({ viewport: { width: 1024, height: 600 } })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 500))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        if (errors.length < 2) console.log(m.text().slice(0, 700))
        errors.push(m.text())
      }
    })
    await p.addInitScript((gl) => {
      if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
      localStorage.setItem('backrooms.intro', 'off')
      localStorage.setItem('backrooms.quality', 'Medium')
    }, mode === 'webgl')
    await p.goto(server.resolvedUrls.local[0])
    await p.waitForSelector('#begin:visible,#notice:visible', { timeout: 60000 })
    if (await p.isVisible('#notice')) throw Error(await p.innerText('#notice'))
    await p.click('#begin')
    await p.click('#flickerYes')
    await p.waitForTimeout(1300)
    const snap = async (name) => {
      await p.waitForTimeout(550)
      await p.screenshot({ path: dir + '/' + mode + '-' + name + '.png' })
      assert.deepEqual(errors, [])
    }
    assert.equal(await p.inputValue('#filter'), 'Chromatic')
    assert.equal(await p.inputValue('#exposure'), '-0.5')
    assert.equal(await p.locator('#cracked').count(), 0)
    await snap('initial')
    await p.keyboard.press('Escape')
    await p.click('#cameraTab')
    await p.setViewportSize({ width: 1366, height: 768 })
    for (const tab of ['world', 'aid', 'encounter', 'camera']) {
      await p.click('#' + tab + 'Tab')
      const columns = await p
        .locator('#' + tab + ' .settings-block')
        .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().x))
      assert(columns[1] > columns[0])
      if (mode === 'default') await snap(tab + '-desktop')
    }
    await p.setViewportSize({ width: 710, height: 690 })
    const left = await p
      .locator('#camera .settings-block')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().x))
    assert.equal(left[0], left[1])
    await p.setViewportSize({ width: 1024, height: 600 })
    await p.selectOption('#filter', 'Natural')
    assert(await p.isHidden('#mixRow'))
    await p.click('#resume')
    await snap('natural')
    await p.keyboard.press('Escape')
    await p.selectOption('#filter', 'Chromatic')
    assert(await p.isVisible('#mix'))
    await snap('settings')
    await p.click('#resume')
    await snap('chromatic')
    const set = async (id, value) =>
      p.locator('#' + id).evaluate((el, v) => {
        if (typeof v === 'boolean') el.checked = v
        else el.value = v
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, value)
    await set('mix', '0')
    await snap('zero')
    await set('mix', '72')
    await set('filter', 'Broken camera')
    await snap('glass')
    await set('filter', 'Chromatic')
    for (const tier of ['Very Low', 'Ultra Low']) {
      await set('quality', tier)
      await snap(tier)
    }
    await p.reload()
    await p.waitForSelector('#begin', { timeout: 60000 })
    assert.equal(await p.inputValue('#filter'), 'Chromatic')
    assert.equal(await p.inputValue('#mix'), '72')
    assert.equal(await p.locator('#cracked').count(), 0)
    assert.deepEqual(errors, [])
    console.log(mode, 'passed')
    await p.close()
  }
} finally {
  await browser.close()
  await server.close()
}
