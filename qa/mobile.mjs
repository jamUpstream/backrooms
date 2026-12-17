import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/mobile-' + (process.argv[2] || 'qa')
await mkdir(dir, { recursive: true })
const site = process.env.LIVE
const server = site ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1,
})
const errors = []
p.on('pageerror', (e) => {
  console.error(e.stack)
  errors.push(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.log(m.text().slice(0, 200))
  }
})
const pause = (ms) => p.waitForTimeout(ms)
const shot = async (n) => {
  await p.screenshot({ path: dir + '/' + n + '.jpg', quality: 88 })
  console.log(n)
}
const tap = (selector) => p.locator(selector).tap({ timeout: 5000 })
const btn = (k) => '[data-touch="' + k + '"]'
const size = async (width, height) => {
  await p.setViewportSize({ width, height })
  await pause(500)
}
const cdp = await p.context().newCDPSession(p)
const finger = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
const point = async (selector, id = 1) => {
  const b = await p.locator(selector).boundingBox()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, id }
}
try {
  await p.addInitScript(
    ({ fallback, intro }) => {
      if (fallback) {
        Object.defineProperty(navigator, 'gpu', { value: undefined })
        Object.defineProperty(document, 'fullscreenEnabled', { value: false })
        Object.defineProperty(Element.prototype, 'webkitRequestFullscreen', { value: undefined })
        if (screen.orientation)
          Object.defineProperty(screen.orientation, 'lock', { value: undefined })
      }
      localStorage.setItem('backrooms.intro', intro ? 'on' : 'off')
      localStorage.setItem('backrooms.entities', 'off')
      // Fresh settings. Older releases stored this even when the control was locked.
      localStorage.setItem('backrooms.vsync', 'on')
      Object.defineProperty(navigator, 'getGamepads', { value: () => [null, window.pad ?? null] })
      window.actions = []
      for (const name of ['keydown', 'keyup'])
        window.addEventListener(name, (e) => window.actions.push(e.code + ':' + name))
    },
    { fallback: !!process.env.GL, intro: !!process.env.INTRO },
  )
  await p.goto(site || server.resolvedUrls.local[0])
  await p.waitForSelector('#rotatePhone[open]')
  await shot('portrait')
  await size(844, 390)
  await p.waitForSelector('#begin', { timeout: 60000 })
  await shot('home')
  await tap('#begin')
  await pause(400)
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), !process.env.GL)
  await shot('choice')
  await tap('#flickerNo')
  if (process.env.INTRO) {
    const skip = btn('skip')
    await p.waitForSelector(skip)
    await shot('intro')
    await finger('touchStart', await point(skip))
    await pause(1300)
    await finger('touchEnd')
  }
  await p.waitForSelector('#touchHud[data-mode=play]', { timeout: 15000 })
  await pause(660)
  await shot('play')
  const defaults = await p.evaluate(() => {
    const input = (id) => document.getElementById(id)
    return [
      input('quality').value,
      input('adaptive').checked,
      input('turnDelay').value,
      input('depthEnabled').checked,
      input('motionBlur').checked,
      input('optics').checked,
      input('found').checked,
      input('toggleCrouch').checked,
      input('swipeGain').value,
      input('swipeGain').max,
      input('vsync').checked,
      input('vsync').disabled,
      input('frameLimit').value,
    ]
  })
  assert.deepEqual(defaults, [
    'Very Low',
    false,
    '0',
    false,
    false,
    false,
    false,
    false,
    '150',
    '400',
    false,
    false,
    '0',
  ])
  const rates = []
  for (let i = 0; i < 4; i++) {
    await pause(550)
    rates.push(await p.innerText('#fps'))
  }
  console.log('mobile defaults', defaults, 'draw rates', rates)
  const ready = () => p.waitForSelector('#touchHud[data-mode=play]:visible')
  for (const hold of [0, 165, 440]) {
    await finger('touchStart', await point(btn('Escape')))
    await pause(hold)
    assert(!(await p.isVisible('#panel')))
    await finger('touchEnd')
    await p.waitForSelector('#panel:visible')
    await pause(320)
    assert(await p.isVisible('#panel'))
    await tap('#resume')
    await ready()
  }
  const stick = await point('#stick')
  await finger('touchStart', stick)
  await finger('touchStart', stick, await point(btn('Escape'), 2))
  await finger('touchEnd', stick)
  await finger('touchEnd')
  await p.waitForSelector('#panel:visible', { timeout: 4000 })
  await tap('#resume')
  await ready()
  console.log('pause stable on taps, holds and second finger')
  const gamepad = async (keys = [], axes = [0, 0, 0, 0]) => {
    await p.evaluate(
      ({ keys, axes }) => {
        window.pad = keys && {
          connected: true,
          id: 'Mobile test',
          mapping: '',
          axes,
          buttons: Array.from({ length: 16 }, (_, i) => ({
            pressed: keys.includes(i),
            value: Number(keys.includes(i)),
          })),
        }
      },
      { keys, axes },
    )
    await pause(200)
  }
  await gamepad([6], [0, -1, 0.6, 0])
  await p.waitForSelector('html.usingPad', { state: 'attached' })
  assert(!(await p.isVisible('#stick')))
  await gamepad([8])
  await p.waitForSelector('#brief:visible')
  await gamepad([])
  await gamepad([9])
  await p.waitForSelector('#panel:visible')
  await pause(340)
  assert(await p.isVisible('#panel'))
  await gamepad([])
  await gamepad([13])
  assert(await p.evaluate(() => document.querySelector('#panel').contains(document.activeElement)))
  await gamepad([1])
  await ready()
  await gamepad(null)
  await p.waitForSelector('#stick:visible')
  const padEvents = await p.evaluate(() => window.actions.splice(0))
  for (const key of ['KeyW', 'ShiftLeft', 'Tab', 'Escape'])
    assert(padEvents.includes(key + ':keydown'))
  for (const key of ['KeyW', 'ShiftLeft', 'Tab']) assert(padEvents.includes(key + ':keyup'))
  console.log('controller connected, moved, opened objective, navigated, resumed and disconnected')
  const start = await point('#stick')
  const look = { id: 2, x: 520, y: 155 }
  await finger('touchStart', start, look)
  const move = { ...start, y: start.y - 63 }
  await finger('touchMove', move, { ...look, x: 605 })
  await pause(650)
  await shot('moving')
  await finger('touchEnd')
  await pause(250)
  await tap(btn('KeyF'))
  await pause(260)
  await shot('light')
  await finger('touchStart', await point(btn('Tab')))
  await pause(350)
  await shot('objective')
  assert(await p.isVisible('#brief'))
  await finger('touchEnd')
  await tap(btn('KeyI'))
  await p.waitForSelector('#bag[open]', { timeout: 3000 })
  await shot('bag')
  await tap('#packClose')
  await tap(btn('KeyJ'))
  await p.waitForSelector('#logbook[open]', { timeout: 3000 })
  await shot('book')
  assert(!(await p.locator('#logbook').innerText()).includes('Hold Tab'))
  await tap('#logbook header button')
  await tap(btn('Escape'))
  await pause(220)
  await shot('menu')
  await tap('#aidTab')
  await tap('#toggleCrouch')
  assert.equal(await p.evaluate(() => localStorage.getItem('backrooms.toggleCrouch')), 'on')
  await shot('aid')
  await tap('#resume')
  await pause(500)
  await size(320, 568)
  await shot('turn')
  assert(await p.isVisible('#rotatePhone'))
  await size(568, 320)
  await shot('small')
  const latch = (state) =>
    p.waitForSelector(btn('KeyC') + '[aria-pressed="' + state + '"]', { timeout: 4000 })
  await tap(btn('KeyC'))
  await latch(true)
  for (const lean of ['KeyQ', 'KeyE']) {
    const key = btn(lean)
    const origin = await point(key)
    const move = await point('#stick', 2)
    await finger('touchStart', origin, move)
    await finger('touchMove', { ...origin, x: origin.x + 4 }, { ...move, y: move.y - 26 })
    await pause(300)
    assert(await p.locator(key).evaluate((el) => el.classList.contains('held')))
    const note = await p.locator('#runNotice').boundingBox()
    const control = await p.locator(key).boundingBox()
    if (note) assert(note.y + note.height <= control.y || note.x + note.width <= control.x)
    await shot('lean-' + lean)
    await finger('touchEnd')
    await latch(true)
  }
  await tap(btn('Escape'))
  await shot('smallmenu')
  await tap('#resume')
  await latch(true)
  await tap(btn('KeyC'))
  await latch(false)
  await pause(400)
  await tap(btn('KeyI'))
  await shot('smallbag')
  await tap('#packClose')
  await size(844, 390)
  await tap(btn('Escape'))
  await tap('#cameraTab')
  await tap('#free')
  await tap('#resume')
  await p.waitForSelector('#touchHud[data-mode=photo]')
  await shot('photo')
  await tap(btn('KeyP'))
  await p.waitForSelector('#touchHud[data-mode=play]')
  await tap(btn('Escape'))
  await tap('#worldTab')
  await tap('#touchDev')
  await p.fill('#phrase', 'i am here')
  await tap('#unlock')
  await p.selectOption('#waterSite', '1,-1')
  await tap('#waterJump')
  await p.waitForSelector('#touchHud.vertical', { timeout: 30000 })
  await shot('swim')
  assert(!(await p.isVisible(btn('KeyQ'))))
  assert.equal(await p.getAttribute(btn('KeyC'), 'aria-pressed'), null)
  await finger('touchStart', await point(btn('KeyC')))
  await p.waitForSelector('#airReadout', { timeout: 5000 })
  await pause(500)
  await shot('diving')
  await finger('touchEnd')
  await finger('touchStart', await point(btn('Space')))
  await p.waitForSelector('#airReadout', { state: 'hidden', timeout: 5000 })
  await finger('touchEnd')
  await shot('surface')
  const eye = await point(btn('KeyR'))
  await finger('touchStart', eye)
  await finger('touchMove', { ...eye, x: eye.x - 50 })
  await finger('touchCancel')
  await pause(120)
  await finger('touchStart', await point('#stick'))
  await size(390, 844)
  await finger('touchEnd')
  assert(await p.isVisible('#rotatePhone'))
  await size(844, 390)
  assert(await p.isVisible('#touchHud'))
  await tap(btn('Escape'))
  await tap('#devTab')
  await tap('[data-exhibit="telephone"]')
  await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'))
  await p.waitForSelector('#hint:has-text("Answer telephone")', { timeout: 30000 })
  await pause(360)
  await shot('phone')
  await tap(btn('Space'))
  await p.waitForSelector('#hint:has-text("Answer telephone")', { state: 'hidden', timeout: 3000 })
  await pause(540)
  await shot('answered')
  const actions = await p.evaluate(() => window.actions)
  console.log(actions)
  for (const k of ['KeyW', 'ShiftLeft', 'Tab', 'KeyF', 'KeyC', 'Space', 'KeyR', 'KeyQ', 'KeyE'])
    for (const kind of ['keydown', 'keyup']) assert(actions.includes(k + ':' + kind))
  assert.deepEqual(errors, [])
} catch (e) {
  await shot('error')
  throw e
} finally {
  await browser.close()
  await server?.close()
}
