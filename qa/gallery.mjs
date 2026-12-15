import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
const b = await chromium.launch({ channel: 'chrome' })
const folder = 'output/review/' + process.argv[2]
await mkdir(folder, { recursive: true })
try {
  const page = await b.newPage({ viewport: { width: 704, height: 396 } })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 1000))
  })
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto('http://localhost:5173/qa/gallery.html')
  for (let l = 0; l < 11; l++) {
    const k = l + ',' + (process.argv[3] || '0')
    await page.evaluate((k) => (location.hash = k), k)
    await page.waitForSelector('body[data-ready="' + k + '"]', { timeout: 18000 })
    await page.screenshot({ path: folder + '/' + l + '.jpg', quality: 92 })
    console.log(l)
  }
} finally {
  await b.close()
}
