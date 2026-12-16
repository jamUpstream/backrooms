import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const id = process.argv[2] || 'one',
  dir = 'output/water-' + id
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
})
const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
const errors = []
p.on('console', (m) => {
  if (m.type() === 'error' && errors.length < 12) {
    errors.push(m.text())
    console.log(m.text().slice(0, 600))
  }
})
p.on('pageerror', (e) => {
  if (errors.length < 12) {
    errors.push(e.message)
    console.log(e.stack)
  }
})
const wait = (ms) => p.waitForTimeout(ms)
const press = (k) => p.keyboard.press(k)
const shot = async (n) => {
  await p.screenshot({ path: dir + '/' + n + '.jpg', quality: 84 })
  console.log(
    n,
    await p
      .locator('#airLevel')
      .evaluate((e) => [
        e.value,
        document.querySelector('#fps').textContent,
        document.querySelector('#quality').value,
      ]),
  )
}
const click = (s) => p.click('#' + s)
const dev = async () => {
  await press('Backquote')
  if (!(await p.isVisible('#devTab'))) {
    await p.fill('#phrase', 'i am here')
    await press('Enter')
  }
  await p.waitForSelector('#surge')
}
const hold = async (k, ms) => {
  await p.keyboard.down(k)
  await wait(ms)
  await p.keyboard.up(k)
}
const wet = async (val) =>
  p.waitForFunction((v) => document.querySelector('#airReadout').hidden !== v, val, {
    timeout: 28000,
  })
try {
  p.setDefaultTimeout(18000)
  await p.addInitScript(
    ({ tier, gl }) => {
      if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
      localStorage.setItem('backrooms.vsync', 'off')
      localStorage.setItem('backrooms.intro', 'off')
      localStorage.setItem('backrooms.quality', tier)
      localStorage.setItem('backrooms.entities', 'normal')
      localStorage.setItem('backrooms.adaptive', 'false')
    },
    { tier: process.env.TIER || 'Medium', gl: !!process.env.GL },
  )
  await p.goto(process.env.LIVE || 'http://127.0.0.1:5184')
  await click('begin')
  await click('flickerNo')
  await wait(1920)
  await dev()
  await click('surge')
  await wait(900)
  await shot('warning')
  if (!process.env.SHORT) {
    await wait(15800)
    await shot('rising')
  }
  await dev()
  await click('spawnWater')
  await wait(860)
  await shot('flood')
  if (process.env.BENCH) {
    await wait(4500)
    for (let i = 0; i < 12; i++) {
      await wait(1000)
      console.log('flood sample', await p.locator('#fps').innerText())
    }
  }
  await p.keyboard.down('Control')
  await wet(true)
  await wait(790)
  await p.keyboard.up('Control')
  await shot('flood-submerged')
  await hold('Space', 1260)
  for (const site of process.env.SHORT
    ? ['1,-1']
    : ['1,-1', '1,0', '1,1', '1,2', '1,-2', '3,0', '4,0', '5,0', '6,0', '7,0']) {
    await dev()
    await p.selectOption('#waterSite', site)
    await click('waterJump')
    await p.waitForFunction(() => !document.querySelector('canvas').hasAttribute('aria-busy'))
    await wait(1220)
    await shot(site)
    await p.keyboard.down('Control')
    await wet(true)
    await wait(1050)
    if (process.env.TUNNEL && site === '1,-1') {
      await p.waitForFunction(() => document.querySelector('#airLevel').value < 0.84, null, {
        timeout: 42000,
      })
      await shot('grate')
      await p.keyboard.down('w')
      await p.waitForFunction(
        () => document.querySelector('canvas').getAttribute('aria-label').includes('Sunlit'),
        null,
        { timeout: 30000 },
      )
      await p.keyboard.up('w')
      await p.keyboard.up('Control')
      await wait(900)
      await shot('across')
      await p.keyboard.down('Control')
      await wet(true)
      await wait(1040)
      await p.keyboard.up('Control')
      await press('Escape')
      await p.waitForSelector('#manage')
      await wait(1200)
      await p.reload()
      await click('continue')
      await click('flickerNo')
      await wet(true)
      await shot('restored')
      if (process.env.BLACKOUT) {
        await p.keyboard.down('Control')
        await p.waitForFunction(() => document.querySelector('#airLevel').value < 0.075, null, {
          timeout: 80000,
        })
        await shot('low-air')
        await p.waitForFunction(
          () => parseInt(document.querySelector('#catches').textContent) > 0,
          null,
          { timeout: 14000 },
        )
        await p.keyboard.up('Control')
        await wait(7400)
        await wet(false)
        await shot('awake')
        assert.equal(await p.locator('#airLevel').evaluate((e) => e.value), 1)
        break
      }
    } else await p.keyboard.up('Control')
    await hold('w', 430)
    await shot(site + '-dive')
    if (site === '1,1' && process.env.TIERS) {
      for (const tier of ['Low', 'High', 'Ultra', 'Very Low', 'Ultra Low', 'Medium']) {
        await p.locator('#quality').evaluate((e, v) => {
          e.value = v
          e.dispatchEvent(new Event('input', { bubbles: true }))
        }, tier)
        await wait(1150)
        await shot(tier)
      }
    }
    await p.keyboard.down('Space')
    await wet(false)
    await p.keyboard.up('Space')
    await wait(180)
    await shot(site + '-out')
  }
  if (!process.env.TUNNEL)
    for (const kind of ['swimmer', 'undertow', 'lurker', 'drift']) {
      await dev()
      await p.selectOption('#waterKind', kind)
      await click('showFish')
      await p.waitForFunction(() => !document.querySelector('canvas').hasAttribute('aria-busy'))
      await wait(920)
      await wet(true)
      await shot(kind)
    }
  assert.deepEqual(errors, [])
} catch (e) {
  await shot('problem')
  throw e
} finally {
  await writeFile(dir + '/errors.json', JSON.stringify(errors))
  await browser.close()
}
