import { chromium } from 'playwright'
import { build, preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const outDir = 'output/transit',
  folder = 'output/review/routes'
await mkdir(folder, { recursive: true })
// This probe is injected only into a separate QA build. Inputs use the game's real controller.
const source = `
window.probe={
 chain(){
 const chain=Array.from(view.dividers).find(c=>c.anchor.x>0&&c.anchor.x<12&&c.anchor.z>0&&c.anchor.z<12&&c.anchor.storey===0)
 return chain?{nodes:chain.physics.nodes,ripple:dividerWake.value.toArray()}:null
 },
 pit(){
 for(let j=-5;j>-28;j--)for(let i=-12;i<=12;i++){
 if(wing(world.seed,i,j)!=='shafts')continue
 const pit=room(world.seed,i,j).solids.find(b=>b.plunge)
 if(!pit)continue
 this.approach(pit.x,pit.z+1.94,0,-.86)
 return pit
 }
 },
 face(dx,dz,pitch){player.yaw=Math.atan2(-dx,-dz);player.pitch=pitch},
 bend(){
 for(let i=-30;i<=30;i++)for(let j=-30;j<=30;j++){
  const l=link(world.seed,i,j,level)
  if(l?.kind!=='vent'||l.side!==1||l.to===9)continue
  const start=duct(l).reverse(),end=duct(link(world.seed,i,j,l.to))
  if(start.length!==4||end.length!==4)continue
  player.x=start[0].x
  player.z=start[0].z+1.82
  player.yaw=0
  player.pitch=-.646
  return [...start,...end,{x:end.at(-1).x,z:end.at(-1).z-1.675}]
 }
 },
 locate(kind,sign=1){
 for(let i=-50;i<51;i++)for(let j=-50;j<51;j++){
 const l=link(world.seed,i,j,level)
 if(!l||l.kind!==kind||l.to===9||l.side!==sign||l.returns)continue
 if(kind==='vent' && (duct(l).some(c=>c.x!==l.x)||duct(link(world.seed,i,j,l.to)).some(c=>c.x!==l.x)))continue
 const d=kind==='vent'?duct(l).length*1.32+.78:kind==='stairs'?5.23:kind==='door'&&sign===1?1.94:1.48
 player.x=l.x;const face=kind==='ladder'?ladderFace(l):sign;player.z=l.z+face*d;player.yaw=face===1?0:Math.PI
 player.pitch=kind==='ladder'?sign*.61:kind==='vent'?-.48:kind==='stairs'?-sign*.41:-.08
 return {...l,d}
 }
 },
 approach(x,z,yaw,pitch){player.x=x;player.z=z;player.yaw=yaw;player.pitch=pitch},
 poolStart(u,v,yaw){
 const w=world.water.at(player.x,player.z)
 swim.reset()
 this.approach(w.x+u,w.z+v,yaw,-.52)
 return w
 },
 route(){return pending},
 pitTarget(){return world.solids.find(b=>b.plunge&&Math.hypot(player.x-b.x,player.z-b.z)<4)?.plunge},
 crawl(){return duct(pending)},
 state(){return {chapter:chapters.active?.scene.type,seen:[...chapters.seen],water:player.immersion,wake:player.wakeStrength,kind:pending?.kind,low:travel.low,yaw:player.yaw,pitch:player.pitch,floor:world.storey,x:player.x,z:player.z,y:pose.y,level,target:pending?.to,active:travel.active,ready:world.ready&&standby.ready,meshes:view.mains.size,tiles:world.tiles.size+standby.tiles.size,mem:view.renderer.info.memory.total,geos:view.renderer.info.memory.geometries}}
}
`
await build({
  build: { outDir },
  plugins: [
    {
      name: 'inspection',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/main.ts')) return
        return (
          "import {dividerWake} from './render/shade';import {room} from './gen/room';import {duct,link,ladderFace} from './gen/routes'\n" +
          code.replace(
            'await view.renderer.setAnimationLoop',
            source + '\nawait view.renderer.setAnimationLoop',
          )
        )
      },
    },
  ],
})
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-precise-memory-info'] })
try {
  const p = await b.newPage({
    viewport: {
      width:
        process.argv.includes('--storeys') ||
        process.argv.includes('--seam') ||
        process.argv.includes('--passages') ||
        process.argv.includes('--pool') ||
        process.argv.includes('--pool-edges') ||
        process.argv.includes('--sections') ||
        process.argv.includes('--flights') ||
        process.argv.includes('--models') ||
        process.argv.includes('--stairs') ||
        process.argv.includes('--routes')
          ? 1120
          : 1920,
      height:
        process.argv.includes('--storeys') ||
        process.argv.includes('--seam') ||
        process.argv.includes('--passages') ||
        process.argv.includes('--pool') ||
        process.argv.includes('--pool-edges') ||
        process.argv.includes('--sections') ||
        process.argv.includes('--flights') ||
        process.argv.includes('--models') ||
        process.argv.includes('--stairs') ||
        process.argv.includes('--routes')
          ? 630
          : 1080,
    },
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (!errors.length) console.log(m.text().slice(0, 640))
      errors.push(m.text().slice(0, 200))
    }
  })
  const snap = async (name) => p.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
  await p.addInitScript(() => localStorage.setItem('backrooms.intro', 'off'))
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin')
  await p.click('#flickerNo')
  await p.waitForSelector('#hud:visible')
  await p.waitForTimeout(1100)
  await p.context().setOffline(true)
  await p.evaluate(() => {
    let stats = { frames: 0, ms: 0, peak: 0 },
      last = performance.now()
    window.stats = stats
    function sample(t) {
      const d = t - last
      last = t
      stats.frames++
      stats.ms += d
      stats.peak = Math.max(stats.peak, d)
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  const state = () => p.evaluate(() => window.probe.state())
  const wait = async (fn, arg) => p.waitForFunction(fn, arg, { timeout: 35000 })
  const hold = async (key, ms) => {
    await p.keyboard.down(key)
    await p.waitForTimeout(ms)
    await p.keyboard.up(key)
  }
  if (process.argv.includes('--pool-edges')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.selectOption('#waterSite', '1,-1')
    await p.click('#waterJump')
    await wait(() => {
      const s = window.probe.state()
      return (
        s.floor === -1 &&
        s.level === 1 &&
        !document.querySelector('canvas').hasAttribute('aria-busy')
      )
    })
    await p.waitForTimeout(900)
    for (const [name, u, v, yaw] of [
      ['edge', 5.25, 1.8, Math.PI / 2],
      ['steps', 0, 5.35, 0],
      ['ladder', -3, -5.25, Math.PI],
    ]) {
      const w = await p.evaluate((args) => window.probe.poolStart(...args), [u, v, yaw])
      await p.waitForTimeout(300)
      // Watch the final camera, including the walking frame before swimming starts.
      await p.evaluate(() => {
        const heights = (window.heights = [])
        function sample() {
          if (window.heights !== heights) return
          heights.push(window.probe.state().y)
          requestAnimationFrame(sample)
        }
        sample()
      })
      await p.keyboard.down('w')
      await wait((w) => {
        const s = window.probe.state()
        return Math.max(Math.abs(s.x - w.x), Math.abs(s.z - w.z)) < 4.08
      }, w)
      await p.keyboard.up('w')
      await wait(() => window.probe.state().y < 0.35)
      await snap('deep-' + name)
      if (name === 'ladder') {
        await p.evaluate(() => window.probe.face(0, -1, -0.36))
        await p.keyboard.down('Control')
        await p.keyboard.down('w')
        await wait((depth) => window.probe.state().y < -depth + 0.31, w.depth)
        await p.keyboard.up('Control')
        await snap('deep-rungs')
        await p.keyboard.down('Space')
        await wait((z) => window.probe.state().z < z - 5, w.z)
        await p.keyboard.up('Space')
        await p.keyboard.up('w')
        await wait(() => window.probe.state().y > 1.15)
      }
      const ys = await p.evaluate(() => {
        const data = window.heights
        delete window.heights
        return data
      })
      const peak = Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i])))
      assert.ok(ys.length > 5 && peak < 0.25, name + ' camera jump ' + peak)
      console.log(name, 'peak vertical step', peak.toFixed(3), 'm')
    }
  } else if (process.argv.includes('--doors')) {
    const l = await p.evaluate(() => window.probe.locate('door'))
    await wait((l) => window.probe.state().ready && window.probe.state().target === l.to, l)
    const prompt = (action) => p.waitForSelector('#hint:visible:has-text("' + action + ' door")')
    await prompt('Open')
    await p.keyboard.press('Space')
    await prompt('Close')
    await p.keyboard.down('w')
    await wait((l) => window.probe.state().level === l.to, l)
    await p.keyboard.up('w')
    // Wait until the first-arrival camera has handed back control.
    await wait((l) => window.probe.state().seen.includes(l.to), l)
    await p.evaluate((l) => window.probe.approach(l.x, l.z - 1.52, Math.PI, -0.23), l)
    await p.waitForTimeout(520)
    await prompt('Close')
    await snap('reverse-open')
    await p.keyboard.press('Space')
    await prompt('Open')
    await snap('reverse-closed')
    await hold('w', 1050)
    assert.equal((await state()).level, l.to)
    await p.keyboard.press('Space')
    await prompt('Close')
    await p.keyboard.down('w')
    await wait((l) => window.probe.state().level === l.level, l)
    await p.keyboard.up('w')
    console.log('Returned through the same door', l.level, l.to, l.level)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--models')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    async function visit(selector, name) {
      await selector.click()
      await p.waitForSelector('canvas:not([aria-busy])')
      await wait(() => window.probe.state().ready)
      await p.waitForTimeout(900)
      console.log(name, await state())
      await snap('model-' + name)
    }
    async function aim(name, ...args) {
      await p.evaluate((a) => window.probe.approach(...a), args)
      await p.waitForTimeout(800)
      await snap('model-' + name)
    }
    for (const key of ['garden', 'electro']) {
      await visit(p.locator('[data-section="' + key + '"]'), key)
      const z = (await state()).z - 10.95
      if (key === 'garden') {
        await aim('garden-bed', 4.89, z + 8.3, 0.86, -0.53)
        await aim('garden-vines', 5.38, z + 6.83, 1.21, 0.51)
      } else await aim('electro-bridge', 6, z + 10.4, 0, 0.79)
      await p.keyboard.press('Backquote')
    }
    await visit(p.locator('#floors button').nth(5), 'pipes')
    await aim('elbows', 6, 9.96, 0.86, -0.24)
    await p.keyboard.press('Backquote')
    await visit(p.locator('#floors button').nth(3), 'garage')
    await p.keyboard.press('Backquote')
    await visit(p.locator('#passages [data-kind="descend"]'), 'ladder')
    const at = await state()
    await aim('feet', at.x, at.z, at.yaw, -0.97)
    await p.keyboard.press('Backquote')
    await visit(p.locator('#floors button').nth(1), 'pool')
    await aim('chain', 6, 7.93, -0.78, -0.63)
    const before = await p.evaluate(() => window.probe.chain())
    assert(before, 'No moored chain at the starting pool')
    await aim('wade', 6.73, 6.65, -0.27, -1.17)
    const after = await p.evaluate(() => window.probe.chain())
    const shift = Math.max(...after.nodes.map((n, i) => Math.abs(n.x - before.nodes[i].x)))
    console.log('chain displacement', shift, 'ripple', after.ripple)
    assert(shift > 0.025 && after.ripple[3] > 0.03)
    await aim('links', 6.38, 6.45, -1.25, -1.05)
    await p.keyboard.press('Backquote')
    await visit(p.locator('[data-section="deep"]'), 'deep')
    await p.keyboard.press('Backquote')
    await visit(p.locator('[data-section="electro"]'), 'electro')
    assert.equal(await p.evaluate(() => window.probe.chain()), null)
  } else if (process.argv.includes('--stairs')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.click('#unlock')
    await p.click('#passages [data-kind="upstairs"]')
    await p.waitForSelector('canvas:not([aria-busy])')
    await wait(() => window.probe.state().ready && window.probe.state().kind === 'stairs')
    const link = await p.evaluate(() => window.probe.route())
    assert.equal(link.storey, 1)
    const walk = async (key, distance) => {
      await p.keyboard.down(key)
      try {
        await wait(
          ([z, sign, distance]) => (window.probe.state().z - z) * sign > distance,
          [link.z, key === 'w' ? -link.side : link.side, distance],
        )
      } finally {
        await p.keyboard.up(key)
      }
    }
    await snap('stair-bottom')
    await walk('w', -0.84)
    await p.evaluate((s) => window.probe.face(-0.7, -s, -0.29), link.side)
    await p.waitForTimeout(320)
    await snap('stair-handrail')
    await p.evaluate((s) => window.probe.face(0, -s, 0.27), link.side)
    await walk('w', 5.18)
    assert.equal((await state()).floor, 1)
    await p.evaluate((s) => window.probe.face(0, s, -0.48), link.side)
    await p.waitForTimeout(420)
    await snap('stair-top')
    await p.keyboard.down('w')
    await wait(([z, side]) => (window.probe.state().z - z) * side > 5.14, [link.z, link.side])
    await p.keyboard.up('w')
    assert.equal((await state()).floor, 0)
    console.log('Straight stairs, both directions')
    await p.keyboard.press('Backquote')
    await p.click('#passages [data-kind="winding"]')
    await p.waitForSelector('canvas:not([aria-busy])')
    await wait(() => window.probe.state().ready && window.probe.state().kind === 'stairs')
    const turn = await p.evaluate(() => window.probe.route())
    assert.ok(turn.returns)
    const path = [
      [1.6, 0.35],
      [1.6, 4.18],
      [0, 4.18],
      [0, -4.18],
      [1.6, -4.18],
      [1.6, -0.35],
    ]
    for (const [i, [dx, dz]] of path.entries()) {
      const x = turn.x + dx,
        z = turn.z + dz * turn.side
      const pos = await state()
      await p.evaluate(([a, b]) => window.probe.face(a, b, -0.26), [x - pos.x, z - pos.z])
      await p.keyboard.down('w')
      await wait(
        ([x, z]) => {
          const p = window.probe.state()
          return Math.hypot(p.x - x, p.z - z) < 0.14
        },
        [x, z],
      )
      await p.keyboard.up('w')
      if (i === 1 || i === 3) {
        await p.evaluate((d) => window.probe.face(d, 0, -0.45), i === 1 ? -1 : 1)
        await p.waitForTimeout(240)
        await snap('landing-' + i)
      }
    }
    assert.equal((await state()).level, turn.to)
    assert.equal((await state()).floor, turn.storey ?? 0)
    console.log('Both switchback landings passed')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--routes')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#passages button')
    const use = async (k) => {
      await p.click('#passages [data-kind="' + k + '"]')
      await p.waitForSelector('canvas:not([aria-busy])')
      if (k !== 'plunge') await wait(() => window.probe.state().ready)
      await p.waitForTimeout(550)
      await snap('route-' + k)
      return p.evaluate(() => window.probe.route())
    }
    const open = async () => {
      await p.keyboard.press('Backquote')
      await p.waitForSelector('#passages button:visible')
    }
    const ground = async (level = 0) => {
      await open()
      await p.locator('#floors button').nth(level).click()
      await p.waitForSelector('canvas:not([aria-busy])')
      await open()
    }
    for (const k of ['descend', 'climb', 'longLadder']) {
      const l = await use(k)
      const start = await state()
      console.log(k, l)
      if (k === 'descend') {
        // Stand with the open hatch behind us. Back in, look at the
        // rungs, shift the grip sideways and climb out the same way.
        await p.evaluate((s) => window.probe.face(0, s, -0.72), Math.sign(start.z - l.z))
        await p.keyboard.down('s')
        await wait(() => window.probe.state().active)
        await wait(() => window.probe.state().y < 0.72)
        await p.keyboard.up('s')
        const grip = await state()
        await hold('d', 160)
        const shifted = await state()
        assert(Math.abs(shifted.y - grip.y) < 0.003)
        assert(Math.abs(shifted.x - grip.x) > 0.02)
        await snap('route-descend-backwards')
        await p.keyboard.down('w')
        await wait(() => !window.probe.state().active)
        await p.keyboard.up('w')
        await p.evaluate((s) => window.probe.face(0, -s, -0.83), Math.sign(start.z - l.z))
      }
      await p.keyboard.down('w')
      await wait(() => window.probe.state().active)
      await wait((y) => Math.abs(window.probe.state().y - y) > 0.36, start.y)
      await p.keyboard.up('w')
      const rest = await state()
      await p.waitForTimeout(350)
      assert(Math.abs((await state()).y - rest.y) < 0.003)
      await snap('route-' + k + '-hold')
      await p.keyboard.down('s')
      await wait(() => !window.probe.state().active)
      await p.keyboard.up('s')
      await p.keyboard.down('w')
      await wait(() => window.probe.state().active)
      await wait(() => !window.probe.state().active)
      await p.keyboard.up('w')
      const end = await state()
      assert.equal(end.level, l.to)
      assert.equal(end.floor, l.storey ?? start.floor)
      assert((start.z - l.z) * (end.z - l.z) < 0)
      await snap('route-' + k + '-exit')
      await ground()
    }
    async function move(x, z, pitch = -0.23) {
      await p.evaluate(
        ([x, z, pitch]) => {
          const s = window.probe.state()
          window.probe.face(x - s.x, z - s.z, pitch)
        },
        [x, z, pitch],
      )
      await p.keyboard.down('w')
      await wait(
        ([x, z]) => {
          const s = window.probe.state()
          return Math.hypot(s.x - x, s.z - z) < 0.14
        },
        [x, z],
      )
      await p.keyboard.up('w')
    }
    const l = await use('winding')
    console.log(l)
    await move(l.x + 1.6, l.z + l.side * 4.17)
    await move(l.x, l.z + l.side * 4.17)
    await p.evaluate((s) => window.probe.face(0, -s, -s * 0.36), l.side)
    await p.waitForTimeout(500)
    await snap('route-turn')
    await move(l.x, l.z - l.side * 4.17, -l.side * 0.35)
    await move(l.x + 1.6, l.z - l.side * 4.17)
    await move(l.x + 1.6, l.z - l.side * 0.27)
    assert.equal((await state()).level, l.to)
    assert.equal((await state()).floor, l.storey ?? 0)
    await snap('route-turn-exit')
    await ground()
    const vent = await use('longVent')
    const path = await p.evaluate(() => window.probe.crawl())
    assert.equal(path.length, 6)
    await p.keyboard.down('c')
    for (const [i, v] of path.reverse().entries()) {
      await move(v.x, v.z, 0)
      if (!i) await p.keyboard.up('c')
      assert((await state()).low)
      if (i === 2) {
        await p.evaluate((v) => window.probe.face(0, v, 0), -vent.side)
        await p.waitForTimeout(350)
        await snap('route-elbow')
      }
    }
    await move(vent.x, vent.z - vent.side * 0.56, 0)
    assert.equal((await state()).level, vent.to)
    await ground(3)
    await use('plunge')
    const target = await p.evaluate(() => window.probe.pitTarget())
    console.log('pit', target)
    await p.keyboard.down('w')
    await wait(() => window.probe.state().y < -0.2)
    await p.keyboard.up('w')
    await wait(
      (t) => window.probe.state().level === t.level && window.probe.state().floor === t.storey,
      target,
    )
    await p.waitForTimeout(1200)
    await snap('route-pit-exit')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--flights')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.locator('#floors button').nth(1).click()
    await wait(() => window.probe.state().level === 1)
    const addresses = [
      'Sanguine Reservoir',
      'The Deep End',
      'Pool Rooms',
      'Sunlit Pools',
      'Tidal Arcade',
    ]
    for (const dest of [1, 2, 1, 0, -1, -2]) {
      const up = dest > (await state()).floor
      await p.keyboard.press('Backquote')
      await p.click('#passages [data-kind="' + (up ? 'upstairs' : 'downstairs') + '"]')
      await wait((ascending) => {
        const s = window.probe.state()
        return (
          s.kind === 'stairs' &&
          s.ready &&
          s.pitch > 0 === ascending &&
          !document.querySelector('canvas').hasAttribute('aria-busy')
        )
      }, up)
      const before = await state()
      await p.keyboard.down('w')
      await wait((n) => window.probe.state().floor === n, dest)
      await wait((z) => Math.abs(window.probe.state().z - z) > 10.6, before.z)
      await p.keyboard.up('w')
      const name = await p.getAttribute('canvas', 'aria-label')
      assert(name.endsWith(addresses[dest + 2]))
      console.log(name)
    }
    await p.keyboard.press('Backquote')
    await p.click('#worldTab')
    for (const label of addresses)
      await p.waitForSelector('#visited button:has-text("' + label + '")')
    await p.click('#visited button:has-text("Tidal Arcade")')
    await wait(() => window.probe.state().floor === 2)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--sections')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#poolFloors button:visible')
    await p.locator('#poolFloors').scrollIntoViewIfNeeded()
    const labels = await p
      .locator('.sublevels button')
      .evaluateAll((bs) => bs.map((b) => [b.dataset.section, b.firstChild.textContent]))
    assert.equal(labels.length, 14)
    await snap('section-directory')
    let i = 0
    for (const [key, label] of labels) {
      if (i) await p.keyboard.press('Backquote')
      await p.click('[data-section="' + key + '"]')
      await wait(
        (name) =>
          document.querySelector('canvas').getAttribute('aria-label')?.endsWith(name) &&
          !document.querySelector('canvas').hasAttribute('aria-busy'),
        label,
      )
      const before = await state()
      assert(before.floor !== 0)
      await p.keyboard.down('w')
      await wait((z) => window.probe.state().z < z - 0.9, before.z)
      await p.keyboard.up('w')
      await p.waitForTimeout(350)
      const file = 'section-' + String(++i).padStart(2, '0') + '-' + key
      await snap(file)
      console.log(file, (await state()).y)
      await p.evaluate(() => window.probe.face(0.68, -1, 0.08))
      await p.waitForTimeout(350)
      await snap(file + '-side')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--pool')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.locator('#floors button').nth(1).click()
    await wait(() => window.probe.state().level === 1)
    await p.waitForTimeout(850)
    const initial = await state()
    console.log(initial)
    await snap('pool-start')
    assert(Math.abs(initial.y - 1.2) < 0.04)
    await p.evaluate(() => window.probe.face(0, -1, -0.45))
    await p.keyboard.down('w')
    await wait(() => window.probe.state().z < 9.3)
    const moving = await state()
    assert(moving.wake > 1 && moving.wake < 1.1)
    await p.keyboard.up('w')
    await snap('pool-wade')
    await p.keyboard.down('c')
    await p.waitForTimeout(590)
    assert(Math.abs((await state()).y - 0.62) < 0.06)
    await snap('pool-crouch')
    await p.keyboard.up('c')
    await p.evaluate(() => window.probe.face(1, -0.6, -0.4))
    await p.waitForTimeout(750)
    await snap('pool-ledge')
    await p.evaluate(() => window.probe.face(0, -1, -1.19))
    await p.waitForTimeout(340)
    await snap('pool-bed')
    await p.evaluate(() => window.probe.face(0, -1, -0.57))
    await p.keyboard.down('w')
    await wait(() => window.probe.state().z < 7.45)
    await p.keyboard.up('w')
    await p.keyboard.down('d')
    await wait(() => window.probe.state().water === 0)
    await p.keyboard.up('d')
    await p.evaluate(() => window.probe.face(-1, -0.47, -0.52))
    await p.waitForTimeout(500)
    const dry = await state()
    assert(dry.wake === 0 && Math.abs(dry.y - 1.7) < 0.04)
    await snap('pool-dry')
    await p.keyboard.down('w')
    await wait(() => window.probe.state().water === 1)
    await p.keyboard.up('w')
    assert(Math.abs((await state()).y - 1.2) < 0.066)
    if (!process.argv.includes('--quick')) {
      await p.keyboard.press('Backquote')
      await p.click('#passages [data-kind="upstairs"]')
      await wait(
        () =>
          window.probe.state().kind === 'stairs' &&
          window.probe.state().ready &&
          window.probe.state().pitch > 0,
      )
      await p.waitForTimeout(460)
      await snap('pool-stairs')
      await p.keyboard.down('w')
      await wait(() => window.probe.state().floor === 1)
      await p.keyboard.up('w')
      assert.match(await p.getAttribute('canvas', 'aria-label'), /Sunlit Pools/)
      await p.keyboard.press('Backquote')
      await p.click('#worldTab')
      await p.waitForSelector('#visited button:has-text("Sunlit Pools")')
      await p.click('#devTab')
      await p.click('#passages [data-kind="vent"]')
      await wait(() => window.probe.state().kind === 'vent' && window.probe.state().ready)
      await p.waitForTimeout(460)
      await snap('pool-vent')
      const old = await state()
      await p.keyboard.down('c')
      await p.keyboard.down('w')
      await wait((z) => Math.abs(window.probe.state().z - z) > 1.8, old.z)
      await p.keyboard.up('w')
      assert((await state()).low)
      await p.keyboard.up('c')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--passages')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#passages:visible')
    assert.equal(await p.textContent('#panel h1'), 'World & sound')
    await snap('approach-panel')
    const use = async (kind) => {
      await p.click('#passages [data-kind="' + kind + '"]')
      await p.waitForSelector('canvas:not([aria-busy])')
      if (!['pit', 'plunge'].includes(kind)) await wait(() => window.probe.state().ready)
      await p.waitForTimeout(450)
      const s = await state()
      console.log(kind, s.level, s.floor, s.kind, s.x, s.z)
      await snap('approach-' + kind)
      return s
    }
    const reopen = async () => {
      await p.keyboard.press('Backquote')
      await p.waitForSelector('#passages:visible')
    }
    for (const k of [
      'vent',
      'climb',
      'descend',
      'pit',
      'plunge',
      'stairwell',
      'upstairs',
      'downstairs',
    ]) {
      const s = await use(k)
      if (k === 'vent') {
        assert.equal(s.kind, 'vent')
        await p.keyboard.down('c')
        await p.keyboard.down('w')
        await wait((z) => Math.abs(window.probe.state().z - z) > 1.72, s.z)
        await p.keyboard.up('w')
        assert.ok((await state()).low)
        await snap('approach-inside')
        await p.keyboard.up('c')
      }
      if (k === 'upstairs' || k === 'downstairs') {
        assert.equal(s.kind, 'stairs')
        await p.keyboard.down('w')
        await wait((f) => window.probe.state().floor === f, s.floor + (k === 'upstairs' ? 1 : -1))
        await p.keyboard.up('w')
        assert.equal((await state()).level, s.level)
      }
      await reopen()
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--seam')) {
    await p.evaluate(() => window.probe.approach(27, 4.83, 2.36, -0.19))
    await wait(() => window.probe.state().ready && window.probe.state().target === 0)
    for (const [label, z, yaw, pitch] of [
      ['angle', 4.83, 2.36, -0.19],
      ['side', 5.84, 1.7, -0.3],
      ['front', 4, Math.PI, 0.27],
      ['rail', 4.83, 2.36, 0.074],
    ]) {
      await p.evaluate(
        ([z, yaw, pitch]) => window.probe.approach(27, z, yaw, pitch),
        [z, yaw, pitch],
      )
      await p.waitForTimeout(570)
      await snap((process.argv.includes('--before') ? 'before-' : 'after-') + label)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--pit')) {
    const hole = await p.evaluate(() => window.probe.pit())
    console.log(hole)
    await p.waitForTimeout(2400)
    await snap('pit')
    await p.keyboard.down('w')
    await wait(() => window.probe.state().y < -0.4)
    await p.keyboard.up('w')
    await snap('pit-falling')
    await wait(() => window.probe.state().level === 1)
    await p.waitForTimeout(245)
    await snap('pit-splash')
    await p.waitForTimeout(1070)
    await snap('pit-landing')
    const s = await state()
    console.log(s)
    assert.equal(s.z, hole.plunge.z)
    assert.equal(s.x, hole.plunge.x)
    await wait(() => window.probe.state().chapter === 'drop')
    await p.waitForSelector('#chapter:visible')
    await p.waitForTimeout(1880)
    await snap('first-pool')
    assert.equal(await p.textContent('#chapter'), 'Pool Rooms')
    await hold('Space', 660)
    await wait(() => !window.probe.state().chapter && window.probe.state().seen.includes(1))
    const pos = await state()
    await hold('w', 440)
    const after = await state()
    assert(Math.hypot(after.x - pos.x, after.z - pos.z) > 0.05)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--storeys')) {
    const panel = async () => {
      await p.keyboard.press('Backquote')
      await p.waitForSelector('#developer:visible')
    }
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    for (const [level, storey, start, yaw, label] of [
      [3, -1, -0.79, 0, 'garage-down'],
      [7, 1, -11.32, Math.PI, 'office-up'],
      [0, 1, 31.41, 0, 'ladder-up'],
    ]) {
      await p.locator('#floors button').nth(level).click()
      await p.waitForSelector('canvas:not([aria-busy])')
      const ladder = level === 0
      await p.evaluate(
        ([z, yaw, pitch]) => window.probe.approach(3, z, yaw, pitch),
        [start, yaw, ladder ? 0.89 : storey * 0.48],
      )
      await wait((l) => {
        const s = window.probe.state()
        return s.ready && s.target === l
      }, level)
      await p.waitForTimeout(530)
      await snap(label)
      await p.keyboard.down('w')
      await wait((z) => {
        const p = window.probe.state()
        return Math.abs(z - p.z) > 2.8 || (p.active && p.y > 2.03)
      }, start)
      await p.keyboard.up('w')
      await snap(label + '-mid')
      await p.keyboard.down('w')
      await wait((f) => {
        const p = window.probe.state()
        return p.floor === f && !p.active
      }, storey)
      if (!ladder) await wait((z) => Math.abs(window.probe.state().z - z) > 10.06, start)
      await p.keyboard.up('w')
      assert.equal((await state()).level, level)
      await p.evaluate((ladder) => window.probe.face(1, ladder ? -0.3 : 0, -0.08), ladder)
      await p.waitForTimeout(350)
      await snap(label + '-exit')
      await p.evaluate((d) => window.probe.face(0, d, 0), storey)
      console.log('arrived', await state())
      const back = ladder ? 'w' : 's'
      await p.keyboard.down(back)
      await wait(() => {
        const s = window.probe.state()
        return s.floor === 0 && !s.active
      })
      await p.keyboard.up(back)
      await panel()
      console.log('returned', label)
    }
    await snap('storey-list')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--bends')) {
    const path = await p.evaluate(() => window.probe.bend())
    assert.ok(path)
    await p.waitForTimeout(600)
    await wait(() => window.probe.state().ready)
    await p.waitForTimeout(700)
    await snap('wall-vent')
    await p.keyboard.down('c')
    await p.waitForTimeout(420)
    for (const [i, target] of path.entries()) {
      const s = await state()
      await p.evaluate(([dx, dz]) => window.probe.face(dx, dz, 0), [target.x - s.x, target.z - s.z])
      await p.keyboard.down('w')
      await wait((pt) => {
        const s = window.probe.state()
        return Math.hypot(s.x - pt.x, s.z - pt.z) < 0.07
      }, target)
      await p.keyboard.up('w')
      await p.waitForTimeout(150)
      await snap('turn-' + i)
    }
    await p.keyboard.up('c')
    await p.waitForTimeout(600)
    await p.evaluate(() => window.probe.face(0, 1, -0.766))
    await p.waitForTimeout(200)
    await snap('wall-exit')
    assert.notEqual((await state()).level, 0)
    console.log('Both duct bends on each side passed')
  } else {
    const cases = [
      ['vent', 1],
      ['ladder', 1],
      ['ladder', -1],
      ['door', 1],
      ['wall', 1],
      ['stairs', 1],
      ['drop', 1],
      ['lift', 1],
    ]

    for (const [k, s] of cases) {
      const l = await p.evaluate(([k, s]) => window.probe.locate(k, s), [k, s])
      assert.ok(l, k)
      await p.waitForTimeout(200)
      await wait((l) => {
        const p = window.probe.state()
        return p.ready && p.target === l.to
      }, l)
      await p.waitForTimeout(550)
      console.log(k, s, l.level, l.to)
      await snap(k + s)
      if (k === 'ladder') {
        await hold('w', 1440)
        assert.equal((await state()).active, true)
        await snap(k + s + '-rungs')
        await p.keyboard.down('s')
        await wait(() => !window.probe.state().active)
        await p.keyboard.up('s')
        assert.equal((await state()).active, false)
      } else if (k === 'vent') {
        await p.keyboard.down('c')
        await hold('w', 1740)
        await hold('ArrowUp', 290)
        await snap('duct')
        await hold('s', 1850)
        assert.equal((await state()).level, l.level)
      } else if (k === 'door') {
        await p.waitForSelector('#hint:has-text("Open door")')
        await p.keyboard.press('Space')
        await p.waitForSelector('#hint:has-text("Close door")')
      } else if (k === 'lift') await p.keyboard.press('Space')
      if (k !== 'lift') await p.keyboard.down('w')
      try {
        await wait((l) => window.probe.state().level === l.to, l)
      } catch (error) {
        console.log(
          'Crossing failed',
          l,
          await state(),
          await p.locator('#hint').textContent(),
          await p.locator('#panel').isVisible(),
          errors.slice(0, 2),
        )
        await snap('blocked')
        throw error
      }
      if (k !== 'lift') await p.keyboard.up('w')
      await snap(k + s + '-cross')
      if (k === 'ladder') {
        await p.keyboard.down('w')
        await wait(() => !window.probe.state().active)
        await p.keyboard.up('w')
      }
      if (k === 'vent') {
        await p.keyboard.up('c')
        await hold('w', 450)
      }
      await wait(() => !window.probe.state().active)
      await p.waitForTimeout(310)
    }
    await p.keyboard.press('Escape')
    await p.click('#worldTab')
    await snap('journal')
    const list = await p.locator('#visited button').allTextContents()
    console.log('visited', list, await p.evaluate(() => window.stats))
    assert.ok(list.length >= 2)
    if (process.argv.includes('--quick')) {
      assert.deepEqual(errors, [])
    } else {
      await p.evaluate(() => {
        let last = performance.now()
        window.worst = 0
        const log = (t) => {
          window.worst = Math.max(window.worst, t - last)
          last = t
          requestAnimationFrame(log)
        }
        requestAnimationFrame(log)
      })
      const cdp = await p.context().newCDPSession(p)
      for (let i = 0; i < 20; i++) {
        if (i) await p.keyboard.press('Escape')
        await p.waitForSelector('#panel:visible')
        const button = p.locator('#visited button').nth(i % list.length),
          name = await button.innerText()
        await button.click()
        await p.waitForSelector('canvas[aria-label="' + name + '"]:not([aria-busy])')
        await p.waitForTimeout(1100)
        const s = await state()
        const peak = await p.evaluate(() => {
          const k = window.worst
          window.worst = 0
          return k
        })
        await cdp.send('HeapProfiler.collectGarbage')
        const heap = await cdp.send('Runtime.getHeapUsage')
        console.log(JSON.stringify({ i, ...s, peak, heap: heap.usedSize }))
        assert.equal(s.meshes, s.tiles)
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('Transit passed')
} finally {
  await b.close()
  await server.close()
}
