import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const label = process.argv[2],
  n = Number(process.argv[3] || 0)
const outDir = 'output/audit-app',
  folder = 'output/realism/' + label
await mkdir(folder, { recursive: true })
await build({ logLevel: 'error', build: { outDir, rollupOptions: { input: 'qa/review.html' } } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage({ viewport: { width: 832, height: 468 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      if (errors.length < 4) console.log(m.text().slice(0, 1500))
    }
  })
  await page.goto(server.resolvedUrls.local[0] + 'qa/review.html')
  await page.waitForFunction(() => !!window.shots)
  const strips = [],
    data = []
  for (let l = 0; l <= 10; l++) {
    const a = await page.evaluate(([l, n]) => window.shots(l, n), [l, n])
    data.push(a.list)
    await Promise.all(
      a.images.map((url, j) =>
        writeFile(folder + '/' + l + '-' + j + '.jpg', Buffer.from(url.split(',')[1], 'base64')),
      ),
    )
    strips.push(a.sheet)
    console.log(l)
  }
  const montage = await page.evaluate(async (strips) => {
    const c = document.createElement('canvas')
    c.height = 99 * strips.length
    for (const [i, url] of strips.entries()) {
      const img = new Image()
      img.src = url
      await img.decode()
      if (!i) c.width = img.width
      c.getContext('2d').drawImage(img, 0, i * 99)
    }
    return c.toDataURL('image/jpeg', 0.95)
  }, strips)
  await writeFile(folder + '/sheet.jpg', Buffer.from(montage.split(',')[1], 'base64'))
  await writeFile(folder + '/poses.json', JSON.stringify(data))
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
