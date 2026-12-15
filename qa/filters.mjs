import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/filters/' + (process.argv[2] || 'latest'),
  outDir = 'output/filters-build'
await mkdir(dir, { recursive: true })
const props = () => ({
  name: 'filters',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/main.ts'))
      return code
        .replace(
          'await view.renderer.setAnimationLoop',
          'window.damageQA=setFatalFalls; await view.renderer.setAnimationLoop',
        )
        .replace(
          'view.draw(clock, player)',
          `
 if(window.filterPose){
 const [x,y,z,a,b,c]=window.filterPose
 cam.position.set(x,y,z)
 cam.lookAt(a,b,c)
 }
 view.draw(clock, player)`,
        )
  },
})
await build({ build: { outDir }, plugins: [props()], worker: { plugins: () => [props()] } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 1120, height: 630 } })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 750))
  })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'High')
  })
  p.on('console', (m) => {
    if (m.type() === 'error' && errors.length < 4) console.log(m.text().slice(0, 630))
  })
  p.setDefaultTimeout(18000)
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 20000 })
  await p.click('#flickerNo')

  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  const snap = async (name, pose) => {
    await p.evaluate((a) => (window.filterPose = a), pose)
    await p.waitForTimeout(510)
    if (errors.length) throw new Error(errors[0])
    await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 95 })
  }
  const level = async (i) => {
    await p.locator('#floors button').nth(i).click()
    await p.waitForTimeout(2100)
    await p.waitForFunction(() => !document.querySelector('canvas').hasAttribute('aria-busy'))
  }
  await level(5)
  await p.waitForTimeout(1600)
  await snap('pipe-entrance', [6, 1.68, 10.5, 6, 1.52, 4])
  await snap('pipe-haze', [6, 1.68, 7, 6.58, 1.59, 4.86])
  await snap('pipe-valve', [6, 1.71, 5.9, 7, 1.52, 5.3])
  await snap('pipe-past', [6.32, 1.65, 5.47, 6, 1.64, 1])
  const set = async (id, value) =>
    p.evaluate(
      ([id, value]) => {
        const el = document.getElementById(id)
        if (typeof value === 'boolean') el.checked = value
        else el.value = value
        el.dispatchEvent(new Event('input', { bubbles: true }))
      },
      [id, value],
    )
  await set('filter', 'Broken camera')
  await snap('pipe-glass', [6, 1.68, 8.5, 6, 1.52, 4])
  await p.keyboard.press('Backquote')
  await level(0)
  const pose = [6, 1.7, 10.5, 6, 1.52, 4]
  for (const stock of [
    'Natural',
    'VHS',
    'Monochrome',
    'Night vision',
    'Warm film',
    'Chromatic',
    'Broken camera',
  ]) {
    await set('filter', stock)
    await snap(stock, pose)
  }
  for (const quality of ['Low', 'Medium', 'High', 'Ultra', 'Very Low', 'Ultra Low']) {
    await set('quality', quality)
    await snap(quality, pose)
  }
  // Exercise every preset with damage enabled, in both pipelines. Programmatic
  // events also work while the panel is closed so it never covers a capture.
  const all = await p.locator('#filter option').allTextContents()
  await p.evaluate(() => window.damageQA(3))
  for (const tier of ['Low', 'Medium', 'High', 'Ultra', 'Very Low', 'Ultra Low']) {
    await set('quality', tier)
    for (const stock of all) {
      await set('filter', stock)
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      assert.equal(await p.inputValue('#filter'), stock)
    }
  }
  await set('quality', 'Medium')
  await p.setViewportSize({ width: 1344, height: 576 })
  await snap('wide', pose)
  await p.setViewportSize({ width: 912, height: 684 })
  await snap('narrow', pose)
  await p.setViewportSize({ width: 1120, height: 630 })
  await set('filter', 'Natural')
  await set('mix', '0')
  await snap('strength-zero', pose)
  await set('mix', '100')
  await snap('natural-glass', pose)
  await set('filter', 'Monochrome')
  await snap('mono-glass', pose)
  await set('filter', 'Broken camera')
  await p.keyboard.press('Escape')
  await p.click('#cameraTab')
  await p.selectOption('#print', '4K long edge')
  const ready = p.waitForEvent('download')
  await p.click('#save')
  const photo = await ready
  await photo.saveAs(dir + '/damage.png')
  const image = await readFile(dir + '/damage.png')
  assert.equal(image.readUInt32BE(16), 3840)
  assert.equal(image.readUInt32BE(20), 2160)
  await p.click('#resume')
  await p.evaluate(() => (window.filterPose = null))
  for (const i of [1, 2, 3, 4, 6, 7, 8, 9, 10]) {
    await p.keyboard.press('Backquote')
    await level(i)
    await snap('level-' + i, null)
  }
  await set('mix', '68')
  await p.reload()
  await p.waitForSelector('#begin')
  assert.equal(await p.inputValue('#filter'), 'Broken camera')
  assert.equal(await p.inputValue('#mix'), '68')
  assert.equal(await p.locator('#cracked').count(), 0)
  assert.deepEqual(errors, [])
} finally {
  console.log(errors.slice(0, 2))
  await b.close()
  await server.close()
}
