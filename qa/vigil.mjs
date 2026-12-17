import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const local = !process.argv.includes('--live')
const names = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const roster = names.length
  ? names
  : [
      'watcher',
      'listener',
      'dark',
      'witness',
      'standing',
      'sitter',
      'passerby',
      'wick',
      'bell',
      'drifter',
      'crawler',
      'smiler',
      'follower',
      'hunter',
      'heavy',
      'spindle',
      'ceiling',
      'swimmer',
      'undertow',
      'lurker',
      'drift',
    ]
const server = local ? await preview({ preview: { host: '127.0.0.1', port: 0 } }) : null
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1120, height: 690 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  await p.addInitScript(
    ([tier, gl]) => {
      if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
      localStorage.setItem('backrooms.intro', 'off')
      localStorage.setItem('backrooms.quality', tier)
    },
    [process.env.TIER || 'Medium', process.argv.includes('--gl')],
  )
  await p.goto(server?.resolvedUrls.local[0] ?? 'https://backrooms-aj7.pages.dev/')
  await p.click('#begin', { timeout: 60000 })
  await p.click('#flickerNo')
  await p.waitForSelector('#hud:visible', { timeout: 45000 })
  await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'))
  await p.waitForTimeout(2100)
  await p.addStyleTag({
    content: '#hud,#arrival,#subtitle,#find,#runNotice{visibility:hidden!important}',
  })
  if (process.argv.includes('--torch')) await p.keyboard.press('f')
  let placed = 0
  for (const k of roster) {
    if (!(await p.isVisible('#developer'))) {
      await p.keyboard.press('Backquote')
      if (await p.isVisible('#phrase')) {
        await p.fill('#phrase', 'i am here')
        await p.keyboard.press('Enter')
      }
    }
    await p.waitForSelector('#developer')
    if (['swimmer', 'undertow', 'lurker', 'drift'].includes(k)) {
      await p.selectOption('#waterKind', k)
      await p.click('#showFish')
      await p.waitForFunction(
        () =>
          !document.querySelector('canvas[aria-busy=true]') &&
          !document.querySelector('#airReadout').hidden,
      )
      placed++
      console.log('submerged', k)
    } else {
      await p.selectOption('#testKind', k === 'ceiling' ? 'spindle' : k)
      if (k === 'ceiling' || k === 'spindle')
        await p.selectOption('#spindleSurface', k === 'ceiling' ? 'ceiling' : 'ground')
      await p.setChecked('#testHold', true)
      await p.selectOption(
        '#testRange',
        k === 'crawler' || process.argv.includes('--wide') ? '5' : '3',
      )
      await p.click('#spawnTest')
      const msg = await p.innerText('#testStatus')
      console.log(k, msg)
      if (msg.includes('placed')) placed++
    }
    await p.waitForTimeout(800)
    await p.screenshot({
      path: 'output/' + (local ? process.env.TIER || 'study' : 'live') + '-' + k + '.jpg',
      quality: 91,
    })
  }
  console.log(p.url(), errors)
  assert.equal(placed, roster.length)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  if (server) await server.close()
}
