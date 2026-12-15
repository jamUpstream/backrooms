import { build, preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const outDir = 'output/feature-build',
  dir = 'output/halls/'
await build({
  build: { outDir },
  plugins: [
    {
      name: 'features',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts'))
          return code.replace(
            /await view.renderer.setAnimationLoop/,
            `
 window.review={player,scare,items,menu,get world(){return world},get sound(){return audio}}
 await view.renderer.setAnimationLoop`,
          )
      },
    },
  ],
})
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 810 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await page.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.captions', '1')
    window.pad = {
      connected: true,
      id: 'Simulated controller',
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
  })
  const snap = (name) => page.screenshot({ path: dir + name + '.jpg', quality: 93 })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#begin:visible', { timeout: 45000 })
  await snap('warning')
  await page.click('#begin')
  await page.click('#flickerNo')
  await page.waitForFunction(() => window.review?.items.enabled)
  const button = async (n) => {
    await page.evaluate((n) => (window.pad.buttons[n].pressed = true), n)
    await page.waitForTimeout(140)
    await page.evaluate((n) => (window.pad.buttons[n].pressed = false), n)
    await page.waitForTimeout(140)
  }
  await button(9)
  await page.click('#aidTab')
  await snap('access')
  assert.match(await page.innerText('#padInfo'), /Simulated/)
  await page.click('#resume')
  await button(3)
  assert.equal(await page.evaluate(() => window.review.player.torch), true)
  await button(3)
  const start = await page.evaluate(() => {
    window.pad.axes[1] = -1
    return window.review.player.z
  })
  await page.waitForTimeout(570)
  assert.ok(
    (await page.evaluate(() => {
      window.pad.axes[1] = 0
      return window.review.player.z
    })) < start,
  )
  await page.waitForFunction(
    () => [...window.review.world.tiles.values()].some((t) => t.supply),
    null,
    { timeout: 9000 },
  )
  const item = await page.evaluate(() => {
    const { world, player } = window.review
    const a = [...world.tiles.values()].find((t) => t.supply).supply
    Object.assign(player, { x: a.x, z: a.z + 0.5, pitch: -1.24 })
    return a
  })
  console.log('Pickup', item)
  await page.waitForSelector('#find:visible')
  await page.waitForTimeout(720)
  await snap('supply')
  assert.match(await page.innerText('#find'), /Space.*Pick up/i)
  await page.keyboard.press('g')
  assert.equal(await page.evaluate(() => window.review.items.pack.taken.size), 0)
  await page.keyboard.down('Space')
  assert.equal(await page.evaluate(() => window.review.player.keys.has('Space')), false)
  await page.keyboard.up('Space')
  await button(12)
  await page.waitForSelector('#bag:visible')
  await snap('bag')
  assert.equal(await page.evaluate(() => window.review.items.pack.taken.size), 1)
  await button(1)
  await page.waitForSelector('#bag', { state: 'hidden' })
  await page.keyboard.press('Backquote')
  await page.fill('#phrase', 'i am here')
  await page.keyboard.press('Enter')
  await page.click('#passages button:has-text("Vast hall")')
  await page.waitForFunction(
    () => window.review.world.span > 0 && window.review.world.coverage > 45,
  )
  await page.waitForTimeout(2900)
  await snap('in-game')
  await page.evaluate(() => {
    const { world, player, sound } = window.review
    const tile = [...world.tiles.values()][0]
    tile.phone = { x: player.x + 1, z: player.z - 2 }
    sound.rooms.ring = 0
    sound.rooms.update(world, player)
  })
  await page.waitForSelector('#subtitle:has-text("Telephone")')
  for (const [name, n] of [
    ['steam', 1],
    ['wings', 2],
  ]) {
    await page.evaluate((n) => {
      const { scare, sound } = window.review
      const draw = scare.show.bind(scare)
      window.draw = scare.show
      scare.show = () => draw(0, { variation: n, side: 1, elapsed: 0.65 }, true)
      sound.surprise(scare.event(0, n), 1)
    }, n)
    await page.waitForTimeout(160)
    await snap(name)
    await page.evaluate(() => (window.review.scare.show = window.draw))
  }
  assert.deepEqual(errors, [])
  console.log('Feature smoke passed')
} finally {
  await b.close()
  await server.close()
}
