import { build, preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const outDir = 'output/gl-build'
await build({ build: { outDir } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 2) console.log(m.text().slice(0, 850))
      errors.push(m.text())
    }
  })
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: undefined })
    localStorage.setItem('backrooms.intro', 'off')
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForSelector('#begin:visible,#notice:visible', { timeout: 35000 })
  if (await p.isVisible('#notice')) throw Error(await p.innerText('#notice'))
  await p.click('#begin')
  await p.click('#flickerYes')
  await p.waitForTimeout(1100)
  await p.screenshot({ path: 'output/halls/webgl.jpg' })
  await p.keyboard.press('Escape')
  await p.click('#aidTab')
  await p.check('#captions')
  await p.locator('#bindings button').first().click()
  await p.keyboard.press('j')
  assert.equal(await p.locator('#bindings button').first().innerText(), 'J')
  await p.keyboard.press('Escape')
  await p.waitForTimeout(350)
  await p.keyboard.down('j')
  await p.waitForTimeout(1000)
  await p.keyboard.up('j')
  await p.screenshot({ path: 'output/halls/webgl2.jpg' })
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (id, ...rest) {
      return id === 'webgl2' ? null : get.call(this, id, ...rest)
    }
  })
  await p.reload()
  await p.waitForSelector('#notice:visible')
  console.log(await p.innerText('#notice'))
  assert.deepEqual(errors.slice(0, 1), [])
} finally {
  await b.close()
  await server.close()
}
