import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir = 'output/optics'
await mkdir(dir, { recursive: true })
const local = !process.env.GAME_URL
const server = local ? await preview({ preview: { host: '127.0.0.1', port: 0 } }) : null
const b = await chromium.launch({ channel: 'chrome' })
try {
  for (const mode of local ? ['default', 'gl'] : ['live']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 500))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        if (errors.length < 2) console.error(m.text().slice(0, 660))
        errors.push(m.text())
      }
    })
    await p.addInitScript((gl) => {
      if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
      localStorage.setItem('backrooms.intro', 'off')
      localStorage.setItem('backrooms.quality', 'Medium')
      localStorage.setItem('backrooms.entities', 'off')
    }, mode === 'gl')
    await p.goto(server?.resolvedUrls.local[0] ?? process.env.GAME_URL)
    await p.waitForSelector('#notice:visible,#begin:visible', { timeout: 60000 })
    if (await p.isVisible('#notice')) throw Error(await p.innerText('#notice'))
    await p.click('#begin')
    await p.click('#flickerYes')
    const shot = async (name, delay = 600) => {
      await p.waitForTimeout(delay)
      await p.screenshot({
        path: dir + '/' + mode + '-' + name + '.jpg',
        quality: 95,
        style: name === 'controls' ? '' : '#hud { visibility: hidden !important }',
      })
      assert.equal(errors.length, 0)
    }
    const range = (id, value) =>
      p.locator('#' + id).evaluate((n, v) => {
        n.value = v
        n.dispatchEvent(new Event('input', { bubbles: true }))
      }, String(value))
    await shot('start', 2200)
    await p.keyboard.press('Escape')
    await p.click('#cameraTab')
    assert(await p.isChecked('#depthEnabled'))
    assert(await p.isChecked('#motionBlur'))
    assert(await p.isVisible('#autoFocus'))
    assert.equal(await p.inputValue('#dof'), '28')
    assert.equal(await p.inputValue('#blurAmount'), '35')
    await range('dof', 50)
    assert(await p.isChecked('#autoFocus'))
    assert(await p.isHidden('#focus'))
    await p.click('#resume')
    await shot('auto')
    await p.keyboard.press('Escape')
    await p.uncheck('#autoFocus')
    assert(await p.isVisible('#focus'))
    await range('focus', 3.6)
    await range('blurAmount', 79)
    await shot('controls')
    await p.click('#resume')
    await shot('focus')
    await p.keyboard.press('Escape')
    await p.uncheck('#depthEnabled')
    await p.click('#resume')
    await p.keyboard.down('ArrowRight')
    await shot('turn', 400)
    await p.keyboard.up('ArrowRight')
    await shot('still')
    await p.keyboard.press('Escape')
    await p.check('#depthEnabled')
    await p.check('#autoFocus')
    assert(await p.isHidden('#focus'))
    for (const tier of ['Very Low', 'Ultra Low', 'Medium']) {
      await p.selectOption('#quality', tier)
      await p.click('#resume')
      await p.keyboard.down('ArrowLeft')
      await shot(tier, 400)
      await p.keyboard.up('ArrowLeft')
      await p.keyboard.press('Escape')
    }
    await p.uncheck('#autoFocus')
    await p.uncheck('#motionBlur')
    await p.reload()
    await p.waitForSelector('#begin:visible', { timeout: 60000 })
    assert(await p.isChecked('#depthEnabled'))
    assert(!(await p.isChecked('#motionBlur')))
    assert(!(await p.isChecked('#autoFocus')))
    assert.equal(await p.inputValue('#focus'), '3.6')
    assert.equal(await p.inputValue('#blurAmount'), '79')
    await p.click('#begin')
    await p.click('#flickerYes')
    await p.waitForTimeout(1400)
    await p.keyboard.press('Escape')
    await p.uncheck('#depthEnabled')
    await p.uncheck('#motionBlur')
    await p.click('#resume')
    await shot('clear')
    console.log(mode, 'passed')
    if (mode === 'default' && process.argv.includes('--gallery')) {
      await p.keyboard.press('Backquote')
      await p.fill('#phrase', 'i am here')
      await p.keyboard.press('Enter')
      await p.waitForSelector('#developer')
      for (const [i, name] of [
        [1, 'pools'],
        [3, 'garage'],
        [5, 'pipes'],
        [7, 'office'],
        [8, 'hotel'],
        [10, 'city'],
      ]) {
        await p.locator('#floors button').nth(i).click()
        await p.waitForTimeout(2700)
        await p.waitForSelector('canvas:not([aria-busy])')
        await shot(name, 1300)
        await p.keyboard.press('Backquote')
      }
    }
    await p.close()
  }
} finally {
  await b.close()
  await server?.close()
}
