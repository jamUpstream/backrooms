import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'output/playwright/seen-' + (process.argv[2] || 'trial'),
  outDir = 'output/seen-build'
await mkdir(dir, { recursive: true })
import { stage, review } from './ten.mjs'
const ten = process.argv.includes('--ten')
const inject = `
const ticks=[]
let pinned
window.seen={
 ${ten ? stage : ''}
 go(l){
   player.developer=true
   if(inMotion)removeExterior()
   jump={level:l===12?0:l,x:6,z:10.95,yaw:0,storey:0,castle:l===12}
   standby.reset(world.seed,jump.level)
 },
 ready(){return !jump&&world.ready&&!chapters.active},
 frame(){return {time:clock,merciful:encounters.time<encounters.grace,catches,recovery:!!recovery,pos:[player.x,player.z],mode:encounters.mode,hostile:encounters.hostileEnabled,reduced:prefs.reduceGlitch,power:fault.value.z,age:pinned?.age,reveal:pinned?.reveal,alive:family.list.includes(pinned),q:view.quality,backend:view.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL',n:family.list.length,visible:[...apparitions.shapes.values()].filter(o=>o.group.visible).length}},
 streamed(){
   if(inMotion)return true
   for(let x=-12;x<=12;x+=12)for(let z=-12;z<=12;z+=12){
     if(!world.loaded(player.x+x,player.z+z))return false
   }
   return true
 },
 setup(k){
   if(!inMotion){
    if(k==='under'){
      for(let i=1;i<20;i++)for(let j=1;j<20;j++){
        const r=room(world.seed,i,j,level)
        const b=r.solids.find(b=>b.shelter==='desk'&&b.w>1.8)
        if(!b)continue
        const test=new Navigation({seed:world.seed,level,storey:0,tiles:new Map([[i+','+j,r]])})
        test.sync()
        for(const a of anchors({nav:test},k,.7,b)){
          const c=local(a,a.yaw,0,-2.21)
          if(test.clear(c,c,.29)&&test.sight(c,local(a,a.yaw,0,-.03),.55)){
            player.x=c.x;player.z=c.z;return
          }
        }
      }
    }
    return
   }
   motion.time=k==='stretch'?110:34
   motion.ascent.mounted=false
   let spot={x:0,z:0}
   if(['gripper','peeker','under'].includes(k)){
     for(let a=2;a<30;a++){
       let b=patch(world.seed,a,0).find(b=>b.kind===(k==='under'?'car':'wall'))
       if(b){spot=b;break}
     }
   }
   Object.assign(player,{x:spot.x,z:spot.z+3.5})
   motion.play(0,player,encounters)
 },
 stride(k,phase){
   const exhibit=family.list.find(e=>e.species===k)||encounters.list.find(e=>e.test==='hold')
   if(!exhibit)throw Error('No exhibit for '+k)
   player.torch=player.hasTorch=true
   exhibit.stride=phase*(k==='listener'?.73:k==='watcher'?1.08:1.18)
   exhibit.yaw=heading(exhibit,player)+.9
   exhibit.age+=.25
 },
 scene(k, light=true, extra=false){
   const f=field(),nav=f.nav
   nav.sync()
   if(!extra){
     clearFamily()
     family.field=f
     family.next=family.hostileAt=10000
     encounters.nextThreat=encounters.nextVisitor=encounters.nextWitness=10000
     encounters.list=[]
     encounters.grace=0
   }
   let site,cam,scale=1
   const solids=[...nav.space.tiles.values()].flatMap(t=>t.solids)
   if(fixed(k)){
     outer:for(const s of [1,.75,.5])for(const b of solids){
       if(Math.hypot(player.x-b.x,player.z-b.z)>32)continue
       for(const a of anchors(f,k,s,b)){
        const c=local(a,a.yaw,k==='under'?0:1.48,k==='under'?-2.21:-3.16)
        if(!nav.clear(c,c,.28)||!nav.sight(c,local(a,a.yaw,-.06,-.03),.55))continue
        scale=s;cam=c;site=a;break outer
       }
     }
   }else{
     let source
     if(k==='duplicate'){
       source=inMotion?motion.plan.core.items.find(o=>o.kind==='lamp'):[...world.tiles.values()].flatMap(t=>t.moving.props.map(p=>p.spec)).find(o=>['chair','visitor','case','carton','telephone','bucket','cone'].includes(o.kind))
       if(!source)throw Error('no duplicate')
     }
     const dist=k==='stretch'||k==='leaning'?13.4:k==='static'?9:k==='patch'?3.3:k==='duplicate'&&!inMotion?2.4:5.8
     for(let i=0;i<2000;i++){
       const c=i===0?{x:player.x,z:player.z}:point(player,i*2.399,1+i%13)
       const q=point(c,(i%37)*.17,dist)
       if(!nav.clear(c,c,.28)||!nav.clear(q,q,.69,0,2.55)||!nav.clear(c,q,.19,1.12)||!nav.sight(c,q,.55))continue
       site={...q,y:floor(f,q)+(source?inMotion?4.4:1.17:0),yaw:heading(q,c),source}
       cam=c;break
     }
   }
   if(!site)throw Error('no site '+k+' '+level+' '+inMotion)
   const e=new Appearance(k,site,8462,scale)
   e.test='hold';e.reveal=1;e.age=1.2
   family.list.push(e)
   pinned=e
   const h=site.y+(fixed(k)?k==='under'?.1:0:k==='patch'?0:k==='duplicate'?inMotion?-1.65:0:1.27)
   if(!extra){
     Object.assign(player,cam,{yaw:heading(cam,e),pitch:Math.atan2(h-1.7-floor(f,cam),Math.hypot(cam.x-e.x,cam.z-e.z)),torch:(light||k==='stretch')&&!inMotion,hasTorch:true})
     if(k==='under')player.keys.add('KeyC');else player.keys.delete('KeyC')
     if(k==='under')player.pitch=-.4
     if(k==='static'||k==='skipper'){family.director.start(e)}
   }
   return [site.x,site.y,site.z,cam.x,cam.z,scale]
 },
 detail(){
   const e=pinned, k=e.species
   const a=e.site
   if(['leaning','stretch','static','skipper'].includes(k)){
     const c=point(a,a.yaw,2.75)
     Object.assign(player,c,{yaw:heading(c,a),pitch:Math.atan2(a.y+1.48-1.68-floor(field(),c),2.75)})
     return
   }
   if(k==='under'){
     const c=local(a,a.yaw,0,-1.56)
     Object.assign(player,c,{yaw:heading(c,a),pitch:-.55})
     return
   }
   const c=local(a,a.yaw,.39,-.92)
   Object.assign(player,c,{yaw:heading(c,local(a,a.yaw,k==='peeker'?-.125:.02,0)),
     pitch:Math.atan2(a.y+(k==='peeker'?0:.175)-1.68-floor(field(),c),1.06)})
 },
 live(){
   const e=pinned
   e.test=undefined;e.age=0;e.quiet=0;e.seen=false;e.blinked=false;e.countdown=.12
   if(e.enemy){e.state='chase';e.age=3}
 },
 contact(k){
   clearFamily();family.field=field();family.next=family.hostileAt=10000
   encounters.list=[];encounters.grace=0
   encounters.nextThreat=encounters.nextVisitor=encounters.nextWitness=10000
   player.keys.clear();player.torch=false
   const nav=family.field.nav;nav.sync()
   for(let i=0;i<16;i++){
     player.yaw=i*.4
     const q=point(player,player.yaw,-.81)
     if(!nav.clear(player,q,.23))continue
     const e=new Appearance(k,{...q,y:0,yaw:player.yaw},871,1)
     e.age=6;e.set('chase')
     family.list.push(e)
     return [q.x,q.z,catches]
   }
   throw Error('No clear approach')
 },
 pulse(){
   family.director.reset()
   family.director.start(pinned)
   family.director.age=.23
 },
 bench(){
   clearFamily();family.field=field();family.next=family.hostileAt=10000
   player.pitch=-.04
   for(let i=0;i<6;i++){
     const q=point(player,player.yaw+[-.45,.45,-.21,.21,-.32,.32][i],i<4?4.4+i*.35:11.1)
     const e=new Appearance(i<2?'gripper':i<4?'peeker':'static',{...q,y:i<4?1.36:0,yaw:player.yaw+Math.PI},552+i,1)
     e.reveal=1;e.seen=true
     family.list.push(e)
   }
   ticks.splice(0,ticks.length-1)
 },
 stop(){const a=ticks.slice();clearFamily();return a},
 ticks
}
`
await build({
  build: { outDir },
  plugins: [
    {
      name: 'review',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts'))
          return (
            `import {fault} from './render/glitch/signal'
import {Entity as LockerActor} from './entities/encounters'
import {findHall as hallForQA} from './gen/halls/layout'
import {meshRoom as batchForQA} from './render/geometry'
import {modelCover as doorsForQA} from './gen/cover'
import {anchors,fixed,local,floor} from './entities/peekers/sites'
import {Navigation,heading,point} from './ai/navigation'
import {room} from './gen/room'
import {patch} from './levels/motion/layout'
` +
            code
              .replace(
                'await view.renderer.setAnimationLoop',
                inject + '\nawait view.renderer.setAnimationLoop',
              )
              .replace(
                'view.draw(clock, player)',
                'ticks.push(performance.now());for(const e of family.list)if(e.test==="hold")e.age+=dt;view.draw(clock, player)',
              )
          )
      },
    },
  ],
})
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const errors = [],
  report = []
const vigil = process.argv.includes('--vigil')
const portraits = vigil || process.argv.includes('--portraits')
const bench = process.argv[2]?.startsWith('bench')
const smoke = process.argv[2]?.startsWith('smoke')
const kinds = [
  'leaning',
  'peeker',
  'gripper',
  'under',
  'stretch',
  'skipper',
  'static',
  'duplicate',
  'patch',
]
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
  p.on('pageerror', (e) => {
    console.log(e.message.slice(0, 240))
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 4) console.log(m.text().slice(0, 420))
      errors.push(m.text())
    }
  })
  await p.addInitScript((gl) => {
    if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
    localStorage.setItem('backrooms.intro', 'off')
    localStorage.setItem('backrooms.quality', 'Medium')
    localStorage.setItem('backrooms.passive', 'off')
  }, process.argv.includes('--gl'))
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForSelector('#begin:visible,#notice:visible', { timeout: 45000 })
  if (await p.isVisible('#notice')) throw Error(await p.innerText('#notice'))
  assert(await p.isVisible('#safety'))
  await p.click('#begin')
  await p.click('#flickerNo')
  await p.waitForFunction(() => window.seen)
  await p.addStyleTag({
    content: '#hud,#arrival,#subtitle,#find,#runNotice{visibility:hidden!important}',
  })
  const shoot = async (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 91 })
  const frame = () => p.evaluate(() => window.seen.frame())
  const contact = async (k) => {
    const [x, z, n] = await p.evaluate((k) => window.seen.contact(k), k)
    await p.waitForFunction(() => window.seen.frame().recovery, null, { timeout: 5400 })
    const caught = await frame()
    assert.equal(caught.catches, n + 1)
    await p.waitForFunction(() => !window.seen.frame().recovery, null, { timeout: 22000 })
    const wake = await frame()
    const distance = Math.hypot(wake.pos[0] - x, wake.pos[1] - z)
    console.log(k, 'recovery', distance, wake.merciful)
    report.push({ contact: k, caught, wake, distance })
    assert(distance >= 40 && wake.merciful)
  }
  const toggle = async (id, state) =>
    p.locator('#' + id).evaluate((n, v) => {
      if (typeof v === 'boolean') n.checked = v
      else n.value = v
      n.dispatchEvent(new Event('input', { bubbles: true }))
      n.dispatchEvent(new Event('change', { bubbles: true }))
    }, state)
  if (process.argv.includes('--gait')) {
    await p.waitForFunction(() => window.seen.ready() && window.seen.streamed())
    for (const k of ['heavy', 'spindle', 'watcher', 'listener']) {
      await p.keyboard.press('Backquote')
      if (await p.isVisible('#phrase')) {
        await p.fill('#phrase', 'i am here')
        await p.keyboard.press('Enter')
      }
      await p.selectOption('#testKind', k)
      await p.setChecked('#testHold', true)
      await p.selectOption('#testRange', '3')
      await p.click('#spawnTest')
      assert.match(await p.innerText('#testStatus'), /placed/)
      for (let i = 0; i < 4; i++) {
        await p.evaluate(([k, f]) => window.seen.stride(k, f), [k, i / 4])
        await p.waitForTimeout(310)
        await shoot(k + '-' + i)
      }
      console.log(k, 'stride')
    }
  } else if (ten) await review(p, shoot, toggle, contact, report)
  else
    for (const level of portraits ? [7, 0, 3, 12] : bench || smoke ? [0] : [0, 7, 3, 9, 12]) {
      if (portraits || level !== 0) await p.evaluate((l) => window.seen.go(l), level)
      await p.waitForFunction(() => window.seen.ready())
      await p.waitForTimeout(660)
      if (level === 9) {
        await contact('stretch')
        continue
      }
      for (const k of vigil
        ? ['leaning', 'stretch', 'static', 'skipper']
        : portraits
          ? ['peeker', 'gripper', 'under']
          : bench
            ? []
            : smoke
              ? ['skipper']
              : kinds) {
        try {
          await p.evaluate((k) => window.seen.setup(k), k)
          await p.waitForFunction(() => window.seen.streamed(), null, { timeout: 15000 })
          const site = await p.evaluate(([k, l]) => window.seen.scene(k, l !== 0), [k, level])
          await p.waitForTimeout(k === 'under' ? 850 : 360)
          const entry = { level, k, site, held: await frame() }
          await shoot(level + '-' + k)
          if (portraits) {
            await p.evaluate(() => window.seen.detail())
            await p.waitForTimeout(660)
            await shoot(level + '-' + k + '-detail')
            report.push(entry)
            console.log(level, k, 'detail')
            continue
          }
          await p.evaluate(() => window.seen.live())
          await p.waitForTimeout(k === 'gripper' ? 2150 : k === 'stretch' ? 680 : 520)
          entry.live = await frame()
          report.push(entry)
          console.log(level, k, entry.live.alive, entry.live.reveal.toFixed(2))
        } catch (e) {
          console.log(level, k, e.message.slice(0, 140))
          report.push({ level, k, error: e.message })
        }
      }
      if (portraits) continue
      if (level === 0 && !smoke) {
        await p.waitForFunction(() => window.seen.streamed())
        await p.waitForTimeout(2100)
        console.log(
          'baseline',
          await p.evaluate(() => {
            const t = window.seen.ticks
            return [t.length, t.slice(-10).map((v, i) => v - t[t.length - 11 + i])]
          }),
        )
        await p.evaluate(() => window.seen.bench())
        await p.waitForTimeout(4800)
        const active = await frame()
        console.log('active', active.n, active.backend, active.q)
        assert.equal(active.n, 6)
        assert.equal(active.visible, 6)
        const ticks = await p.evaluate(() => window.seen.stop())
        await p.waitForTimeout(1400)
        const post = await p.evaluate(() => window.seen.ticks)
        const frames = ticks.slice(1).map((v, i) => v - ticks[i])
        const stats = {
          active,
          p95: frames.slice().sort((a, b) => a - b)[Math.floor(0.95 * frames.length)],
          adapter: await p.evaluate(async () => {
            const gpu = await navigator.gpu?.requestAdapter()
            return [gpu?.info.vendor, gpu?.info.architecture, gpu?.info.description]
          }),
          tail: frames.slice(-10),
          fps: (1000 * frames.length) / (ticks.at(-1) - ticks[0]),
          max: Math.max(...frames),
          first: frames.slice(0, 5),
          remove: post
            .slice(ticks.length, ticks.length + 4)
            .map((v, i) => v - post[ticks.length + i - 1]),
          n: ticks.length,
        }
        console.log(stats)
        report.push(stats)
      }
      if (level === 0 && !bench) {
        await p.evaluate(() => window.seen.scene('skipper'))
        await toggle('hostile', false)
        assert.equal((await frame()).n, 0)
        assert.equal((await frame()).hostile, false)
        await toggle('hostile', true)
        await p.evaluate(() => window.seen.scene('peeker'))
        await toggle('peekers', false)
        assert.equal((await frame()).n, 0)
        await toggle('peekers', true)
        for (const mode of ['off', 'rare', 'relentless', 'normal']) {
          await toggle('entities', mode)
          assert.equal((await frame()).mode, mode)
        }
        await p.evaluate(() => window.seen.scene('skipper'))
        for (const tier of ['Very Low', 'Ultra Low', 'Low', 'High', 'Ultra', 'Medium']) {
          await toggle('quality', tier)
          await p.waitForTimeout(700)
          await p.evaluate(() => window.seen.pulse())
          await p.waitForTimeout(80)
          const item = await frame()
          console.log(tier, item.q, item.backend, item.power)
          assert.equal(
            item.q,
            ['Low', 'Medium', 'High', 'Ultra', 'Very Low', 'Ultra Low'].indexOf(tier),
          )
          await shoot('burst-' + tier)
          report.push({ tier, item })
        }
        await toggle('reduceGlitch', true)
        await p.evaluate(() => window.seen.pulse())
        await p.waitForTimeout(100)
        assert((await frame()).reduced && (await frame()).power < 0.16)
        await toggle('glitches', false)
        await p.evaluate(() => window.seen.pulse())
        await p.waitForTimeout(100)
        assert.equal((await frame()).power, 0)
        await toggle('glitches', true)
        await toggle('reduceGlitch', false)
        if (!smoke) await contact('skipper')
      }
    }
  if (!bench && !ten) {
    await p.reload()
    await p.waitForSelector('#begin:visible', { timeout: 45000 })
    assert(await p.isHidden('#safety'))
  }
  assert(!report.some((x) => x.error))
  assert.deepEqual(errors, [])
} finally {
  await writeFile(dir + '/review.json', JSON.stringify({ report, errors }, null, 2))
  await browser.close()
  await server.close()
}
