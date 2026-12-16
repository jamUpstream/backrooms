import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/' + (process.argv[2] || 'survey')
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
p.setDefaultTimeout(45000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const shot = (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 88 })
const click = (id) => p.click('#' + id)
const wait = (ms) => p.waitForTimeout(ms)
const dev = async () => {
  for (let retry = 0; retry < 6; retry++) {
    await p.keyboard.press('Backquote')
    await wait(400)
    if ((await p.isVisible('#developer')) || (await p.isVisible('#phrase'))) break
  }
  if (await p.isVisible('#phrase')) {
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
  }
  await p.waitForSelector('#developer')
}
try {
  await p.addInitScript((gl) => {
    if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
    for (const [k, v] of Object.entries({
      intro: 'off',
      quality: 'Medium',
      entities: 'normal',
      vsync: 'off',
    }))
      localStorage.setItem('backrooms.' + k, v)
  }, !process.env.GPU)
  await p.goto(process.env.LIVE || server.resolvedUrls.local[0])
  await click('begin')
  await click('flickerNo')
  await wait(1800)
  await p.keyboard.down('Tab')
  await p.waitForSelector('#brief')
  await shot('objective')
  await p.keyboard.up('Tab')
  assert.equal(await p.isVisible('#brief'), false)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#panel')
  for (const width of [1280, 740, 390]) {
    await p.setViewportSize({ width, height: width === 740 ? 520 : 800 })
    for (const tab of ['camera', 'world', 'encounter', 'aid']) {
      await click(tab + 'Tab')
      const issue = await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '#content,#panel,#content .settings-block,#panel label,#panel .tools',
          ),
        )
          .filter((e) => e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.id || e.innerText.slice(0, 16), e.scrollWidth, e.clientWidth]),
      )
      assert.deepEqual(issue, [], width + ' ' + tab)
      if (width !== 740 || tab === 'world') await shot(tab + width)
    }
  }
  await p.setViewportSize({ width: 1280, height: 800 })
  await click('resume')
  await wait(300)
  for (const kind of ['Fuse chain', 'Signal', 'Deep descent']) {
    await dev()
    await shot('dev')
    await p.selectOption('#forceKind', kind)
    await click('force')
    await click('nextItem')
    await p.waitForFunction(
      (label) =>
        !document.querySelector('#hint').hidden &&
        document.querySelector('#hint').textContent.includes(label),
      kind === 'Signal'
        ? 'Answer Telephone'
        : kind === 'Fuse chain'
          ? 'Take Fuse'
          : 'Take Service keycard',
    )
    await wait(600)
    await shot(kind.split(' ')[0])
    if (kind === 'Signal') {
      await p.keyboard.press('Space')
      await p.waitForSelector('#runNotice:has-text("answered")')
      await wait(580)
      await shot('Signal-answered')
      await wait(2500)
      await shot('Signal-finished')
    }
  }
  if (!process.env.SHORT)
    for (const kind of ['swimmer', 'drift', 'undertow', 'lurker']) {
      await dev()
      await p.selectOption('#waterKind', kind)
      await click('showFish')
      await p.waitForFunction(() => !document.querySelector('canvas').hasAttribute('aria-busy'))
      await wait(1100)
      await shot(kind)
    }
  assert.deepEqual(errors, [])
  console.log('Survey checks complete')
} catch (e) {
  await shot('problem')
  console.log(errors)
  throw e
} finally {
  await browser.close()
  await server.close()
}
