import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/physics',
  outDir = 'output/physics-build'
await mkdir(dir, { recursive: true })
// Force one catalogue item into the same clear place in a real room for repeatable close shots.
const inject = `

window.itemQA=(i)=>{
 reset(2417+i,false)
 player.x=5.48;player.z=8.42;player.pitch=-0.79;
}
window.actor=()=>{
 const p=world.tiles.get('0,0')?.moving.props[0]
 if(!p||!world.ready)return
 return {kind:p.spec.kind,z:p.body.position.z,y:p.body.position.y,rot:p.body.quaternion.w,player:player.z}
}
`
const frame = `
 const prop=world.tiles.get('0,0')?.moving.props[0]
 if(prop){
 const {x,y,z}=prop.body.position
 cam.position.set(x+.55,y+.71,z+1.23)
 cam.lookAt(x,y,z)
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

  for (const [index, name] of [
    [0, 'ball'],
    [4, 'chair'],
  ]) {
    await p.evaluate((i) => window.itemQA(i), index)
    await p.waitForFunction((n) => window.actor()?.kind === n, name)
    await p.waitForTimeout(700)
    await p.screenshot({ path: dir + '/' + name + '-before.jpg', quality: 92 })
    await p.keyboard.down('w')
    await p.waitForFunction(() => window.actor()?.player < 7.42, undefined, { timeout: 7000 })
    await p.keyboard.up('w')
    await p.waitForFunction(() => window.actor()?.z < 6.86 && Math.abs(window.actor().rot) < 0.98)
    await p.screenshot({ path: dir + '/' + name + '-moving.jpg', quality: 92 })
    await p.waitForTimeout(1800)
    await p.screenshot({ path: dir + '/' + name + '-after.jpg', quality: 92 })
    const a = await p.evaluate(() => window.actor())
    console.log(a)
    assert(a.z < 6.85 && (name === 'ball' || Math.abs(a.rot) < 0.85))
  }
  assert.deepEqual(errors, [])
} finally {
  await writeFile(dir + '/errors.json', JSON.stringify(errors))
  await b.close()
  await server.close()
}
