import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/tiers/' + (process.argv[2] || 'review'),
  outDir = 'output/tiers-build'
await mkdir(dir, { recursive: true })
const inject = `
const samples=[]
const draw=view.draw.bind(view)
view.draw=(...args)=>{draw(...args);if(!menu.opened)samples.push(performance.now())}
const original=world
window.tierQA={async throughput(){
 const q=view.renderer.backend.device.queue
 await q.onSubmittedWorkDone()
 const before=performance.now()
 for(let i=0;i<100;i++)draw(clock+i*.01,player)
 await q.onSubmittedWorkDone()
 return 100000/(performance.now()-before)
 },measure(){return samples.splice(0)},state(){return [world===original,world.seed,player.x,player.z,view.quality,view.adaptive,canvas.width,canvas.height]}}
`
await build({
  build: { outDir },
  plugins: [
    {
      name: 'timing',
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
const report = { errors: [] }
try {
  const p = await b.newPage({
    viewport:
      process.argv[2] === 'uhd' ? { width: 3840, height: 2160 } : { width: 1920, height: 1080 },
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') {
      console.log(m.text().slice(0, 360))
      if (m.type() === 'error') report.errors.push(m.text().slice(0, 350))
    }
  })
  p.on('pageerror', (e) => {
    console.log(e.message)
    report.errors.push(e.message)
  })
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.outcome', 'outside')
    localStorage.setItem('backrooms.exitEnding', 'on')
    localStorage.setItem('backrooms.rareExit', 'off')
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 18000 })
  await p.click('#flickerNo')
  const state = () => p.evaluate(() => window.tierQA.state())
  const measure = () => p.evaluate(() => window.tierQA.measure())
  report.start = await state()
  console.log(report.start)
  assert.equal(report.start[4], 0)
  assert.equal(report.start[5], false)
  for (const tier of ['Low', 'Very Low', 'Ultra Low']) {
    await p.keyboard.press('Escape')
    await p.selectOption('#quality', tier)
    await p.click('#resume')
    await p.waitForTimeout(960)
    const s = await state()
    assert.deepEqual(s.slice(0, 4), report.start.slice(0, 4))
    assert(!s[5])
    await measure()
    await p.waitForTimeout(3500)
    const frames = await measure()
    report[tier] = {
      s,
      throughput: await p.evaluate(() => window.tierQA.throughput()),
      fps: (1000 * (frames.length - 1)) / (frames.at(-1) - frames[0]),
    }
    console.log(tier, report[tier])
    await p.screenshot({ path: dir + '/' + tier + '.png' })
  }
  for (const [limit, sync] of [
    [30, true],
    [60, true],
    [60, false],
    [0, false],
    [90, true],
  ]) {
    await p.keyboard.press('Escape')
    await p.selectOption('#frameLimit', String(limit))
    await p.setChecked('#vsync', sync)
    await p.click('#resume')
    await p.waitForTimeout(450)
    await measure()
    await p.waitForTimeout(1650)
    const sample = await measure()
    const fps = ((sample.length - 1) * 1000) / (sample.at(-1) - sample[0])
    report[limit + '-' + sync] = fps
    console.log('frame limit', limit, sync, fps)
    assert(fps > 0)
    if (limit) assert(Math.abs(fps - limit) < 5)
  }
  await p.reload()
  await p.click('#begin')
  await p.click('#flickerNo')
  assert.equal((await state())[4], 5)
  await p.keyboard.press('Escape')
  assert.equal(await p.inputValue('#frameLimit'), '90')
  assert(await p.isChecked('#vsync'))
  await p.locator('#frameLimit').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.waitForTimeout(300)
  await p.screenshot({ path: dir + '/frame-menu.jpg', quality: 94 })
  await p.check('#adaptive')
  assert((await state())[4] < 4)
  await p.click('#worldTab')
  assert(!(await p.isVisible('#outcome')))
  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#exitDebug')
  assert.equal(await p.inputValue('#outcome'), 'mixed')
  assert.equal(await p.inputValue('#exitEnding'), 'rare')
  assert(await p.isChecked('#rareExit'))
  await p.screenshot({ path: dir + '/dev-menu.jpg', quality: 94 })
  await p.selectOption('#exitEnding', 'always')
  await p.selectOption('#outcome', 'motion')
  await p.uncheck('#rareExit')
  await p.click('#lockDev')
  assert(!(await p.isVisible('#outcome')))
  assert.equal(await p.inputValue('#outcome'), 'mixed')
  assert.equal(await p.inputValue('#exitEnding'), 'rare')
  assert(await p.isChecked('#rareExit'))
  assert.deepEqual(report.errors, [])
} finally {
  await writeFile(dir + '/report.json', JSON.stringify(report))
  await b.close()
  await server.close()
}
