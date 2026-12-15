import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const outDir = 'output/wing-app',
  folder = 'output/lens/' + (process.argv[2] || 'yellow')
await mkdir(folder, { recursive: true })
await build({ logLevel: 'error', build: { outDir, rollupOptions: { input: 'qa/review.html' } } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1216, height: 684 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      if (!errors.length) console.log(m.text().slice(0, 600))
      errors.push(m.text().slice(0, 56))
    }
  })
  await page.goto(server.resolvedUrls.local[0] + 'qa/review.html')
  await page.waitForFunction(() => !!window.wings)
  const data = await page.evaluate((office) => window.wings(office), process.argv[2] === 'office')
  for (const [name, image] of Object.entries(data))
    await writeFile(folder + '/' + name + '.jpg', Buffer.from(image.split(',')[1], 'base64'))
  assert.deepEqual(errors, [])
  console.log('Saved', Object.keys(data))
} finally {
  await browser.close()
  await server.close()
}
