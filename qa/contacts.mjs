import { build, preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Test-only instrumentation in a separate build. Movement and spawns still go
// through the keyboard, developer panel and ordinary game loop.
const outDir = 'output/contact-build'
const inspect = `
window.probe=()=>{
 const target=[...encounters.list,...family.list].find(a=>a.test==='hold')
 return {mode:encounters.mode,saved:localStorage.getItem('backrooms.entities'),time:encounters.time,
 visitor:encounters.nextVisitor-encounters.time, x:player.x,z:player.z,
 distance:target && Math.hypot(target.x-player.x,target.z-player.z),
 limit:target && (target.species?creatureRadius(target):bodyRadius(target))+RADIUS,
 count:encounters.list.length+family.list.length}
}
`
await build({
  logLevel: 'error',
  build: { outDir },
  plugins: [
    {
      name: 'contacts-review',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts'))
          return (
            "import {bodyRadius, creatureRadius} from './player/contacts';import {RADIUS} from './player/player';\n" +
            code.replace(
              'await view.renderer.setAnimationLoop',
              inspect + '\nawait view.renderer.setAnimationLoop',
            )
          )
      },
    },
  ],
})
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1120, height: 690 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'Medium')
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 60000 })
  await p.click('#flickerNo')
  await p.waitForSelector('#hud:visible', { timeout: 45000 })
  await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'))
  await p.waitForTimeout(1700)
  const mode = (m) =>
    p.locator('#entities').evaluate((el, value) => {
      el.value = value
      el.dispatchEvent(new Event('change', { bubbles: true }))
      return window.probe()
    }, m)
  const probe = () => p.evaluate(() => window.probe())
  await mode('off')
  const rare = await mode('rare'),
    normal = await mode('normal'),
    relentless = await mode('relentless')
  console.log('remaining seconds', rare.visitor, normal.visitor, relentless.visitor)
  for (const record of [rare, normal, relentless]) assert.equal(record.mode, record.saved)
  assert(rare.visitor > normal.visitor && normal.visitor > relentless.visitor)
  await mode('rare')
  await p.keyboard.press('Backquote')
  if (await p.isVisible('#phrase')) {
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
  }
  await p.waitForSelector('#developer')
  await p.selectOption('#testKind', 'watcher')
  await p.setChecked('#testHold', true)
  await p.selectOption('#testRange', '3')
  await p.click('#spawnTest')
  const before = await probe()
  console.log('spawn', before)
  assert(before.distance > 1.8)
  await p.keyboard.down('w')
  await p.waitForFunction(
    () => {
      const q = window.probe()
      return q.distance <= q.limit + 0.01
    },
    null,
    { timeout: 12000 },
  )
  await p.waitForTimeout(550)
  const stopped = await probe()
  console.log('contact', stopped)
  assert(Math.abs(stopped.distance - stopped.limit) < 0.01)
  const off = await mode('off')
  assert.equal(off.count, 0)
  await p.waitForFunction((z) => window.probe().z < z - 1.1, stopped.z, { timeout: 7000 })
  await p.keyboard.up('w')
  console.log('off', await probe(), errors)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
