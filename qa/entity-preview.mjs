import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir = 'output/playwright/preview-' + (process.argv[2] || 'creatures')
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'Medium')
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin')
  await p.click('#flickerNo')
  await p.waitForTimeout(1800)
  const shot = (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 93 })
  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#developer')
  assert.equal(await p.locator('#newPreviews button').count(), 5)
  await p.locator('#newPreviews').scrollIntoViewIfNeeded()
  await shot('menu')
  for (const k of ['heavy', 'spindle', 'smiler', 'follower', 'hunter']) {
    await p.click('[data-preview="' + k + '"]')
    const text = await p.locator('#testStatus').textContent()
    console.log(k, text)
    assert.match(text, /placed/)
    assert.equal(await p.inputValue('#testKind'), k)
    assert(await p.isChecked('#testHold'))
    await p.waitForTimeout(780)
    await shot(k)
    await p.keyboard.press('Backquote')
    await p.waitForSelector('#developer')
  }
  await p.selectOption('#testKind', 'spindle')
  await p.selectOption('#spindleSurface', 'ceiling')
  await p.click('#spawnTest')
  assert.match(await p.locator('#testStatus').textContent(), /placed/)
  await p.waitForTimeout(550)
  await shot('ceiling')
  await p.keyboard.press('Backquote')
  await p.waitForSelector('#developer')
  await p.click('#clearTest')
  await p.selectOption('#testKind', 'heavy')
  await p.selectOption('#testRange', '9')
  await p.click('#spawnTest')
  assert.match(await p.locator('#testStatus').textContent(), /placed/)
  assert.deepEqual(errors, [])
  console.log('Preview shortcuts, range, clear and console checks passed')
} finally {
  await browser.close()
  await server.close()
}
