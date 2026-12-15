import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/arrivals/' + process.argv[2],
  outDir = 'output/arrivals-build'
await mkdir(dir, { recursive: true })
const inject = `
window.arrivalQA={get progress(){return chapters.active?.progress},get seen(){return [...chapters.seen]},get level(){return level},get ready(){return !jump&&world.ready&&grade.value.w>.97}}
`
await build({
  build: { outDir },
  plugins: [
    {
      name: 'arrivals',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts'))
          return code.replace(
            'await view.renderer.setAnimationLoop',
            inject + '\nawait view.renderer.setAnimationLoop',
          )
      },
    },
  ],
})
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } })
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') {
      console.log(m.text().slice(0, 300))
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    }
  })
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'Medium')
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 18000 })
  await p.click('#flickerNo')
  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#developer')
  await p.context().setOffline(true)
  for (let i = 0; i < 11; i++) {
    if (i > 0) {
      await p.keyboard.press('Backquote')
      await p.locator('#floors button').nth(i).click()
      await p.waitForFunction((i) => window.arrivalQA.ready && window.arrivalQA.level === i, i)
      await p.keyboard.press('Escape')
    }
    await p.click('#worldTab')
    await p.click('#replayArrival')
    for (const t of [0.12, 0.4]) {
      await p.waitForFunction((t) => window.arrivalQA.progress >= t, t)
      await p.screenshot({ path: dir + '/' + i + '-' + t + '.jpg', quality: 92 })
    }
    await p.keyboard.down('Space')
    await p.waitForFunction(() => window.arrivalQA.progress === undefined)
    await p.keyboard.up('Space')
    assert(await p.evaluate((i) => window.arrivalQA.seen.includes(i), i))
    console.log('arrival', i)
  }
  assert.deepEqual(errors, [])
} finally {
  await writeFile(dir + '/errors.json', JSON.stringify(errors))
  await b.close()
  await server.close()
}
