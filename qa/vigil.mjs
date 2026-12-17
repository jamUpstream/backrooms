import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const local = !process.argv.includes('--live')
const names = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const variants = process.argv.includes('--variants')
const kinds = names.length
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
const roster = variants
  ? (names.length ? names : kinds.slice(0, 9)).flatMap((k) =>
      [0, 1, 2].map((index) => ({ k, index })),
    )
  : kinds.map((k) => ({ k }))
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
  const cards = []
  for (const { k, index } of roster) {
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
      if (variants) {
        assert(await p.isVisible('#testVariant'))
        const [name] = await p.selectOption('#testVariant', { index })
        console.log('variant', name)
        assert(name)
        const title = await p.locator('#testKind option:checked').innerText()
        cards.push(
          `<figure><img src="study-${k}-${index}.jpg"><figcaption>${title} &nbsp; / &nbsp; ${name}</figcaption></figure>`,
        )
      }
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
      path:
        'output/' +
        (local ? process.env.TIER || 'study' : 'live') +
        '-' +
        k +
        (variants ? '-' + index : '') +
        '.jpg',
      quality: 91,
    })
  }
  console.log(p.url(), errors)
  assert.equal(placed, roster.length)
  assert.deepEqual(errors, [])
  if (variants && local && !names.length && !process.env.TIER && process.argv.includes('--torch')) {
    const gallery = 'output/variants.html'
    await writeFile(
      gallery,
      `<!doctype html><meta charset="utf-8"><style>
    body{margin:18px;display:grid;grid-template-columns:repeat(3,406px);gap:10px;background:#11120f;color:#efe9db}
    figure{margin:0}img{display:block;object-fit:cover;width:406px;height:430px}
    figcaption{font:18px Arial,sans-serif;padding:10px 0 14px}
    </style>` + cards.join(''),
    )
    const page = await b.newPage({ viewport: { width: 1274, height: 900 } })
    await page.goto(pathToFileURL(gallery).href)
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    await page.screenshot({ path: 'docs/screenshots/variants.jpg', quality: 93, fullPage: true })
  }
} finally {
  await b.close()
  if (server) await server.close()
}
