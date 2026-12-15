import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('output/halls', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  let release
  const hold = new Promise((resolve) => (release = resolve))
  await p.route('**/assets/*.js', async (r) => {
    await hold
    await r.continue()
  })
  await p.goto(server.resolvedUrls.local[0], { waitUntil: 'commit' })
  await p.waitForSelector('#slow:visible', { timeout: 21000 })
  await p.screenshot({ path: 'output/halls/slow.jpg' })
  release()
  await p.waitForSelector('#begin:visible', { timeout: 35000 })
  assert.equal(await p.isVisible('#slow'), false)
  await p.click('#begin')
  await p.click('#flickerYes')
  assert.equal(await p.isChecked('#steady'), true)
  assert.deepEqual(errors, [])
  console.log('Delayed bundle, retry notice, comfort prompt and automatic continuation passed')
} finally {
  await browser.close()
  await server.close()
}
