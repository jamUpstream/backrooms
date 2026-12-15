import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/objects/' + (process.argv[2] || 'latest'),
  outDir = 'output/objects-build'
await mkdir(dir, { recursive: true })
// Force one catalogue item into the same clear place in a real room for repeatable close shots.
const inject = `
window.itemQA=(i,h,d)=>{
 reset(2417+i,false)
 window.inspectItem=[h,d]
}
`
const frame = `
 if(window.inspectItem){
 const [h,d]=window.inspectItem
 cam.position.set(5.48+d*.32,h+.34*d,7.16+d)
 cam.lookAt(5.48,h,7.16)
 }
`
const props = () => ({
  name: 'props',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/main.ts'))
      return code
        .replace(
          'await view.renderer.setAnimationLoop',
          inject + '\nawait view.renderer.setAnimationLoop',
        )
        .replace('view.draw(clock, player)', frame + 'view.draw(clock, player)')
    if (id.endsWith('/src/gen/misplaced.ts'))
      return code
        .replace(
          'seed === 2417 && r.x === 0 && r.z === 0 && r.level === 7',
          'r.x === 0 && r.z === 0 && r.level === 0',
        )
        .replace("featured ? 'ball'", 'featured ? objects[(root-2417)%8]')
        .replace('if (!clear(x, z)) continue', 'if (!featured&&!clear(x, z)) continue')
  },
})
await build({ build: { outDir }, plugins: [props()], worker: { plugins: () => [props()] } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 840, height: 580 } })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 260))
  })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'High')
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 20000 })
  await p.click('#flickerNo')
  let i = 0
  for (const [name, h, d] of [
    ['ball', 0.14, 0.49],
    ['television', 0.38, 0.99],
    ['case', 0.25, 0.76],
    ['telephone', 1.18, 0.53],
    ['chair', 0.29, 0.69],
    ['clock', 1.52, 0.75],
    ['boots', 0.145, 0.49],
    ['birdhouse', 1.4, 0.82],
  ]) {
    await p.evaluate((a) => window.itemQA(...a), [i++, h, d])
    await p.waitForTimeout(2400)
    await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  }
  assert.deepEqual(errors, [])
} finally {
  await writeFile(dir + '/errors.json', JSON.stringify(errors))
  await b.close()
  await server.close()
}
