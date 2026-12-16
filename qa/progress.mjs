import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const id = process.argv[2] || 'round1'
const dir = 'output/playwright/progress-' + id
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
})
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.stack)
})
p.on('console', (m) => {
  if (m.type() === 'error') {
    console.log(m.text())
    errors.push(m.text())
  }
})
const shot = (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 87 })
const click = (s) => p.click('#' + s)
const press = (k) => p.keyboard.press(k)
const wait = (ms) => p.waitForTimeout(ms)
const show = (s) => p.waitForSelector('#' + s)
const dev = async () => {
  await press('Backquote')
  if (!(await p.isVisible('#devTab'))) {
    await p.fill('#phrase', 'i am here')
    await press('Enter')
  }
  await show('force')
}
const snap = () =>
  p.evaluate(async () => {
    const db = await new Promise((res) => {
      const q = indexedDB.open('backrooms.runs')
      q.onsuccess = () => res(q.result)
    })
    const q = db.transaction('archive').objectStore('archive').get(0)
    return new Promise(
      (resolve) =>
        (q.onsuccess = () => {
          db.close()
          resolve(q.result?.current?.run)
        }),
    )
  })
const arrive = async () => {
  await click('nextItem')
  await p.waitForFunction(
    () =>
      !document.querySelector('#hint').hidden &&
      /Take |Answer |Open exit|Exit sealed/.test(document.querySelector('#hint').textContent),
    null,
    { timeout: 18000 },
  )
  await wait(800)
}
try {
  p.setDefaultTimeout(45000)
  if (process.env.GL)
    await p.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'Medium')
    localStorage.setItem('backrooms.entities', 'off')
  })
  await p.goto(process.env.LIVE || server.resolvedUrls.local[0])
  await show('begin')
  if (process.argv[4]) await p.fill('#titleSeed', process.argv[4])
  await shot('title')
  await click('begin')
  await click('flickerNo')
  await wait(1400)
  await dev()
  const kind = process.argv[3] || 'Fuse chain'
  await p.selectOption('#forceKind', kind)
  await click('force')
  await arrive()
  await shot('first')
  await press('Space')
  await wait(1150)
  const saved = await snap()
  console.log('picked', saved?.task, saved?.x, saved?.z)
  assert.equal(saved.task.step, 1)
  if (process.argv[4]) assert.equal(saved.seed, Number(process.argv[4]))
  await press('Escape')
  await show('manage')
  await click('manage')
  await p.locator('#slots article').nth(1).getByText('Save', { exact: true }).click()
  await p.waitForFunction(() =>
    document.getElementById('storageInfo').textContent.includes('Saved to'),
  )
  await shot('archive')
  const downloading = p.waitForEvent('download')
  await p.locator('#slots article').nth(1).getByText('Export').click()
  const raw = await readFile(await (await downloading).path(), 'utf8')
  const file = JSON.parse(raw)
  await writeFile(dir + '/save.json', raw)
  const upload = async (data) => {
    const chooser = p.waitForEvent('filechooser')
    await p.locator('#slots article').nth(2).getByText('Import').click()
    await (
      await chooser
    ).setFiles({ name: 'save.json', mimeType: 'application/json', buffer: Buffer.from(data) })
    await wait(450)
    return p.textContent('#storageInfo')
  }
  assert.match(await upload(raw.replace(file.checksum, '00000000')), /checksum/)
  assert.match(await upload(raw), /imported/)
  await p.reload()
  await show('continue')
  await shot('continue')
  await click('continue')
  await click('flickerNo')
  await p.waitForFunction(
    () =>
      document.querySelector('body>canvas').style.visibility !== 'hidden' &&
      !document.querySelector('body>canvas').style.opacity,
  )
  await wait(1200)
  await press('j')
  await show('logbook')
  await shot('journal')
  console.log(await p.textContent('#logbook'))
  assert.match(await p.textContent('#logbook'), /Complete/)
  await press('j')
  await wait(400)
  await press('Escape')
  await wait(900)
  const loaded = await snap()
  for (const k of [
    'x',
    'z',
    'level',
    'storey',
    'yaw',
    'pitch',
    'battery',
    'stamina',
    'pack',
    'seen',
    'task',
  ])
    assert.deepEqual(loaded[k], file.run[k], k)
  await click('close')
  await wait(550)
  const count = kind === 'Deep descent' ? 1 : 3
  for (let j = 1; j <= count; j++) {
    await dev()
    await arrive()
    await shot('step' + j)
    await press('Space')
    await wait(1300)
    console.log('step', j, (await snap()).task.step)
    if (j === count) {
      assert.match(await p.textContent('#hint'), /Exit sealed/)
      await p.keyboard.down('Tab')
      await show('brief')
      assert.match(await p.textContent('#briefAction'), /Visit the remaining/)
      await shot('locked')
      await p.keyboard.up('Tab')
      assert.equal(await p.isVisible('#brief'), false)
      if (process.env.SURVEY) {
        for (const [group, size] of Object.entries({
          floors: 11,
          poolFloors: 4,
          otherFloors: 10,
          wings: 9,
        })) {
          for (let i = 0; i < size; i++) {
            await dev()
            const button = p.locator('#' + group + ' button').nth(i)
            console.log('Visiting', await button.textContent())
            await button.click()
            await p.waitForFunction(
              () => !document.querySelector('canvas').hasAttribute('aria-busy'),
            )
            await wait(375)
          }
        }
        await p.keyboard.down('Tab')
        await show('brief')
        await shot('ready')
        assert.equal(await p.locator('#surveyProgress').evaluate((e) => e.value), 34)
        await p.keyboard.up('Tab')
        await dev()
        await arrive()
        assert.match(await p.textContent('#hint'), /Open exit/)
        await press('Space')
      } else {
        await dev()
        await click('completeStep')
      }
    }
  }
  await wait(8200)
  await shot('outside')
  await p.waitForFunction(() => !document.getElementById('credits').hidden, null, {
    timeout: 32000,
  })
  await wait(1200)
  await shot('credits')
  await show('explore')
  await shot('end')
  await click('explore')
  await wait(1000)
  await press('j')
  await show('logbook')
  assert.match(await p.textContent('#logbook'), /Outside reached/)
  for (const name of ['Levels', 'Creatures', 'Items & slips', 'Events', 'Stats']) {
    await p.locator('#logbook nav').getByText(name).click()
    await shot(name.split(' ')[0])
  }
  console.log('done', (await snap()).task)
  if (kind === 'Signal') {
    await press('j')
    await wait(500)
    await press('Escape')
    await wait(750)
    await p.evaluate(async () => {
      const db = await new Promise((res) => {
        const q = indexedDB.open('backrooms.runs')
        q.onsuccess = () => res(q.result)
      })
      const tx = db.transaction('archive', 'readwrite')
      const store = tx.objectStore('archive')
      const q = store.get(0)
      q.onsuccess = () => {
        const s = q.result
        s.current.run.x += 3
        store.put(s, 0)
      }
      await new Promise((res) => (tx.oncomplete = res))
      db.close()
    })
    await click('manage')
    await p.waitForFunction(() =>
      document.getElementById('slots').textContent.includes('backup available'),
    )
    await p.locator('#slots article').first().getByText('Load', { exact: true }).click()
    await p.waitForFunction(() =>
      document.getElementById('runNotice').textContent.includes('Loaded its backup'),
    )
    console.log('backup recovery passed')
  }
  assert.equal(errors.length, 0)
} catch (e) {
  await shot('problem')
  console.log(
    await p
      .locator('body')
      .innerText()
      .then((t) => t.slice(-420)),
  )
  throw e
} finally {
  await browser.close()
  await server.close()
}
