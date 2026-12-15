import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const name = process.argv[2] || 'review',
  bench = name === 'bench',
  stress = name === 'stress'
const folder = 'output/exit/' + name,
  outDir = 'output/exit-build-' + name
await mkdir(folder, { recursive: true })
const inject = `
let ticks=[],was=false,done=false,refs=[]
const draw=view.draw.bind(view)
view.draw=(...args)=>{
 if(glimpse&&!was)refs.push(new WeakRef(outside),new WeakRef(door),new WeakRef(outside.children[2].geometry))
 if(glimpse){was=true;ticks.push([performance.now(),glimpse.time])} else if(was){done=true;was=false}
 draw(...args)
}
window.exitQA={
  measure(){return ticks},
  state(){return {done,t:glimpse?.time,w:recovery?.time,pos:[player.x,player.z],ready:world.ready,door:!!door,site,entities:encounters.list.length,discovered,hud:el('hud').hidden,photo:player.photo,open:menu.opened,mode:encounters.mode,q:view.quality,wid:canvas.width,hei:canvas.height,exterior:!!outside,credit:!credits.hidden}},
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
  await p.addInitScript(() => localStorage.setItem('backrooms.intro', 'off'))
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
  await p.keyboard.press('Escape')
  await p.click('#worldTab')
  assert(!(await p.isVisible('#outcome')))
  if (name !== 'final') {
    await p.click('#encounterTab')
    await p.selectOption('#entities', 'off')
    await p.click('#worldTab')
  }

  await p.keyboard.press('Backquote')
  await p.fill('#phrase', 'i am here')
  await p.keyboard.press('Enter')
  await p.selectOption('#outcome', 'outside')
  await p.selectOption('#exitEnding', name === 'ending' ? 'always' : 'never')
  await p.click('#exitDebug')
  await ready()
  if (name === 'final') {
    await p.keyboard.press('Escape')
    await p.click('#devTab')
    await p.uncheck('#rareExit')
    await wait(() => !window.exitQA.state().door && !window.exitQA.state().exterior)
    await p.check('#rareExit')
    await ready()
    await p.click('#close')
    await p.keyboard.press('p')
    assert((await state()).photo)
    await p.keyboard.press('p')
  }
  await p.waitForTimeout(570)
  report.start = await state()
  console.log(report.start)
  if (!bench && !stress) await snap('01-door')
  const enter = async () => {
    await p.keyboard.down('w')
    await wait(() => window.exitQA.state().t !== undefined)
    await p.keyboard.up('w')
  }
  if (!stress) {
    await enter()
    if (!bench) {
      for (const [i, t] of [
        1.16, 1.83, 2.72, 4.12, 5.38, 7.2, 9.9, 13, 16.6, 19, 21.35, 22.8,
      ].entries()) {
        await wait((t) => window.exitQA.state().t >= t, t)
        if (i === 2) await p.keyboard.press('p')
        await snap(String(i + 2).padStart(2, '0') + '-at-' + t)
      }
    }
    if (name === 'ending') {
      await wait(() => window.exitQA.state().credit)
      await p.waitForTimeout(1600)
      await snap('14-credits')
      await wait(() => window.exitQA.state().open)
    } else {
      await wait(() => window.exitQA.state().w !== undefined)
      if (!bench) {
        await wait(() => window.exitQA.state().w > 2.4)
        await snap('14-waking')
      }
    }
    await wait(() => {
      const s = window.exitQA.state()
      return s.done && s.w === undefined
    })
    if (!bench) await snap('15-return')
    report.end = await state()
    const ticks = await p.evaluate(() => window.exitQA.measure())
    const delta = ticks
      .slice(1)
      .map(([now], i) => now - ticks[i][0])
      .sort((a, b) => a - b)
    report.stalls = ticks.flatMap(([ts, t], i) =>
      i && ts - ticks[i - 1][0] > 50 ? [[t, ts - ticks[i - 1][0]]] : [],
    )
    report.timing = {
      frames: ticks.length,
      fps: (1000 * delta.length) / (ticks.at(-1)[0] - ticks[0][0]),
      p95: delta[Math.floor(delta.length * 0.95)],
      max: delta.at(-1),
    }
    console.log(report.end, report.timing)
    assert(report.end.discovered === 1 && !report.end.door && !report.end.exterior)
    assert(
      Math.hypot(report.end.pos[0] - report.start.site.x, report.end.pos[1] - report.start.site.z) >
        100,
    )
    for (const s of report.samples) if (s.t !== undefined) assert(s.hud && !s.photo && !s.entities)
  } else {
    const session = await p.context().newCDPSession(p)
    report.cycles = []
    for (let i = 0; i < 10; i++) {
      if (i) {
        await p.evaluate(() => window.exitQA.restart())
        await ready()
      }
      await enter()
      if (i) {
        await wait(() => window.exitQA.state().t > 1.35)
        await p.evaluate(
          (t) => window.exitQA.seek(t),
          [0, 2.9, 4.5, 6, 8, 11, 13, 16, 19, 22.75][i],
        )
      }
      await p.keyboard.down('Space')
      await wait(() => window.exitQA.state().done && window.exitQA.state().w === undefined)
      await p.keyboard.up('Space')
      await p.waitForTimeout(500)
      const s = await state()
      assert(!s.door && !s.exterior && !s.open && s.w === undefined && s.discovered === i + 1)
      await session.send('HeapProfiler.collectGarbage')
      const m = {
        ...(await p.evaluate(() => window.exitQA.mem())),
        ...(await session.send('Runtime.getHeapUsage')),
      }
      await p.keyboard.down('w')
      await wait((z) => window.exitQA.state().pos[1] < z - 0.13, s.pos[1])
      await p.keyboard.up('w')
      report.cycles.push(m)
      console.log(i, m.geometries, m.textures, m.usedSize, m.children, m.retained)
    }
  }
  assert.deepEqual(report.errors, [])
} finally {
  await writeFile(folder + '/results.json', JSON.stringify(report, null, 2))
  await browser.close()
  await server.close()
}
