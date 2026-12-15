import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/ice/' + (process.argv[2] || 'latest'),
  outDir = 'output/ice-build'
await mkdir(dir, { recursive: true })
const props = () => ({
  name: 'frozen',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/main.ts'))
      return code.replace(
        'view.draw(clock, player)',
        `
 if(window.icePose){
 const [x,y,z,a,b,c]=window.icePose
 cam.position.set(x,y,z)
 cam.lookAt(a,b,c)
 }
 view.draw(clock, player)`,
      )
  },
})
await build({ build: { outDir }, plugins: [props()], worker: { plugins: () => [props()] } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 1120, height: 630 } })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 750))
  })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'High')
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 20000 })
  await p.click('#flickerNo')

  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  await p.click('[data-section="ice"]')
  await p.waitForFunction(
    () =>
      document.querySelector('canvas').getAttribute('aria-label')?.includes('Icy') &&
      !document.querySelector('canvas').hasAttribute('aria-busy'),
  )
  await p.waitForTimeout(3800)
  for (const [name, ...pose] of [
    ['entrance', 6, 1.7, 10.5, 6, 1.55, 4],
    ['drips', 5.7, 1.57, 8, 3, 2.36, 6],
    ['bank', 5, 0.57, 8, 3, 0.39, 6.1],
    ['floor', 6, 1.25, 9, 6, 0, 6.6],
    ['right', 6, 1.65, 5, 9, 2.14, 7],
    ['hall', 6, 1.62, 2, 6, 1.45, -6],
  ]) {
    await p.evaluate((a) => {
      window.icePose = a
    }, pose)
    await p.waitForTimeout(430)
    await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 93 })
  }
  for (const [key, x, y, z] of [
    ['snack', 3.2, 1, 6],
    ['park', 3, 0.77, 8],
  ]) {
    await p.keyboard.press('Backquote')
    const button = p.locator('[data-section="' + key + '"]')
    const title = await button.evaluate((b) => b.firstChild.textContent)
    await button.click()
    await p.waitForFunction(
      (t) =>
        document.querySelector('canvas').getAttribute('aria-label')?.endsWith(t) &&
        !document.querySelector('canvas').hasAttribute('aria-busy'),
      title,
    )
    await p.evaluate(
      (a) => {
        window.icePose = a
      },
      [6, 1.5, 9.6, x, y, z],
    )
    await p.waitForTimeout(3000)
    await p.screenshot({ path: dir + '/' + key + '.jpg', quality: 93 })
  }
  assert.deepEqual(errors, [])
} finally {
  console.log(errors.slice(0, 2))
  await b.close()
  await server.close()
}
