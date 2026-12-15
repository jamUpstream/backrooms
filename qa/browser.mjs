import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { build, preview } from 'vite'
import { chromium } from 'playwright'
const walk = process.argv.includes('--walk')
const seconds = Number(process.env.WALK_SECONDS || 600)
const level = Number(process.env.WALK_LEVEL || 0)
const startMeters = Number(process.env.WALK_START || 0)
if (walk && (!Number.isFinite(startMeters) || startMeters < 0)) throw Error('Invalid WALK_START')
if (walk && (!Number.isInteger(level) || level < 0 || level > 10))
  throw Error('WALK_LEVEL must be from 0 to 10')
const outDir = walk ? 'output/walk' : 'dist'
const folder = 'output/playwright'
await mkdir(folder, { recursive: true })
if (walk) await build({ build: { outDir, rollupOptions: { input: 'qa/bench.html' } } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--enable-precise-memory-info',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
  })
  const cd = await browser.newBrowserCDPSession()
  console.log(
    browser.version(),
    (await cd.send('SystemInfo.getInfo')).gpu.devices.map((d) => d.deviceString),
  )
  const p = await browser.newPage({
    viewport: walk ? { width: 1920, height: 1080 } : { width: 1366, height: 768 },
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    if (m.type() === 'warning' || walk) console.log(m.text())
  })
  const url = server.resolvedUrls.local[0]
  await p.addInitScript(() => localStorage.setItem('backrooms.intro', 'off'))
  await p.goto(
    url + (walk ? `qa/bench.html?seconds=${seconds}&level=${level}&start=${startMeters}` : ''),
  )
  console.log(
    await p.evaluate(async () => {
      const a = await navigator.gpu?.requestAdapter()
      if (!a) throw Error('Hardware WebGPU required')
      return [a.info.vendor, a.info.architecture]
    }),
  )
  if (walk) {
    await p.click('button:enabled')
    await p.waitForSelector('body[data-result]', { timeout: (seconds + 45) * 1000 })
    const result = JSON.parse(await p.getAttribute('body', 'data-result'))
    assert.equal(result.missing, 0)
    assert.ok(result.meters > (level === 1 ? 0.97 : 1.7) * seconds)
    assert.ok(result.average >= 60)
  } else {
    const snap = async (name) => {
      await p.waitForTimeout(180)
      await p.screenshot({ path: folder + '/' + name + '.jpg', quality: 95 })
    }
    const click = (id) => p.locator(id).click()
    const key = async (k, ms) => {
      await p.keyboard.down(k)
      if (ms < 5000) await p.waitForTimeout(ms)
      else {
        // Match the controller's elapsed time cap during long keyboard walks.
        await p.evaluate(
          (ms) =>
            new Promise((done) => {
              let t = performance.now(),
                remaining = ms
              function tick(now) {
                if (now - t >= 8) {
                  remaining -= Math.min(60, now - t)
                  t = now
                }
                if (remaining <= 0) done()
                else requestAnimationFrame(tick)
              }
              requestAnimationFrame(tick)
            }),
          ms,
        )
      }
      await p.keyboard.up(k)
      await p.waitForTimeout(215)
    }
    let count = 0
    const arrival = async (name) => {
      await p.waitForSelector('canvas[aria-label="' + name + '"]:not([aria-busy])', {
        timeout: 12000,
      })
      console.log('Visited', name)
      await snap('route-' + count++ + '-' + name.replaceAll(' ', '-'))
    }
    await p.click('#begin')
    await p.click('#flickerNo')
    await p.waitForSelector('#hud:visible')
    console.log(
      'Initial scene visible after',
      Math.round(await p.evaluate(() => performance.now())),
      'ms',
    )
    await p.waitForTimeout(1600)
    await arrival('Yellow Rooms')
    await p.keyboard.down('q')
    await snap('lean-left')
    await p.keyboard.up('q')
    await p.keyboard.down('e')
    await snap('lean-right')
    await p.keyboard.up('e')
    await p.waitForTimeout(440)
    await p.keyboard.press('Escape')
    await p.waitForSelector('#panel:visible')
    await snap('camera')
    assert.equal(await p.inputValue('#lens'), '32')
    assert.equal(await p.inputValue('#movement'), '100')
    assert.equal(await p.inputValue('#turnDelay'), '150')
    await p.focus('#turnDelay')
    await p.keyboard.press('Home')
    assert.equal(await p.locator('label:has(#turnDelay) output').innerText(), 'Off')
    await p.keyboard.press('End')
    assert.equal(await p.locator('label:has(#turnDelay) output').innerText(), '180 ms')
    await p.locator('#turnDelay').evaluate((n) => {
      n.value = '150'
      n.dispatchEvent(new Event('input'))
    })
    await p.uncheck('#found')
    assert.ok(await p.locator('#atmosphere').isHidden())
    await snap('without-grade')
    await p.check('#found')
    await p.focus('#mood')
    await p.keyboard.press('End')
    await snap('full-grade')
    await p.locator('#mood').evaluate((n) => {
      n.value = '76'
      n.dispatchEvent(new Event('input'))
    })
    await p.check('#counter')
    await p.uncheck('#bob')
    for (const [quality, width] of [
      ['Low', 983],
      ['Ultra', 2049],
      ['High', 1707],
      ['Medium', 1366],
    ]) {
      await p.selectOption('#quality', quality)
      const actual = await p.locator('canvas').evaluate((c) => c.width)
      assert.ok(Math.abs(actual - width) <= 1)
    }
    for (const filter of [
      'VHS',
      'Night vision',
      'Monochrome',
      'Warm film',
      'Chromatic',
      'Broken camera',
      'Natural',
    ]) {
      await p.selectOption('#filter', filter)
      await snap('filter-' + filter.replaceAll(' ', '-'))
      if (filter === 'Monochrome') {
        const pending = p.waitForEvent('download', { timeout: 6000 })
        await click('#save')
        const still = await pending
        await still.saveAs(folder + '/monochrome.png')
        const data = await readFile(folder + '/monochrome.png')
        const stats = await p.evaluate(
          async (url) => {
            const img = new Image()
            img.src = url
            await img.decode()
            const ctx = new OffscreenCanvas(96, 54).getContext('2d')
            ctx.drawImage(img, 0, 0, 96, 54)
            const rgba = ctx.getImageData(0, 0, 96, 54).data
            let spread = 0,
              dark = 255,
              light = 0
            for (let i = 0; i < rgba.length; i += 4) {
              spread += Math.abs(rgba[i] - rgba[i + 2])
              dark = Math.min(dark, rgba[i])
              light = Math.max(light, rgba[i])
            }
            return { tint: spread / (96 * 54), range: light - dark }
          },
          'data:image/png;base64,' + data.toString('base64'),
        )
        assert.ok(stats.tint < 2 && stats.range > 100, JSON.stringify(stats))
      }
    }
    await p.focus('#fov')
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.locator('label:has(#fov) output').innerText(), '69°')
    await click('#worldTab')
    await snap('controls')
    await p.focus('#volume')
    await p.keyboard.press('ArrowLeft')
    assert.equal(await p.locator('label:has(#volume) output').innerText(), '99%')
    await click('#resume')
    await p.waitForFunction(() => !!document.pointerLockElement)
    await p.keyboard.press('f')
    await p.waitForSelector('#battery:visible')
    await snap('flash')
    await p.keyboard.press('f')
    await p.keyboard.press('p')
    await p.waitForSelector('#hud[hidden]', { state: 'attached' })
    const download = p.waitForEvent('download', { timeout: 6000 })
    await p.keyboard.press('Enter')
    const file = await download
    await file.saveAs(folder + '/capture.png')
    const png = await readFile(folder + '/capture.png')
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.equal(png.readUInt32BE(16), 1366)
    assert.ok(png.length > 100000)
    await key('Space', 350)
    await key('d', 430)
    await p.keyboard.press('Escape')
    await p.waitForSelector('#panel:visible')
    await click('#cameraTab')
    assert.ok(await p.isChecked('#free'))
    await p.selectOption('#print', '4K long edge')
    await p.check('#depthEnabled')
    await p.focus('#dof')
    await p.keyboard.press('End')
    await p.uncheck('#autoFocus')
    await p.focus('#focus')
    await p.keyboard.press('ArrowRight')
    await p.uncheck('#noise')
    await p.uncheck('#optics')
    await snap('photography')
    const high = p.waitForEvent('download', { timeout: 12000 })
    await click('#save')
    await (await high).saveAs(folder + '/focus.png')
    const image = await readFile(folder + '/focus.png')
    assert.equal(image.readUInt32BE(16), 3840)
    assert.ok(image.length > 180000)
    assert.equal(await p.locator('canvas').evaluate((c) => c.width), 1366)
    await p.selectOption('#print', 'Screen')
    await p.check('#noise')
    await p.check('#optics')
    await click('#worldTab')
    await click('#resume')
    await p.keyboard.press('p')
    await p.context().setOffline(true)
    // Travel fixtures now live outside a 50 m exclusion radius. The dedicated
    // transit run drives all seven kinds and the visited-floor controls.
    await key('w', 2350)
    await key('c', 550)
    await snap('walk')
    await p.keyboard.press('Escape')
    await p.waitForSelector('#panel:visible')
    await click('#shuffle')
    assert.equal(await p.getAttribute('canvas', 'aria-label'), 'Yellow Rooms')
    await p.waitForTimeout(2200)
    await p.keyboard.press('Escape')
    await p.fill('#seed', '9907')
    await click('#apply')
    await p.waitForTimeout(2200)
    await p.keyboard.press('Escape')
    assert.equal(await p.inputValue('#seed'), '9907')

    // Follow a real seeded route from spawn, without repositioning the player.
    await p.fill('#seed', '48')
    await click('#apply')
    await p.waitForTimeout(2300)
    await key('w', 33680)
    await key('a', 1650)
    // A delayed animation frame shortens the simulated walk. Keep moving
    // toward the rungs until the controller actually reports the mount.
    await p.keyboard.down('w')
    await p.waitForSelector('#hint:has-text("Climb up")', { timeout: 6500 })
    await p.keyboard.up('w')
    await snap('garage-ladder')
    await key('w', 1510)
    await snap('manual-climb')
    // Stop reversing as soon as we dismount to avoid walking past the ladder.
    await p.waitForSelector('#hint:has-text("S to reverse")')
    await p.keyboard.down('s')
    await p.waitForSelector('#hint:has-text("Climb up")', { timeout: 2500 })
    await p.keyboard.up('s')
    await key('w', 5480)
    await arrival('Parking Garage')
    // The canvas changes its label before the first-arrival camera releases input.
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem('backrooms.arrivals.48') || '[]').includes(3),
    )
    await p.waitForSelector('#hud:visible')
    await p.keyboard.press('Escape')
    await p.waitForSelector('#panel:visible')
    await click('#worldTab')
    await p.locator('#visited button:enabled').first().click()
    await arrival('Yellow Rooms')
    await p.context().setOffline(false)
    await p.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
    await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(id,...rest){return id==='webgl2'?null:get.call(this,id,...rest)}})
    await p.reload()
    await p.waitForSelector('#notice:has-text("WebGPU is unavailable")')
    assert.match(await p.innerText('#notice'), /WebGPU is unavailable/)
  }
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser?.close()
  await server.close()
}
