import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const outDir = 'output/pit-lens-build'
const dir = 'output/pit-lens'
await mkdir(dir, { recursive: true })
// A test-only probe positions the player above generated pits. Fall, impact,
// world transfer and recovery run through the game's normal update loop.
const probe = {
  name: 'pit-lens',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/render/filters.ts'))
      return code.replace(
        'damage.value.set(...lensDamage(count))',
        'damage.value.set(...lensDamage(count));window.lens=damage.value.toArray()',
      )
    if (id.endsWith('/src/main.ts'))
      return code.replace(
        'await view.renderer.setAnimationLoop',
        `
      window.readyField=()=>!jump && !recovery && !fall && world.solids.some(b=>b.fatal)&&world.solids.some(b=>b.plunge)
      window.drop=fatal=>{
        const h=world.solids.find(b=>fatal?b.fatal:b.plunge)
        player.x=h.x;player.z=h.z;player.releaseInput()
      }
      window.playing=()=>!jump&&!recovery&&!fall&&!chapters.pending&&!chapters.active&&!landing&&!loading&&world.ready
      await view.renderer.setAnimationLoop`,
      )
  },
}
await build({ build: { outDir }, plugins: [probe] })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'Medium')
    localStorage.setItem('backrooms.entities', 'off')
    localStorage.setItem(
      'backrooms.filter',
      JSON.stringify({ name: 'Natural', strength: 0, glass: true }),
    )
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 60000 })
  await p.click('#flickerYes')
  await p.waitForTimeout(1200)
  const snap = async (name) => {
    await p.waitForTimeout(440)
    await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 93 })
    assert.deepEqual(errors, [])
  }
  assert.equal(await p.inputValue('#filter'), 'Natural')
  await snap('fresh')
  for (let n = 1; n <= 3; n++) {
    await p.keyboard.press('Backquote')
    if (n === 1) {
      await p.fill('#phrase', 'i am here')
      await p.keyboard.press('Enter')
      await p.waitForSelector('#developer')
      await snap('dev')
    }
    await p.getByRole('button', { name: 'Pit field', exact: true }).click()
    await p.waitForFunction(() => window.readyField())
    await p.evaluate((f) => window.drop(f), n !== 3)
    await p.waitForFunction(() => !window.playing())
    await p.waitForFunction(() => window.playing(), null, { timeout: 60000 })
    const hits = await p.evaluate(() => window.lens)
    console.log(n, hits)
    assert.equal(hits.filter((k) => k > 0).length, Math.min(n, 2))
    assert.equal(await p.textContent('#deaths'), String(Math.min(n, 2)))
    await snap(n === 3 ? 'safe' : 'respawn-' + n)
  }
  if (await p.isHidden('#panel')) await p.keyboard.press('Escape')
  await p.click('#restart')
  await p.waitForFunction(() => window.lens.every((v) => v === 0))
  await p.waitForFunction(() => window.playing())
  await snap('restart')
  assert.equal(await p.textContent('#deaths'), '0')
  console.log('pit damage passed')
} finally {
  await browser.close()
  await server.close()
}
