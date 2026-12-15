import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const outDir = 'output/material-test'
await build({ logLevel: 'error', build: { outDir, rollupOptions: { input: 'qa/tiling.html' } } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      if (!errors.length) console.log(m.text().slice(0, 1250))
      errors.push(m.text().slice(0, 100))
    }
  })
  await page.goto(server.resolvedUrls.local[0] + 'qa/tiling.html')
  await page.waitForFunction(() => window.results)
  const r = await page.evaluate(() => window.results)
  await mkdir('output/realism', { recursive: true })
  await writeFile('output/realism/patches.json', JSON.stringify(r, null, 2))
  for (const a of r)
    console.log(
      a.name,
      a.plane,
      a.material,
      a.minRMS.toFixed(3),
      a.maxCorrelation.toFixed(3),
      a.duplicates,
    )
  assert.deepEqual(errors, [])
  assert.equal(r.length, 22)
  assert.equal(
    r.reduce((n, a) => n + a.duplicates, 0),
    0,
  )
} finally {
  await b.close()
  await server.close()
}
