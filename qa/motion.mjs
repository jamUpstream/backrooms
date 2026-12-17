import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const name = process.argv[2] || 'review',
  bench = name === 'motion-bench'
const folder = 'output/exit/' + name,
  outDir = 'output/exit-build-' + name
await mkdir(folder, { recursive: true })
const inject = `
let live=[],ticks=[],was=false,done=false,refs=[]
const draw=view.draw.bind(view)
view.draw=(...args)=>{
 if(glimpse&&!was)refs.push(new WeakRef(motion),new WeakRef(door),new WeakRef(motion.earth.geometry))
 if(glimpse){was=true;ticks.push([performance.now(),glimpse.time])} else if(was){done=true;was=false}
 if(inMotion)live.push(performance.now()); draw(...args)
}
window.exitQA={
  warp([x,z,yaw,pitch,time,mount=false]){Object.assign(player,{x,z,yaw,pitch});motion.time=time;motion.ascent.mounted=mount},
 location(){const a=motion.ascent;return {...a.site,reveal:a.reveal,visible:motion.reveal.castle.visible}},
 advance(){const a=motion.ascent;a.travelled=300;a.elapsed=a.site.wait+.1},
   hunt(){
 const h=motion.company.hunters[0]
 if(!h)return false
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6
 const q={x:h.x+Math.sin(a)*5,z:h.z+Math.cos(a)*5}
 if(motion.plan.nav.clear(q,h,.42)&&Math.abs(q.x)>12){
 this.warp([q.x,q.z,a,0,117]);return true
 }
 }
 return false
 },
 door(){const q=motion.plan.core.door;motion.ascent.reveal=6;this.warp([q.x,q.z-1.55+motion.ascent.site.offset,Math.PI,0,27,true])},
   measure(){return {ticks,live}},
  state(){return {done,mercy:encounters.time < encounters.grace,t:glimpse?.time,w:recovery?.time,pos:[player.x,player.z],ready:world.ready,door:!!door,site,entities:encounters.list.length,discovered,hud:el('hud').hidden,photo:player.photo,open:menu.opened,mode:encounters.mode,q:view.quality,wid:canvas.width,hei:canvas.height,exterior:!!motion,night:motion?.night,inMotion,fright,catches,actors:motion?.company.figures.length,credit:!credits.hidden}},
  restart(){done=false;ticks=[];reset(2417,false,true)},
  seek(t){glimpse.time=t},
  async mem(){await view.renderer.backend.device.queue.onSubmittedWorkDone();return {...view.renderer.info.memory,retained:refs.filter(r=>r.deref()).length,children:view.scene.children.length,tiles:world.tiles.size,other:standby.tiles.size}}
}`
await build({
  build: { outDir },
  plugins: [
    {
      name: 'exit-qa',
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
const browser = await chromium.launch({ channel: 'chrome' })
const report = { errors: [], samples: [] }
try {
  const p = await browser.newPage({
    viewport: bench ? { width: 1920, height: 1080 } : { width: 960, height: 540 },
  })
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) {
      console.log(m.text().slice(0, 680))
      if (m.type() === 'error') report.errors.push(m.text().slice(0, 680))
    }
  })
  p.on('pageerror', (e) => {
    report.errors.push(e.message)
    console.log(e.message)
  })
  await p.addInitScript(() => {
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'Medium')
  })
  if (name === 'filters')
    await p.addInitScript(() => {
      localStorage.setItem(
        'backrooms.filter',
        JSON.stringify({ name: 'Broken camera', strength: 100 }),
      )
    })
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin')
  await p.click('#flickerNo')
  await p.context().setOffline(true)
  const state = () => p.evaluate(() => window.exitQA.state())
  const snap = async (id) => {
    await p.screenshot({ path: folder + '/' + id + '.jpg', quality: 94 })
    report.samples.push(await state())
  }
  const wait = async (fn, t) => p.waitForFunction(fn, t, { timeout: 42000 })
  const ready = () =>
    wait(
      () =>
        window.exitQA.state().ready && window.exitQA.state().door && window.exitQA.state().exterior,
    )
  // A cancelled refresh can only trigger the scare after spawn protection.
  await wait(() => window.exitQA.state().ready && !window.exitQA.state().mercy)
  assert(await p.isChecked('#counter'))
  await p.keyboard.press('F5')
  if (!bench) await snap('refresh')
  await p.click('#refresh button[value=no]')
  await wait(() => window.exitQA.state().fright > 0)
  await p.waitForTimeout(500)
  await p.keyboard.press('Escape')
  assert(!(await p.isVisible('#devTab')))
  await p.click('#worldTab')
  assert(!(await p.isVisible('#outcome')))
  if (!bench) await snap('world-settings')
  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#exitDebug')
  assert.equal(await p.inputValue('#outcome'), 'mixed')
  await p.selectOption('#outcome', 'motion')
  if (!bench) await snap('developer')
  await p.click('#exitDebug')
  await ready()
  await p.waitForTimeout(600)
  report.start = await state()
  if (!bench) await snap('00-door')
  await p.keyboard.down('w')
  await wait(() => window.exitQA.state().t !== undefined)
  await p.keyboard.up('w')
  if (!bench)
    for (const t of [1.7, 2.8, 4.5, 6.1, 7.8, 10, 12, 16, 20, 22.7]) {
      await wait((t) => window.exitQA.state().t >= t, t)
      await snap('at-' + t)
    }
  await wait(() => window.exitQA.state().inMotion)
  const warp = async (pos) => {
    await p.evaluate((pos) => window.exitQA.warp(pos), pos)
    await p.waitForTimeout(300)
  }
  if (bench) {
    await p.keyboard.down('w')
    await p.waitForTimeout(8100)
    await p.keyboard.up('w')
  } else {
    await snap('entry')
    const location = () => p.evaluate(() => window.exitQA.location())
    const a = await location()
    assert(!a.visible)
    await warp([0, a.z + 66, 0, 0.14, 26])
    await snap('hidden')
    assert(!(await location()).visible)
    await p.evaluate(() => window.exitQA.advance())
    await p.waitForTimeout(2250)
    await snap('assemble')
    await p.waitForTimeout(2750)
    await snap('parted')
    assert((await location()).visible)

    for (const t of [24, 115]) {
      for (const [id, x, z, yaw, pitch] of [
        ['square', 1, -7, 0.37, 0.07],
        ['hills', -15, -29, 1.49, -0.04],
        ['ascent', 0, -32, 0, 0.23],
        ['gate', 0, -48, 0, 0.29],
        ['pit', -5, -60, 0.97, -0.23],
        ['play', -5, -60, 2.14, -0.24],
        ['studio', 8, -58, -0.15, -0.12],
        ['camera', 10, -59, 2.02, -0.14],
        ['slide', 0, -58, 0.38, -0.15],
        ['town', 0, 2, 0, 0.08],
      ]) {
        if (z <= -32 && z >= -48)
          await warp([
            id === 'ascent' ? a.side * 18 : 0,
            a.z + (id === 'ascent' ? 54 : 12),
            id === 'ascent' ? a.side * 0.21 : 0,
            pitch,
            t,
            true,
          ])
        else await warp([x, z + (z < -48 ? a.offset : 0), yaw, pitch, t, z < -48])
        await snap(id + t)
      }
    }
  }
  if (!bench) {
    for (const tier of ['Very Low', 'Ultra Low', 'Medium']) {
      await p.keyboard.press('Escape')
      await p.click('#cameraTab')
      await p.selectOption('#quality', tier)
      await p.click('#resume')
      await p.waitForTimeout(450)
      await snap(tier)
    }
  }
  const { ticks, live } = await p.evaluate(() => window.exitQA.measure())
  for (const [label, a] of [
    ['intro', ticks.map((v) => v[0])],
    ['live', live],
  ]) {
    report[label] = {
      frames: a.length,
      mean: ((a.length - 1) * 1000) / (a.at(-1) - a[0]),
      worst: Math.max(...a.slice(1).map((v, i) => v - a[i])),
    }
    console.log(label, report[label])
  }
  report.walk = await state()
  report.before = await p.evaluate(() => window.exitQA.mem())
  await p.evaluate(() => window.exitQA.door())
  await p.waitForTimeout(350)
  if (!bench) await snap('return')
  await p.keyboard.down('w')
  await wait(() => !window.exitQA.state().inMotion)
  await p.keyboard.up('w')
  await wait(() => window.exitQA.state().w === undefined)
  const session = await p.context().newCDPSession(p)
  await session.send('HeapProfiler.collectGarbage')
  report.after = await p.evaluate(() => window.exitQA.mem())
  assert.equal(report.after.retained, 0)
  assert(report.after.total < report.before.total)
  console.log('memory', report.before, report.after)
  if (!bench) await snap('awake')
  await p.evaluate(() => window.exitQA.restart())
  await ready()
  await p.keyboard.down('w')
  await wait(() => window.exitQA.state().t !== undefined)
  await p.keyboard.up('w')
  await p.keyboard.down('Space')
  await wait(() => window.exitQA.state().inMotion)
  await p.keyboard.up('Space')
  assert.deepEqual((await state()).pos, [0, 4.53])
  console.log('skip', await state())
  await warp([57, 5, 0, 0, 105])
  assert(await p.evaluate(() => window.exitQA.hunt()))
  await p.waitForTimeout(430)
  if (!bench) await snap('stalker')
  await wait(() => window.exitQA.state().catches === 1)
  await wait(() => !window.exitQA.state().inMotion)
  await wait(() => window.exitQA.state().w === undefined)
  report.wake = await state()
  console.log('night catch and wake', report.wake)
  await p.keyboard.press('F5')
  await p.context().setOffline(false)
  await Promise.all([p.waitForEvent('load'), p.click('#refresh button[value=yes]')])
  await p.waitForSelector('#begin')
  assert.deepEqual(report.errors, [])
} finally {
  await writeFile(folder + '/results.json', JSON.stringify(report, null, 2))
  await browser.close()
  await server.close()
}
