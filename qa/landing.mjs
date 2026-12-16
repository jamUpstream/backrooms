import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/' + (process.argv[2] || 'survey')
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
p.setDefaultTimeout(45000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const shot = (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 88 })
const click = (id) => p.click('#' + id)
const wait = (ms) => p.waitForTimeout(ms)
const dev = async () => {
  for (let retry = 0; retry < 6; retry++) {
    await p.keyboard.press('Backquote')
    await wait(400)
    if ((await p.isVisible('#developer')) || (await p.isVisible('#phrase'))) break
  }
  if (await p.isVisible('#phrase')) {
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
  }
  await p.waitForSelector('#developer')
}
try {
  await p.addInitScript((gl) => {
    if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
    for (const [k, v] of Object.entries({
      intro: 'off',
      quality: 'Medium',
      entities: 'normal',
      vsync: 'off',
    }))
      localStorage.setItem('backrooms.' + k, v)
  }, !process.env.GPU)
  await p.goto(process.env.LIVE || server.resolvedUrls.local[0])
  await click('begin')
  await click('flickerNo')
  await wait(1800)

  const ready = () =>
    p.waitForFunction(() => !document.querySelector('canvas').hasAttribute('aria-busy'))
  const hint = (label) =>
    p.waitForFunction(
      (l) =>
        !document.querySelector('#hint').hidden &&
        document.querySelector('#hint').textContent.includes(l),
      label,
      { timeout: 16000 },
    )
  await dev()
  await p.click('#passages [data-kind="lift"]')
  await ready()
  await hint('Call elevator')
  await shot('closed')
  await p.keyboard.down('w')
  await wait(1190)
  await p.keyboard.up('w')
  await hint('Call elevator')
  await shot('threshold')
  // Back off the sill so both sliding leaves are visible during the call.
  await p.keyboard.down('s')
  await wait(515)
  await p.keyboard.up('s')
  await hint('Call elevator')
  await p.keyboard.press('Space')
  await wait(430)
  await shot('opening')
  await hint('Step inside')
  await shot('open')
  await p.keyboard.down('w')
  await hint('Ride elevator')
  await p.keyboard.up('w')
  await wait(320)
  await shot('cabin')
  const level = await p.locator('body>canvas').first().getAttribute('aria-label')
  await p.keyboard.press('Space')
  await p.waitForFunction(
    (prev) => document.querySelector('body>canvas').getAttribute('aria-label') !== prev,
    level,
  )
  await wait(1300)
  await p.waitForSelector('#chapter', { state: 'hidden' })
  await p.waitForSelector('#hud')
  await shot('arrived')
  console.log('Ride', level, await p.locator('body>canvas').first().getAttribute('aria-label'))
  if (!process.env.LIFT) {
    await dev()
    await p.selectOption('#waterSite', '1,1')
    await click('waterJump')
    await ready()
    await wait(800)
    for (let i = 0; i < 2; i++) {
      await p.keyboard.down('Control')
      await p.waitForSelector('#airReadout')
      await wait(610)
      await p.keyboard.up('Control')
      await shot('under' + i)
      await p.keyboard.down('Space')
      await p.waitForSelector('#airReadout', { state: 'hidden' })
      await p.keyboard.up('Space')
      await wait(400)
      await shot('spray' + i)
    }
    await wait(5300)
    await shot('clear')
    await dev()
    await p.selectOption('#waterKind', 'undertow')
    await click('showFish')
    await ready()
    await wait(1070)
    await shot('undertow')
  }
  assert.deepEqual(errors, [])
  console.log('Elevator and water checks complete')
} catch (e) {
  await shot('problem')
  console.log(errors)
  throw e
} finally {
  await browser.close()
  await server.close()
}
